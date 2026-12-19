// Package orders оформляет заказы: проверяет остатки, пересчитывает цены и списывает товар
package orders

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"net/mail"
	"strings"

	"sloyka/internal/builder"
)

var (
	ErrInvalid  = errors.New("проверьте заказ")
	ErrNoStock  = errors.New("столько нет на складе")
	ErrNotFound = errors.New("товар не найден")
)

type Customer struct {
	Name    string `json:"name"`
	Email   string `json:"email"`
	City    string `json:"city"`
	Address string `json:"address"`
	Comment string `json:"comment"`
}

type ItemInput struct {
	Kind   string          `json:"kind"` // product или build
	Slug   string          `json:"slug,omitempty"`
	Config *builder.Config `json:"config,omitempty"`
	Qty    int             `json:"qty"`
}

type Input struct {
	Customer Customer    `json:"customer"`
	Items    []ItemInput `json:"items"`
}

type Item struct {
	Kind      string          `json:"kind"`
	Slug      string          `json:"slug,omitempty"`
	Title     string          `json:"title"`
	Config    json.RawMessage `json:"config,omitempty"`
	UnitPrice int             `json:"unitPrice"`
	Qty       int             `json:"qty"`
}

type Order struct {
	ID        int64  `json:"-"`
	Number    string `json:"number"`
	Status    string `json:"status"`
	Total     int    `json:"total"`
	CreatedAt string `json:"createdAt"`
	Items     []Item `json:"items"`
}

type Service struct {
	db      *sql.DB
	builder builder.Options
}

func NewService(db *sql.DB, opts builder.Options) *Service {
	return &Service{db: db, builder: opts}
}

func (s *Service) Create(ctx context.Context, userID *int64, in Input) (Order, error) {
	c := in.Customer
	c.Name, c.Email = strings.TrimSpace(c.Name), strings.TrimSpace(c.Email)
	c.City, c.Address = strings.TrimSpace(c.City), strings.TrimSpace(c.Address)
	c.Comment = strings.TrimSpace(c.Comment)
	switch {
	case c.Name == "" || len([]rune(c.Name)) > 80:
		return Order{}, fmt.Errorf("%w: имя", ErrInvalid)
	case !validEmail(c.Email):
		return Order{}, fmt.Errorf("%w: почта", ErrInvalid)
	case c.City == "" || len([]rune(c.City)) > 80:
		return Order{}, fmt.Errorf("%w: город", ErrInvalid)
	case c.Address == "" || len([]rune(c.Address)) > 200:
		return Order{}, fmt.Errorf("%w: адрес", ErrInvalid)
	case len([]rune(c.Comment)) > 500:
		return Order{}, fmt.Errorf("%w: комментарий длиннее 500 символов", ErrInvalid)
	case len(in.Items) == 0 || len(in.Items) > 20:
		return Order{}, fmt.Errorf("%w: в заказе от 1 до 20 позиций", ErrInvalid)
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return Order{}, err
	}
	defer tx.Rollback()

	order := Order{Status: "new", Items: make([]Item, 0, len(in.Items))}
	for _, it := range in.Items {
		if it.Qty < 1 || it.Qty > 20 {
			return Order{}, fmt.Errorf("%w: количество от 1 до 20", ErrInvalid)
		}
		var item Item
		switch it.Kind {
		case "product":
			item, err = s.takeProduct(ctx, tx, it.Slug, it.Qty)
		case "build":
			item, err = s.quoteBuild(it.Config, it.Qty)
		default:
			err = fmt.Errorf("%w: неизвестная позиция %q", ErrInvalid, it.Kind)
		}
		if err != nil {
			return Order{}, err
		}
		order.Items = append(order.Items, item)
		order.Total += item.UnitPrice * item.Qty
	}

	res, err := tx.ExecContext(ctx, `INSERT INTO orders
		(user_id, customer_name, email, city, address, comment, total)
		VALUES (?, ?, ?, ?, ?, ?, ?)`,
		userID, c.Name, strings.ToLower(c.Email), c.City, c.Address, c.Comment, order.Total)
	if err != nil {
		return Order{}, err
	}
	order.ID, _ = res.LastInsertId()
	for _, it := range order.Items {
		cfg := "{}"
		if len(it.Config) > 0 {
			cfg = string(it.Config)
		}
		if _, err := tx.ExecContext(ctx, `INSERT INTO order_items
			(order_id, kind, product_slug, title, config, unit_price, qty)
			VALUES (?, ?, NULLIF(?, ''), ?, ?, ?, ?)`,
			order.ID, it.Kind, it.Slug, it.Title, cfg, it.UnitPrice, it.Qty); err != nil {
			return Order{}, err
		}
	}
	if err := tx.QueryRowContext(ctx, `SELECT created_at FROM orders WHERE id = ?`, order.ID).
		Scan(&order.CreatedAt); err != nil {
		return Order{}, err
	}
	if err := tx.Commit(); err != nil {
		return Order{}, err
	}
	order.Number = Number(order.ID)
	return order, nil
}

