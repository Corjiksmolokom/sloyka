// Команда api запускает сервер магазина «Слойка»
package main

import (
	"context"
	"crypto/rand"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"sloyka/internal/auth"
	"sloyka/internal/builder"
	"sloyka/internal/catalog"
	"sloyka/internal/db"
	"sloyka/internal/httpapi"
	"sloyka/internal/orders"
)

func main() {
	log := slog.New(slog.NewTextHandler(os.Stdout, nil))
	if err := run(log); err != nil {
		log.Error("сервер остановился с ошибкой", "err", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	conn, err := db.Open(ctx, env("SLOYKA_DB", "sloyka.db"))
	if err != nil {
		return err
	}
	defer conn.Close()

	store := catalog.NewStore(conn)
	if err := store.Seed(ctx); err != nil {
		return err
	}

	secret := []byte(os.Getenv("SLOYKA_SECRET"))
	if len(secret) < 32 {
		// без секрета выдаём случайный: токены просто перестанут действовать после перезапуска
		log.Warn("SLOYKA_SECRET не задан или короче 32 символов, беру случайный")
		secret = make([]byte, 32)
		rand.Read(secret)
	}

	opts := builder.Default()
	api := httpapi.New(httpapi.Deps{
		Catalog: store,
		Auth:    auth.NewService(conn, secret),
		Orders:  orders.NewService(conn, opts),
		Builder: opts,
		Origins: strings.Split(env("SLOYKA_ORIGINS", "http://localhost:3000"), ","),
		Log:     log,
	})

	srv := &http.Server{
		Addr:              env("SLOYKA_ADDR", "127.0.0.1:8080"),
		Handler:           api.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	errc := make(chan error, 1)
	go func() {
		log.Info("слойка печётся", "addr", "http://"+srv.Addr)
		errc <- srv.ListenAndServe()
	}()

	select {
	case err := <-errc:
		if !errors.Is(err, http.ErrServerClosed) {
			return err
		}
	case <-ctx.Done():
		log.Info("останавливаюсь")
	}
	shutdown, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	return srv.Shutdown(shutdown)
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
