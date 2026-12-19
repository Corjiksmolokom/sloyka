package catalog_test

import (
	"context"
	"errors"
	"testing"

	"sloyka/internal/catalog"
	"sloyka/internal/db"
)

func newStore(t *testing.T) *catalog.Store {
	t.Helper()
	ctx := context.Background()
	conn, err := db.Open(ctx, ":memory:")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { conn.Close() })
	s := catalog.NewStore(conn)
	if err := s.Seed(ctx); err != nil {
		t.Fatal(err)
	}
	return s
}

func slugs(p catalog.Page) []string {
	out := make([]string, len(p.Items))
	for i, it := range p.Items {
		out[i] = it.Slug
	}
	return out
}

func contains(list []string, want string) bool {
	for _, s := range list {
		if s == want {
			return true
		}
	}
	return false
}

func TestSeedIsIdempotent(t *testing.T) {
	s := newStore(t)
	if err := s.Seed(context.Background()); err != nil {
		t.Fatal(err)
	}
	cats, err := s.Categories(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if len(cats) != 4 {
		t.Fatalf("категорий %d", len(cats))
	}
	total := 0
	for _, c := range cats {
		if c.Count == 0 {
			t.Errorf("в категории %s пусто", c.Slug)
		}
		total += c.Count
	}
	page, _ := s.List(context.Background(), catalog.Filter{Limit: 100})
	if page.Total != total {
		t.Fatalf("товаров %d, а по категориям %d", page.Total, total)
	}
}

func TestSearch(t *testing.T) {
	s := newStore(t)
	ctx := context.Background()

	cases := map[string]string{
		"котик":        "kotik-zefir",
		"кот":          "kotik-svetlyachok",
		"елочка":       "yolochka",
		"ЁЛКА":         "yolochka",
		"кружка какао": "kruzhka-kakao",
		"светится":     "pla-svetlyachok",
		"petg":         "petg-moroznoe-steklo",
	}
	for q, want := range cases {
		page, err := s.List(ctx, catalog.Filter{Query: q, Limit: 50})
		if err != nil {
			t.Fatalf("%q: %v", q, err)
		}
		if !contains(slugs(page), want) {
			t.Errorf("по запросу %q нет %s, нашлось %v", q, want, slugs(page))
		}
	}

	page, err := s.List(ctx, catalog.Filter{Query: `"; DROP TABLE products; --`})
	if err != nil {
		t.Fatalf("странный запрос сломал поиск: %v", err)
	}
	if page.Total != 0 {
		t.Errorf("ждали пустой результат, получили %v", slugs(page))
	}
}

func TestFiltersAndSort(t *testing.T) {
	s := newStore(t)
	ctx := context.Background()

	page, err := s.List(ctx, catalog.Filter{Category: "plastik", Sort: "price_asc", Limit: 50})
	if err != nil {
		t.Fatal(err)
	}
	for i, p := range page.Items {
		if p.Category != "plastik" {
			t.Fatalf("%s не из пластика", p.Slug)
		}
		if i > 0 && page.Items[i-1].Price > p.Price {
			t.Fatalf("сортировка по цене сломана на %s", p.Slug)
		}
	}

	page, _ = s.List(ctx, catalog.Filter{MaxPrice: 900, Limit: 50})
	for _, p := range page.Items {
		if p.Price > 900 {
			t.Errorf("%s дороже 900", p.Slug)
		}
	}

	page, _ = s.List(ctx, catalog.Filter{Color: "Мятный", Limit: 50})
	if page.Total == 0 {
		t.Fatal("мятных товаров нет")
	}
}

func TestGet(t *testing.T) {
	s := newStore(t)
	p, err := s.Get(context.Background(), "mishka-knizhnik")
	if err != nil {
		t.Fatal(err)
	}
	if p.OldPrice == nil || *p.OldPrice <= p.Price {
		t.Errorf("у мишки должна быть старая цена выше новой")
	}
	if len(p.Specs) == 0 || len(p.Model) == 0 {
		t.Errorf("пустые характеристики или модель")
	}
	if _, err := s.Get(context.Background(), "nope"); !errors.Is(err, catalog.ErrNotFound) {
		t.Fatalf("ждали ErrNotFound, получили %v", err)
	}
}
