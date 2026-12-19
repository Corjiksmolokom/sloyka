// Package httpapi собирает REST API магазина на стандартном net/http
package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"sloyka/internal/auth"
	"sloyka/internal/builder"
	"sloyka/internal/catalog"
	"sloyka/internal/orders"
)

type Server struct {
	catalog *catalog.Store
	auth    *auth.Service
	orders  *orders.Service
	builder builder.Options
	origins map[string]bool
	log     *slog.Logger
}

type Deps struct {
	Catalog *catalog.Store
	Auth    *auth.Service
	Orders  *orders.Service
	Builder builder.Options
	Origins []string
	Log     *slog.Logger
}

func New(d Deps) *Server {
	origins := map[string]bool{}
	for _, o := range d.Origins {
		if o = strings.TrimSpace(o); o != "" {
			origins[o] = true
		}
	}
	if d.Log == nil {
		d.Log = slog.Default()
	}
	return &Server{
		catalog: d.Catalog, auth: d.Auth, orders: d.Orders,
		builder: d.Builder, origins: origins, log: d.Log,
	}
}

// Handler возвращает готовый обработчик со всеми маршрутами и прослойками
func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()

	common := newLimiter(120, time.Minute)
	strict := newLimiter(20, time.Minute)
	ordersLimit := newLimiter(10, time.Minute)

	handle := func(pattern string, l *limiter, h http.HandlerFunc) {
		mux.Handle(pattern, l.wrap(h))
	}

	handle("GET /api/health", common, s.health)
	handle("GET /api/categories", common, s.categories)
	handle("GET /api/products", common, s.products)
	handle("GET /api/products/{slug}", common, s.product)
	handle("GET /api/builder/options", common, s.builderOptions)
	handle("POST /api/builder/quote", common, s.builderQuote)
	handle("POST /api/auth/register", strict, s.register)
	handle("POST /api/auth/login", strict, s.login)
	handle("GET /api/auth/me", common, s.requireUser(s.me))
	handle("POST /api/orders", ordersLimit, s.createOrder)
	handle("GET /api/orders", common, s.requireUser(s.myOrders))

	mux.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, http.StatusNotFound, "такого адреса в API нет")
	})

	return s.recover(s.cors(s.logRequests(mux)))
}

