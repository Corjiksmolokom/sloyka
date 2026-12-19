// Package catalog хранит категории и товары и умеет их искать
package catalog

import (
	"context"
	"database/sql"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"unicode"
)

//go:embed seed.json
var seedJSON []byte

var ErrNotFound = errors.New("товар не найден")

type Category struct {
	Slug    string `json:"slug"`
	Title   string `json:"title"`
	Tagline string `json:"tagline"`
	Count   int    `json:"count"`
}

type Product struct {
	Slug        string          `json:"slug"`
	Category    string          `json:"category"`
	Title       string          `json:"title"`
	Subtitle    string          `json:"subtitle"`
	Description string          `json:"description"`
	Price       int             `json:"price"`
	OldPrice    *int            `json:"oldPrice,omitempty"`
	Stock       int             `json:"stock"`
	Material    string          `json:"material"`
	Color       string          `json:"color"`
	ColorHex    string          `json:"colorHex"`
	Tags        []string        `json:"tags"`
	Specs       [][2]string     `json:"specs"`
	Model       json.RawMessage `json:"model"`
	Image       string          `json:"image"`
	IsNew       bool            `json:"isNew"`
}

// Filter это параметры выборки каталога. Пустые поля не фильтруют
type Filter struct {
	Category string
	Query    string
	Material string
	Color    string
	InStock  bool
	MinPrice int
	MaxPrice int
	Sort     string // popular, price_asc, price_desc, new
	Limit    int
	Offset   int
}

type Page struct {
	Items []Product `json:"items"`
	Total int       `json:"total"`
}

type Store struct {
	db *sql.DB
}

func NewStore(db *sql.DB) *Store {
	return &Store{db: db}
}

