"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Squiggle, Star } from "@/components/Decor";
import { ProductCard } from "@/components/ProductCard";
import { hasApi, searchProducts } from "@/lib/api";
import { categories, categoryBySlug, filterProducts, products, type Filters } from "@/lib/catalog";
import { plural, price } from "@/lib/format";
import type { Product } from "@/lib/types";

const sorts = [
  { id: "popular", label: "Сначала любимые" },
  { id: "new", label: "Сначала новинки" },
  { id: "price_asc", label: "Подешевле" },
  { id: "price_desc", label: "Подороже" },
] as const;

const priceSteps = [1000, 2000, 30000];

export function CatalogView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters: Filters = {
    category: params.get("category") ?? undefined,
    q: params.get("q") ?? undefined,
    material: params.get("material") ?? undefined,
    color: params.get("color") ?? undefined,
    inStock: params.get("inStock") === "true",
    maxPrice: Number(params.get("maxPrice")) || undefined,
    sort: (params.get("sort") as Filters["sort"]) ?? "popular",
  };
  const key = params.toString();

  const [query, setQuery] = useState(filters.q ?? "");
  const [items, setItems] = useState<Product[]>(() => filterProducts(products, filters));
  const [error, setError] = useState("");

  // фильтры живут в адресе, чтобы подборку можно было отправить подруге
  function update(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  }

  useEffect(() => {
    setQuery(params.get("q") ?? "");
  }, [params]);

  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== query.trim()) update({ q: query.trim() || undefined });
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let alive = true;
    searchProducts(filters)
      .then((list) => alive && (setItems(list), setError("")))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [key]);

  const scope = useMemo(
    () => products.filter((p) => !filters.category || p.category === filters.category),
    [filters.category],
  );
  const materials = [...new Set(scope.map((p) => p.material).filter(Boolean))];
  const colors = [...new Map(scope.map((p) => [p.color, p.colorHex])).entries()];
  const cat = filters.category ? categoryBySlug(filters.category) : undefined;
  const dirty = Boolean(filters.q || filters.material || filters.color || filters.inStock || filters.maxPrice);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12">
      <p className="kicker">{cat ? cat.tagline : "все полки сразу"}</p>
      <h1 className="font-serif mt-1.5 text-5xl font-semibold sm:text-6xl">{cat ? cat.title : "Каталог"}</h1>
      <Squiggle className="mt-2 h-3 w-32 text-red/70" />

      <div className="mt-8 flex flex-wrap gap-2">
        <button type="button" className="pick" data-on={!filters.category} onClick={() => update({ category: undefined, material: undefined, color: undefined })}>
          всё подряд
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            className="pick"
            data-on={filters.category === c.slug}
            onClick={() => update({ category: c.slug, material: undefined, color: undefined })}
          >
            {c.title.toLowerCase()}
            <span className="text-ink-faint">{c.count}</span>
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="sheet relative h-fit space-y-7 px-5 pt-7 pb-6 lg:sticky lg:top-6">
          <span className="tape stripes -top-3 left-8" aria-hidden />
          <label className="block">
            <span className="kicker">поиск</span>
            <input
              className="field mt-1"
              type="search"
              placeholder="котик, ёлочка, petg"
              value={query}
              maxLength={80}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          {materials.length > 1 && (
            <fieldset>
              <legend className="kicker">пластик</legend>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {materials.map((m) => (
                  <button key={m} type="button" className="pick !px-2.5 !py-1 !text-[0.76rem]" data-on={filters.material === m} onClick={() => update({ material: filters.material === m ? undefined : m })}>
                    {m}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend className="kicker">цвет</legend>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {colors.map(([name, hex]) => (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={filters.color === name}
                  onClick={() => update({ color: filters.color === name ? undefined : name })}
                  className={`h-8 w-8 rounded-full transition-transform hover:scale-110 ${filters.color === name ? "outline-[1.5px] outline-offset-[3px] outline-ink outline" : ""}`}
                  style={{ background: hex, boxShadow: "inset 0 0 0 1px rgb(58 48 42 / .15)" }}
                />
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="kicker">цена</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {priceSteps.map((p) => (
                <button key={p} type="button" className="pick !px-2.5 !py-1 !text-[0.76rem]" data-on={filters.maxPrice === p} onClick={() => update({ maxPrice: filters.maxPrice === p ? undefined : String(p) })}>
                  до {price(p)}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#c0533e]"
              checked={filters.inStock}
              onChange={(e) => update({ inStock: e.target.checked ? "true" : undefined })}
            />
            <span className="hand text-lg">только то, что есть</span>
          </label>

          {dirty && (
            <button type="button" className="btn-line w-full !py-2 !text-[0.8rem]" onClick={() => update({ q: undefined, material: undefined, color: undefined, inStock: undefined, maxPrice: undefined })}>
              сбросить фильтры
            </button>
          )}
        </aside>

        <section aria-live="polite">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <p className="mono text-[0.85rem] text-ink-soft">
              {items.length} {plural(items.length, "позиция", "позиции", "позиций")}
              {hasApi && <span className="ml-3 text-sage">· поиск на сервере</span>}
            </p>
            <select
              className="field mono !w-auto !text-[0.85rem]"
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value === "popular" ? undefined : e.target.value })}
              aria-label="Сортировка"
            >
              {sorts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="sheet mb-6 p-4 text-red">{error}</p>}

          {items.length ? (
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p, i) => (
                <ProductCard key={p.slug} product={p} index={i} />
              ))}
            </div>
          ) : (
            <div className="sheet-lined sheet grid place-items-center px-6 py-16 text-center">
              <Star className="h-10 w-10 text-mustard" />
              <p className="font-serif mt-4 text-3xl font-semibold">Ничего не нашлось</p>
              <p className="hand mt-2 text-xl text-ink-soft">попробуйте другое слово или сбросьте фильтры</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