func (s *Server) health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (s *Server) categories(w http.ResponseWriter, r *http.Request) {
	list, err := s.catalog.Categories(r.Context())
	if err != nil {
		s.fail(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

func (s *Server) products(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	f := catalog.Filter{
		Category: q.Get("category"),
		Query:    q.Get("q"),
		Material: q.Get("material"),
		Color:    q.Get("color"),
		InStock:  q.Get("inStock") == "true",
		MinPrice: atoi(q.Get("minPrice")),
		MaxPrice: atoi(q.Get("maxPrice")),
		Sort:     q.Get("sort"),
		Limit:    atoi(q.Get("limit")),
		Offset:   atoi(q.Get("offset")),
	}
	if len([]rune(f.Query)) > 80 {
		writeError(w, http.StatusBadRequest, "слишком длинный запрос")
		return
	}
	page, err := s.catalog.List(r.Context(), f)
	if err != nil {
		s.fail(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, page)
}

func (s *Server) product(w http.ResponseWriter, r *http.Request) {
	p, err := s.catalog.Get(r.Context(), r.PathValue("slug"))
	if errors.Is(err, catalog.ErrNotFound) {
		writeError(w, http.StatusNotFound, err.Error())
		return
	}
	if err != nil {
		s.fail(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, p)
}

func (s *Server) builderOptions(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, s.builder)
}

func (s *Server) builderQuote(w http.ResponseWriter, r *http.Request) {
	var cfg builder.Config
	if !readJSON(w, r, &cfg) {
		return
	}
	q, err := s.builder.Quote(cfg)
	if err != nil {
		writeError(w, http.StatusUnprocessableEntity, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, q)
}

type credentials struct {
	Email    string `json:"email"`
	Name     string `json:"name"`
	Password string `json:"password"`
}

type session struct {
	Token string    `json:"token"`
	User  auth.User `json:"user"`
}

func (s *Server) register(w http.ResponseWriter, r *http.Request) {
	var c credentials
	if !readJSON(w, r, &c) {
		return
	}
	u, err := s.auth.Register(r.Context(), c.Email, c.Name, c.Password)
	switch {
	case errors.Is(err, auth.ErrEmailTaken):
		writeError(w, http.StatusConflict, err.Error())
	case errors.Is(err, auth.ErrInvalidInput):
		writeError(w, http.StatusUnprocessableEntity, err.Error())
	case err != nil:
		s.fail(w, r, err)
	default:
		writeJSON(w, http.StatusCreated, session{Token: s.auth.Issue(u.ID), User: u})
	}
}

func (s *Server) login(w http.ResponseWriter, r *http.Request) {
	var c credentials
	if !readJSON(w, r, &c) {
		return
	}
	u, err := s.auth.Login(r.Context(), c.Email, c.Password)
	switch {
	case errors.Is(err, auth.ErrBadLogin):
		writeError(w, http.StatusUnauthorized, err.Error())
	case err != nil:
		s.fail(w, r, err)
	default:
		writeJSON(w, http.StatusOK, session{Token: s.auth.Issue(u.ID), User: u})
	}
}

func (s *Server) me(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, userFrom(r.Context()))
}

func (s *Server) createOrder(w http.ResponseWriter, r *http.Request) {
	var in orders.Input
	if !readJSON(w, r, &in) {
		return
	}
	// войти не обязательно, но если токен прислали, заказ привяжется к аккаунту
	var userID *int64
	if token := bearer(r); token != "" {
		id, err := s.auth.Verify(token)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "войдите заново")
			return
		}
		userID = &id
	}
	o, err := s.orders.Create(r.Context(), userID, in)
	switch {
	case errors.Is(err, orders.ErrNoStock):
		writeError(w, http.StatusConflict, err.Error())
	case errors.Is(err, orders.ErrNotFound):
		writeError(w, http.StatusNotFound, err.Error())
	case errors.Is(err, orders.ErrInvalid):
		writeError(w, http.StatusUnprocessableEntity, err.Error())
	case err != nil:
		s.fail(w, r, err)
	default:
		writeJSON(w, http.StatusCreated, o)
	}
}

func (s *Server) myOrders(w http.ResponseWriter, r *http.Request) {
	list, err := s.orders.ListByUser(r.Context(), userFrom(r.Context()).ID)
	if err != nil {
		s.fail(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, list)
}

type userKey struct{}

func (s *Server) requireUser(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id, err := s.auth.Verify(bearer(r))
		if err != nil {
			writeError(w, http.StatusUnauthorized, "нужно войти")
			return
		}
		u, err := s.auth.UserByID(r.Context(), id)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "нужно войти")
			return
		}
		next(w, r.WithContext(context.WithValue(r.Context(), userKey{}, u)))
	}
}

func userFrom(ctx context.Context) auth.User {
	u, _ := ctx.Value(userKey{}).(auth.User)
	return u
}

func bearer(r *http.Request) string {
	h := r.Header.Get("Authorization")
	if t, ok := strings.CutPrefix(h, "Bearer "); ok {
		return strings.TrimSpace(t)
	}
	return ""
}

func (s *Server) fail(w http.ResponseWriter, r *http.Request, err error) {
	s.log.Error("ошибка запроса", "path", r.URL.Path, "err", err)
	writeError(w, http.StatusInternalServerError, "что-то сломалось, мы уже чиним")
}

func readJSON(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 64<<10)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		writeError(w, http.StatusBadRequest, "не получилось прочитать JSON")
		return false
	}
	return true
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func atoi(s string) int {
	n, _ := strconv.Atoi(s)
	return n
}
