// Package builder описывает конструктор фигурки и считает её цену.
// Фронтенд считает цену по той же формуле для мгновенного отклика,
// но при заказе цену всегда пересчитывает сервер
package builder

import (
	"errors"
	"fmt"
)

type Character struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	Blurb string `json:"blurb"`
	Base  int    `json:"base"`
}

type Material struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Blurb  string `json:"blurb"`
	Finish string `json:"finish"`
	Extra  int    `json:"extra"`
}

type Color struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	Hex   string `json:"hex"`
}

type Size struct {
	ID      string `json:"id"`
	Title   string `json:"title"`
	Height  int    `json:"height"`  // мм
	Percent int    `json:"percent"` // множитель к цене фигурки, 100 это без изменений
	Hours   int    `json:"hours"`
}

type Accessory struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	Blurb string `json:"blurb"`
	Price int    `json:"price"`
}

type Options struct {
	Characters     []Character `json:"characters"`
	Materials      []Material  `json:"materials"`
	Colors         []Color     `json:"colors"`
	Sizes          []Size      `json:"sizes"`
	Accessories    []Accessory `json:"accessories"`
	MaxAccessories int         `json:"maxAccessories"`
}

// Config это то, что собрал покупатель
type Config struct {
	Character   string   `json:"character"`
	Material    string   `json:"material"`
	Color       string   `json:"color"`
	Size        string   `json:"size"`
	Accessories []string `json:"accessories"`
	Name        string   `json:"name"`
}

type Line struct {
	Title  string `json:"title"`
	Amount int    `json:"amount"`
}

type Quote struct {
	Title string `json:"title"`
	Lines []Line `json:"lines"`
	Total int    `json:"total"`
	Hours int    `json:"hours"`
}

var ErrInvalid = errors.New("такой фигурки собрать нельзя")

func Default() Options {
	return Options{
		Characters: []Character{
			{ID: "cat", Title: "Котик", Blurb: "пухлый, сидит на подушке", Base: 690},
			{ID: "bear", Title: "Мишка", Blurb: "читает книжку перед сном", Base: 690},
			{ID: "bunny", Title: "Зайка", Blurb: "ушки торчком, печатается дольше всех", Base: 750},
			{ID: "fox", Title: "Лисёнок", Blurb: "спит, укрывшись хвостом", Base: 750},
			{ID: "penguin", Title: "Пингвинчик", Blurb: "смотрит вдаль и ждёт снега", Base: 720},
			{ID: "frog", Title: "Лягушонок", Blurb: "кругленький и очень довольный", Base: 650},
		},
		Materials: []Material{
			{ID: "pla", Title: "PLA матовый", Blurb: "мягкий бархатный цвет, слои почти не видны", Finish: "matte", Extra: 0},
			{ID: "silk", Title: "Silk PLA", Blurb: "перламутровый блеск, как глазурь", Finish: "silk", Extra: 150},
			{ID: "petg", Title: "PETG", Blurb: "глянцевый и не боится воды", Finish: "glossy", Extra: 120},
			{ID: "glow", Title: "Светится в темноте", Blurb: "днём молочный, ночью мятное свечение", Finish: "glow", Extra: 300},
		},
		Colors: []Color{
			{ID: "strawberry", Title: "Клубничный", Hex: "#E9B4BC"},
			{ID: "mint", Title: "Мятный", Hex: "#AFCFB8"},
			{ID: "lavender", Title: "Лавандовый", Hex: "#C3B8DA"},
			{ID: "peach", Title: "Персиковый", Hex: "#EDB998"},
			{ID: "vanilla", Title: "Ванильный", Hex: "#F1DEB2"},
			{ID: "sky", Title: "Небесный", Hex: "#A9C2DA"},
			{ID: "cocoa", Title: "Какао", Hex: "#A97E66"},
			{ID: "snow", Title: "Снежный", Hex: "#F3EFE7"},
		},
		Sizes: []Size{
			{ID: "s", Title: "Малыш", Height: 50, Percent: 80, Hours: 4},
			{ID: "m", Title: "Обычный", Height: 70, Percent: 100, Hours: 6},
			{ID: "l", Title: "Большой", Height: 120, Percent: 210, Hours: 14},
		},
		Accessories: []Accessory{
			{ID: "box", Title: "Крафтовая коробочка", Blurb: "с лентой и сухой веточкой", Price: 150},
			{ID: "card", Title: "Открытка", Blurb: "подпишем от руки, что скажете", Price: 120},
			{ID: "pouch", Title: "Льняной мешочек", Blurb: "чтобы возить фигурку с собой", Price: 180},
			{ID: "stand", Title: "Подставка", Blurb: "круглая, из того же пластика", Price: 200},
		},
		MaxAccessories: 3,
	}
}

