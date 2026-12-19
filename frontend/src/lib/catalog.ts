import catalogJson from "@/data/generated/catalog.json";
import builderJson from "@/data/generated/builder.json";
import type { BuilderOptions, BuildConfig, Category, Product, Quote } from "./types";

// Эти файлы выгружает из SQLite команда `go run ./cmd/export`, сайт на Pages собирается из них
export const categories = catalogJson.categories as Category[];
export const products = catalogJson.products as unknown as Product[];
export const builderOptions = builderJson as unknown as BuilderOptions;

export function productBySlug(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function categoryBySlug(slug: string) {
  return categories.find((c) => c.slug === slug);
}

// Цвет бумаги, на которой «сфотографирован» товар
export const categoryTint: Record<string, string> = {
  figurki: "#f1dcd4",
  modelki: "#d9e0cd",
  plastik: "#d8e1ea",
  printery: "#f0e2bd",
};

export type Filters = {
  category?: string;
  q?: string;
  material?: string;
  color?: string;
  inStock?: boolean;
  maxPrice?: number;
  sort?: "popular" | "price_asc" | "price_desc" | "new";
};

function words(s: string) {
  return s
    .toLowerCase()
    .replaceAll("ё", "е")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

// Тот же смысл, что у поиска в Go: каждое слово запроса должно найтись как начало слова в товаре
export function filterProducts(list: Product[], f: Filters): Product[] {
  const query = words(f.q ?? "").slice(0, 6);
  let out = list.filter((p) => {
    if (f.category && p.category !== f.category) return false;
    if (f.material && p.material !== f.material) return false;
    if (f.color && p.color !== f.color) return false;
    if (f.inStock && p.stock <= 0) return false;
    if (f.maxPrice && p.price > f.maxPrice) return false;
    if (query.length) {
      const hay = words([p.title, p.subtitle, p.description, p.tags.join(" ")].join(" "));
      return query.every((q) => hay.some((w) => w.startsWith(q)));
    }
    return true;
  });
  const pos = new Map(list.map((p, i) => [p.slug, i]));
  const byPos = (a: Product, b: Product) => pos.get(a.slug)! - pos.get(b.slug)!;
  switch (f.sort) {
    case "price_asc":
      out = [...out].sort((a, b) => a.price - b.price || byPos(a, b));
      break;
    case "price_desc":
      out = [...out].sort((a, b) => b.price - a.price || byPos(a, b));
      break;
    case "new":
      out = [...out].sort((a, b) => Number(b.isNew) - Number(a.isNew) || byPos(a, b));
      break;
  }
  return out;
}

// Цена фигурки по той же формуле, что builder.Quote в Go. При заказе её всё равно пересчитает сервер
export function quote(o: BuilderOptions, c: BuildConfig): Quote | null {
  const ch = o.characters.find((x) => x.id === c.character);
  const mat = o.materials.find((x) => x.id === c.material);
  const col = o.colors.find((x) => x.id === c.color);
  const size = o.sizes.find((x) => x.id === c.size);
  if (!ch || !mat || !col || !size) return null;

  const figure = Math.floor((Math.floor(((ch.base + mat.extra) * size.percent) / 100) + 5) / 10) * 10;
  const lines = [{ title: `${ch.title} ${lower(size.title)}, ${mat.title}`, amount: figure }];
  let total = figure;
  let hours = size.hours;
  for (const id of c.accessories) {
    const acc = o.accessories.find((x) => x.id === id);
    if (!acc) return null;
    lines.push({ title: acc.title, amount: acc.price });
    total += acc.price;
    hours += 1;
  }
  const title = c.name
    ? `${ch.title} «${c.name}»`
    : `${ch.title}, ${lower(col.title)}, ${lower(mat.title)}`;
  return { title, lines, total, hours };
}

function lower(s: string) {
  return /^[А-ЯЁ][а-яё]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}
