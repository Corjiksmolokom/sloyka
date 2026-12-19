package httpapi_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"sloyka/internal/auth"
	"sloyka/internal/builder"
	"sloyka/internal/catalog"
	"sloyka/internal/db"
	"sloyka/internal/httpapi"
	"sloyka/internal/orders"
)

func newServer(t *testing.T) http.Handler {
	t.Helper()
	ctx := context.Background()
	conn, err := db.Open(ctx, ":memory:")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { conn.Close() })
	store := catalog.NewStore(conn)
	if err := store.Seed(ctx); err != nil {
		t.Fatal(err)
	}
	opts := builder.Default()
	return httpapi.New(httpapi.Deps{
		Catalog: store,
		Auth:    auth.NewService(conn, []byte("test-secret-test-secret-test-secret")),
		Orders:  orders.NewService(conn, opts),
		Builder: opts,
		Origins: []string{"http://localhost:3000"},
	}).Handler()
}

func call(t *testing.T, h http.Handler, method, path, token string, body any) (*httptest.ResponseRecorder, map[string]any) {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		json.NewEncoder(&buf).Encode(body)
	}
	req := httptest.NewRequest(method, path, &buf)
	req.RemoteAddr = "10.0.0.1:1234"
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	var out map[string]any
	json.Unmarshal(rec.Body.Bytes(), &out)
	return rec, out
}

func TestCatalogEndpoints(t *testing.T) {
	h := newServer(t)

	rec, body := call(t, h, "GET", "/api/products?category=figurki&limit=3", "", nil)
	if rec.Code != 200 {
		t.Fatalf("статус %d", rec.Code)
	}
	if n := len(body["items"].([]any)); n != 3 {
		t.Fatalf("ждали 3 товара, пришло %d", n)
	}
	if body["total"].(float64) < 3 {
		t.Fatalf("total %v", body["total"])
	}

	rec, body = call(t, h, "GET", "/api/products/kotik-zefir", "", nil)
	if rec.Code != 200 || body["title"] != "Котик Зефир" {
		t.Fatalf("товар: %d %v", rec.Code, body)
	}

	rec, _ = call(t, h, "GET", "/api/products/nope", "", nil)
	if rec.Code != 404 {
		t.Fatalf("ждали 404, получили %d", rec.Code)
	}

	rec, _ = call(t, h, "GET", "/api/whatever", "", nil)
	if rec.Code != 404 {
		t.Fatalf("неизвестный адрес дал %d", rec.Code)
	}
}

func TestQuoteEndpoint(t *testing.T) {
	h := newServer(t)
	rec, body := call(t, h, "POST", "/api/builder/quote", "", builder.Config{
		Character: "cat", Material: "pla", Color: "mint", Size: "m", Accessories: []string{"pouch"},
	})
	if rec.Code != 200 || body["total"].(float64) != 870 {
		t.Fatalf("расчёт: %d %v", rec.Code, body)
	}

	rec, _ = call(t, h, "POST", "/api/builder/quote", "", map[string]any{"character": "cat", "lol": 1})
	if rec.Code != 400 {
		t.Fatalf("лишнее поле должно давать 400, а дало %d", rec.Code)
	}
}