// Quote считает цену так же, как фронтенд: (база + надбавка за пластик) × размер,
// округлённо до десяти рублей, плюс дополнения к подарку
func (o Options) Quote(c Config) (Quote, error) {
	ch, ok := find(o.Characters, func(x Character) bool { return x.ID == c.Character })
	if !ok {
		return Quote{}, fmt.Errorf("%w: нет персонажа %q", ErrInvalid, c.Character)
	}
	mat, ok := find(o.Materials, func(x Material) bool { return x.ID == c.Material })
	if !ok {
		return Quote{}, fmt.Errorf("%w: нет пластика %q", ErrInvalid, c.Material)
	}
	col, ok := find(o.Colors, func(x Color) bool { return x.ID == c.Color })
	if !ok {
		return Quote{}, fmt.Errorf("%w: нет цвета %q", ErrInvalid, c.Color)
	}
	size, ok := find(o.Sizes, func(x Size) bool { return x.ID == c.Size })
	if !ok {
		return Quote{}, fmt.Errorf("%w: нет размера %q", ErrInvalid, c.Size)
	}
	if len(c.Accessories) > o.MaxAccessories {
		return Quote{}, fmt.Errorf("%w: не больше %d дополнений", ErrInvalid, o.MaxAccessories)
	}
	if len([]rune(c.Name)) > 24 {
		return Quote{}, fmt.Errorf("%w: имя длиннее 24 букв", ErrInvalid)
	}

	figure := roundTen((ch.Base + mat.Extra) * size.Percent / 100)
	q := Quote{
		Title: fmt.Sprintf("%s, %s, %s", ch.Title, lower(col.Title), lower(mat.Title)),
		Lines: []Line{{Title: fmt.Sprintf("%s %s, %s", ch.Title, lower(size.Title), mat.Title), Amount: figure}},
		Total: figure,
		Hours: size.Hours,
	}
	if c.Name != "" {
		q.Title = fmt.Sprintf("%s «%s»", ch.Title, c.Name)
	}

	seen := map[string]bool{}
	for _, id := range c.Accessories {
		if seen[id] {
			return Quote{}, fmt.Errorf("%w: дополнение %q дважды", ErrInvalid, id)
		}
		seen[id] = true
		acc, ok := find(o.Accessories, func(x Accessory) bool { return x.ID == id })
		if !ok {
			return Quote{}, fmt.Errorf("%w: нет дополнения %q", ErrInvalid, id)
		}
		q.Lines = append(q.Lines, Line{Title: acc.Title, Amount: acc.Price})
		q.Total += acc.Price
		q.Hours++
	}
	return q, nil
}

func roundTen(v int) int {
	return (v + 5) / 10 * 10
}

func find[T any](items []T, ok func(T) bool) (T, bool) {
	for _, it := range items {
		if ok(it) {
			return it, true
		}
	}
	var zero T
	return zero, false
}

func lower(s string) string {
	r := []rune(s)
	if len(r) > 1 && r[1] >= 'а' && r[1] <= 'я' {
		// «PLA матовый» оставляем как есть, «Клубничный» → «клубничный»
		if r[0] >= 'А' && r[0] <= 'Я' {
			r[0] += 'а' - 'А'
		}
	}
	return string(r)
}
