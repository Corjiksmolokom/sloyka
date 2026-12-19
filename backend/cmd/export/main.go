// Команда export выгружает каталог и настройки конструктора в JSON для статической сборки сайта.
// GitHub Pages не умеет запускать Go, поэтому сайт там собирается из этих файлов,
// а данные проходят тот же путь, что и в API: миграции, наполнение, выборка из SQLite
package main

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"

	"sloyka/internal/builder"
	"sloyka/internal/catalog"
	"sloyka/internal/db"
)

func main() {
	out := "../frontend/src/data/generated"
	if len(os.Args) > 1 {
		out = os.Args[1]
	}
	if err := run(out); err != nil {
		fmt.Fprintln(os.Stderr, "выгрузка не удалась:", err)
		os.Exit(1)
	}
}

func run(out string) error {
	ctx := context.Background()
	conn, err := db.Open(ctx, ":memory:")
	if err != nil {
		return err
	}
	defer conn.Close()

	store := catalog.NewStore(conn)
	if err := store.Seed(ctx); err != nil {
		return err
	}
	cats, err := store.Categories(ctx)
	if err != nil {
		return err
	}
	page, err := store.List(ctx, catalog.Filter{Limit: 100})
	if err != nil {
		return err
	}

	if err := os.MkdirAll(out, 0o755); err != nil {
		return err
	}
	files := map[string]any{
		"catalog.json": map[string]any{"categories": cats, "products": page.Items},
		"builder.json": builder.Default(),
	}
	for name, v := range files {
		data, err := json.MarshalIndent(v, "", "  ")
		if err != nil {
			return err
		}
		path := filepath.Join(out, name)
		if err := os.WriteFile(path, append(data, '\n'), 0o644); err != nil {
			return err
		}
		fmt.Println("записал", path)
	}
	return nil
}