func TestRegisterLoginAndOrders(t *testing.T) {
	h := newServer(t)

	rec, body := call(t, h, "POST", "/api/auth/register", "", map[string]string{
		"email": "masha@example.com", "name": "Маша", "password": "kakao-s-zefirom",
	})
	if rec.Code != 201 {
		t.Fatalf("регистрация: %d %v", rec.Code, body)
	}

	rec, _ = call(t, h, "POST", "/api/auth/register", "", map[string]string{
		"email": "MASHA@example.com", "name": "Маша", "password": "kakao-s-zefirom",
	})
	if rec.Code != 409 {
		t.Fatalf("повторная почта дала %d", rec.Code)
	}

	rec, _ = call(t, h, "POST", "/api/auth/login", "", map[string]string{
		"email": "masha@example.com", "password": "не тот пароль",
	})
	if rec.Code != 401 {
		t.Fatalf("неверный пароль дал %d", rec.Code)
	}

	rec, body = call(t, h, "POST", "/api/auth/login", "", map[string]string{
		"email": "masha@example.com", "password": "kakao-s-zefirom",
	})
	if rec.Code != 200 {
		t.Fatalf("вход: %d", rec.Code)
	}
	token := body["token"].(string)

	rec, _ = call(t, h, "GET", "/api/orders", "", nil)
	if rec.Code != 401 {
		t.Fatalf("заказы без токена дали %d", rec.Code)
	}

	order := map[string]any{
		"customer": map[string]string{
			"name": "Маша", "email": "masha@example.com", "city": "Казань", "address": "ул. Пушкина, 1",
		},
		"items": []map[string]any{
			{"kind": "product", "slug": "kotik-zefir", "qty": 2},
			{"kind": "build", "qty": 1, "config": map[string]any{
				"character": "bear", "material": "pla", "color": "cocoa", "size": "m", "accessories": []string{"card"},
			}},
		},
	}
	rec, body = call(t, h, "POST", "/api/orders", token, order)
	if rec.Code != 201 {
		t.Fatalf("заказ: %d %v", rec.Code, body)
	}
	if body["total"].(float64) != 2*890+690+120 {
		t.Fatalf("итог %v", body["total"])
	}
	if body["number"] != "СЛ-00001" {
		t.Fatalf("номер %v", body["number"])
	}

	_, product := call(t, h, "GET", "/api/products/kotik-zefir", "", nil)
	if product["stock"].(float64) != 12 {
		t.Fatalf("остаток не списался: %v", product["stock"])
	}

	rec, _ = call(t, h, "GET", "/api/orders", token, nil)
	var list []map[string]any
	json.Unmarshal(rec.Body.Bytes(), &list)
	if rec.Code != 200 || len(list) != 1 || len(list[0]["items"].([]any)) != 2 {
		t.Fatalf("мои заказы: %d %s", rec.Code, rec.Body.String())
	}
}

func TestOrderOutOfStockChangesNothing(t *testing.T) {
	h := newServer(t)
	order := map[string]any{
		"customer": map[string]string{
			"name": "Петя", "email": "petya@example.com", "city": "Пермь", "address": "ул. Ленина, 5",
		},
		"items": []map[string]any{
			{"kind": "product", "slug": "yolochka", "qty": 1},
			{"kind": "product", "slug": "printer-kroha-maks", "qty": 4},
		},
	}
	rec, body := call(t, h, "POST", "/api/orders", "", order)
	if rec.Code != 409 {
		t.Fatalf("ждали 409, получили %d %v", rec.Code, body)
	}
	_, tree := call(t, h, "GET", "/api/products/yolochka", "", nil)
	if tree["stock"].(float64) != 20 {
		t.Fatalf("ёлочка списалась, хотя заказ не прошёл: %v", tree["stock"])
	}
}

func TestOrderValidation(t *testing.T) {
	h := newServer(t)
	rec, _ := call(t, h, "POST", "/api/orders", "", map[string]any{
		"customer": map[string]string{"name": "Аня", "email": "не почта", "city": "Омск", "address": "дом"},
		"items":    []map[string]any{{"kind": "product", "slug": "yolochka", "qty": 1}},
	})
	if rec.Code != 422 {
		t.Fatalf("кривая почта дала %d", rec.Code)
	}
}

func TestCORSAndRateLimit(t *testing.T) {
	h := newServer(t)

	req := httptest.NewRequest("OPTIONS", "/api/products", nil)
	req.Header.Set("Origin", "http://localhost:3000")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 204 || rec.Header().Get("Access-Control-Allow-Origin") != "http://localhost:3000" {
		t.Fatalf("CORS: %d %v", rec.Code, rec.Header())
	}

	req = httptest.NewRequest("GET", "/api/health", nil)
	req.Header.Set("Origin", "https://evil.example")
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Fatal("чужой origin получил разрешение")
	}

	var last int
	for i := 0; i < 21; i++ {
		rec, _ := call(t, h, "POST", "/api/auth/login", "", map[string]string{"email": "x@x.ru", "password": "12345678"})
		last = rec.Code
	}
	if last != 429 {
		t.Fatalf("21-й вход за минуту дал %d", last)
	}
}