func (s *Service) takeProduct(ctx context.Context, tx *sql.Tx, slug string, qty int) (Item, error) {
	item := Item{Kind: "product", Slug: slug, Qty: qty}
	var stock int
	err := tx.QueryRowContext(ctx, `SELECT title, price, stock FROM products WHERE slug = ?`, slug).
		Scan(&item.Title, &item.UnitPrice, &stock)
	if errors.Is(err, sql.ErrNoRows) {
		return item, fmt.Errorf("%w: %s", ErrNotFound, slug)
	}
	if err != nil {
		return item, err
	}
	if stock < qty {
		return item, fmt.Errorf("%w: «%s» осталось %d шт.", ErrNoStock, item.Title, stock)
	}
	if _, err := tx.ExecContext(ctx,
		`UPDATE products SET stock = stock - ? WHERE slug = ?`, qty, slug); err != nil {
		return item, err
	}
	return item, nil
}

func (s *Service) quoteBuild(cfg *builder.Config, qty int) (Item, error) {
	if cfg == nil {
		return Item{}, fmt.Errorf("%w: у фигурки нет настроек", ErrInvalid)
	}
	q, err := s.builder.Quote(*cfg)
	if err != nil {
		return Item{}, fmt.Errorf("%w: %v", ErrInvalid, err)
	}
	raw, _ := json.Marshal(cfg)
	return Item{Kind: "build", Title: q.Title, Config: raw, UnitPrice: q.Total, Qty: qty}, nil
}

// ListByUser отдаёт заказы пользователя, новые сверху
func (s *Service) ListByUser(ctx context.Context, userID int64) ([]Order, error) {
	rows, err := s.db.QueryContext(ctx, `
		SELECT o.id, o.status, o.total, o.created_at,
		       i.kind, coalesce(i.product_slug, ''), i.title, i.config, i.unit_price, i.qty
		FROM orders o JOIN order_items i ON i.order_id = o.id
		WHERE o.user_id = ?
		ORDER BY o.id DESC, i.id`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []Order{}
	for rows.Next() {
		var (
			o   Order
			it  Item
			cfg string
		)
		if err := rows.Scan(&o.ID, &o.Status, &o.Total, &o.CreatedAt,
			&it.Kind, &it.Slug, &it.Title, &cfg, &it.UnitPrice, &it.Qty); err != nil {
			return nil, err
		}
		if cfg != "{}" {
			it.Config = json.RawMessage(cfg)
		}
		if n := len(out); n == 0 || out[n-1].ID != o.ID {
			o.Number = Number(o.ID)
			out = append(out, o)
		}
		last := &out[len(out)-1]
		last.Items = append(last.Items, it)
	}
	return out, rows.Err()
}

// Number превращает id в номер заказа, который видит покупатель
func Number(id int64) string {
	return fmt.Sprintf("СЛ-%05d", id)
}

func validEmail(s string) bool {
	if len(s) > 120 {
		return false
	}
	a, err := mail.ParseAddress(s)
	return err == nil && a.Address == s
}
