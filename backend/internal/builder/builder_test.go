package builder

import (
	"errors"
	"testing"
)

func TestQuote(t *testing.T) {
	opts := Default()

	tests := []struct {
		name  string
		cfg   Config
		total int
		hours int
	}{
		{"обычный котик без всего", Config{Character: "cat", Material: "pla", Color: "strawberry", Size: "m"}, 690, 6},
		{"малыш округляется до десяти", Config{Character: "frog", Material: "pla", Color: "mint", Size: "s"}, 520, 4},
		{"большой светящийся зайка", Config{Character: "bunny", Material: "glow", Color: "snow", Size: "l"}, 2210, 14},
		{"мишка с коробочкой и открыткой", Config{Character: "bear", Material: "silk", Color: "cocoa", Size: "m", Accessories: []string{"box", "card"}}, 840 + 150 + 120, 8},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			q, err := opts.Quote(tt.cfg)
			if err != nil {
				t.Fatal(err)
			}
			if q.Total != tt.total {
				t.Errorf("цена %d, ждали %d", q.Total, tt.total)
			}
			if q.Hours != tt.hours {
				t.Errorf("часов %d, ждали %d", q.Hours, tt.hours)
			}
			sum := 0
			for _, l := range q.Lines {
				sum += l.Amount
			}
			if sum != q.Total {
				t.Errorf("строки дают %d, а итог %d", sum, q.Total)
			}
		})
	}
}

func TestQuoteRejects(t *testing.T) {
	opts := Default()
	base := Config{Character: "cat", Material: "pla", Color: "mint", Size: "m"}

	bad := map[string]func(c *Config){
		"нет персонажа":          func(c *Config) { c.Character = "dragon" },
		"нет пластика":           func(c *Config) { c.Material = "abs" },
		"нет цвета":              func(c *Config) { c.Color = "black" },
		"нет размера":            func(c *Config) { c.Size = "xl" },
		"дополнение дважды":      func(c *Config) { c.Accessories = []string{"card", "card"} },
		"слишком много вещей":    func(c *Config) { c.Accessories = []string{"box", "card", "pouch", "stand"} },
		"неизвестное дополнение": func(c *Config) { c.Accessories = []string{"sword"} },
		"длинное имя":            func(c *Config) { c.Name = "Очень-очень длинное имя котика" },
	}
	for name, mutate := range bad {
		t.Run(name, func(t *testing.T) {
			c := base
			mutate(&c)
			if _, err := opts.Quote(c); !errors.Is(err, ErrInvalid) {
				t.Fatalf("ждали ErrInvalid, получили %v", err)
			}
		})
	}
}

func TestQuoteTitleUsesName(t *testing.T) {
	q, err := Default().Quote(Config{Character: "fox", Material: "pla", Color: "peach", Size: "m", Name: "Рыжик"})
	if err != nil {
		t.Fatal(err)
	}
	if q.Title != "Лисёнок «Рыжик»" {
		t.Fatalf("название %q", q.Title)
	}
}