// Seed заполняет пустую базу товарами из seed.json. Если товары уже есть, ничего не делает
func (s *Store) Seed(ctx context.Context) error {
	var n int
	if err := s.db.QueryRowContext(ctx, `SELECT count(*) FROM products`).Scan(&n); err != nil {
		return err
	}
	if n > 0 {
		return nil
	}

	var seed struct {
		Categories []Category `json:"categories"`
		Products   []Product  `json:"products"`
	}
	if err := json.Unmarshal(seedJSON, &seed); err != nil {
		return fmt.Errorf("seed.json: %w", err)
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	for i, c := range seed.Categories {
		if _, err := tx.ExecContext(ctx,
			`INSERT INTO categories (slug, title, tagline, position) VALUES (?, ?, ?, ?)`,
			c.Slug, c.Title, c.Tagline, i); err != nil {
			return err
		}
	}
	for i, p := range seed.Products {
		tags, _ := json.Marshal(p.Tags)
		specs, _ := json.Marshal(p.Specs)
		if _, err := tx.ExecContext(ctx, `INSERT INTO products
			(slug, category, title, subtitle, description, price, old_price, stock,
			 material, color, color_hex, tags, specs, model, image, is_new, position)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			p.Slug, p.Category, p.Title, p.Subtitle, p.Description, p.Price, p.OldPrice, p.Stock,
			p.Material, p.Color, p.ColorHex, string(tags), string(specs), string(p.Model),
			p.Image, p.IsNew, i); err != nil {
			return fmt.Errorf("товар %s: %w", p.Slug, err)
		}
	}
	return tx.Commit()
}

func (s *Store) Categories(ctx context.Context) ([]Category, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT c.slug, c.title, c.tagline, count(p.id)
		FROM categories c LEFT JOIN products p ON p.category = c.slug
		GROUP BY c.slug ORDER BY c.position`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []Category
	for rows.Next() {
		var c Category
		if err := rows.Scan(&c.Slug, &c.Title, &c.Tagline, &c.Count); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

const productColumns = `p.slug, p.category, p.title, p.subtitle, p.description, p.price, p.old_price,
	p.stock, p.material, p.color, p.color_hex, p.tags, p.specs, p.model, p.image, p.is_new`

func (s *Store) List(ctx context.Context, f Filter) (Page, error) {
	var (
		where []string
		args  []any
		from  = "products p"
	)

	if match := ftsQuery(f.Query); match != "" {
		from = "products p JOIN products_fts ON products_fts.rowid = p.id"
		where = append(where, "products_fts MATCH ?")
		args = append(args, match)
	}
	if f.Category != "" {
		where = append(where, "p.category = ?")
		args = append(args, f.Category)
	}
	if f.Material != "" {
		where = append(where, "p.material = ?")
		args = append(args, f.Material)
	}
	if f.Color != "" {
		where = append(where, "p.color = ?")
		args = append(args, f.Color)
	}
	if f.InStock {
		where = append(where, "p.stock > 0")
	}
	if f.MinPrice > 0 {
		where = append(where, "p.price >= ?")
		args = append(args, f.MinPrice)
	}
	if f.MaxPrice > 0 {
		where = append(where, "p.price <= ?")
		args = append(args, f.MaxPrice)
	}

	cond := ""
	if len(where) > 0 {
		cond = " WHERE " + strings.Join(where, " AND ")
	}

	var page Page
	if err := s.db.QueryRowContext(ctx, "SELECT count(*) FROM "+from+cond, args...).Scan(&page.Total); err != nil {
		return page, err
	}

	order := "p.position"
	switch f.Sort {
	case "price_asc":
		order = "p.price, p.position"
	case "price_desc":
		order = "p.price DESC, p.position"
	case "new":
		order = "p.is_new DESC, p.position"
	default:
		if f.Query != "" && strings.Contains(from, "fts") {
			order = "bm25(products_fts, 10.0, 4.0, 1.0, 6.0), p.position"
		}
	}

	limit := f.Limit
	if limit <= 0 || limit > 100 {
		limit = 24
	}
	q := "SELECT " + productColumns + " FROM " + from + cond +
		" ORDER BY " + order + " LIMIT ? OFFSET ?"
	rows, err := s.db.QueryContext(ctx, q, append(args, limit, max(f.Offset, 0))...)
	if err != nil {
		return page, err
	}
	defer rows.Close()

	page.Items = []Product{}
	for rows.Next() {
		p, err := scanProduct(rows)
		if err != nil {
			return page, err
		}
		page.Items = append(page.Items, p)
	}
	return page, rows.Err()
}

func (s *Store) Get(ctx context.Context, slug string) (Product, error) {
	row := s.db.QueryRowContext(ctx, "SELECT "+productColumns+" FROM products p WHERE p.slug = ?", slug)
	p, err := scanProduct(row)
	if errors.Is(err, sql.ErrNoRows) {
		return p, ErrNotFound
	}
	return p, err
}

type scanner interface {
	Scan(dest ...any) error
}

func scanProduct(r scanner) (Product, error) {
	var (
		p                  Product
		oldPrice           sql.NullInt64
		tags, specs, model string
	)
	if err := r.Scan(&p.Slug, &p.Category, &p.Title, &p.Subtitle, &p.Description, &p.Price,
		&oldPrice, &p.Stock, &p.Material, &p.Color, &p.ColorHex, &tags, &specs, &model,
		&p.Image, &p.IsNew); err != nil {
		return p, err
	}
	if oldPrice.Valid {
		v := int(oldPrice.Int64)
		p.OldPrice = &v
	}
	if err := json.Unmarshal([]byte(tags), &p.Tags); err != nil {
		return p, err
	}
	if err := json.Unmarshal([]byte(specs), &p.Specs); err != nil {
		return p, err
	}
	p.Model = json.RawMessage(model)
	return p, nil
}

// ftsQuery превращает строку из поиска в запрос FTS5: каждое слово ищется по префиксу,
// все слова должны встретиться. Кавычки и операторы пользователя выкидываются
func ftsQuery(raw string) string {
	words := strings.FieldsFunc(strings.ToLower(raw), func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsDigit(r)
	})
	parts := make([]string, 0, len(words))
	for _, w := range words {
		w = strings.ReplaceAll(w, "ё", "е")
		parts = append(parts, `"`+w+`"*`)
		if len(parts) == 6 {
			break
		}
	}
	return strings.Join(parts, " ")
}
