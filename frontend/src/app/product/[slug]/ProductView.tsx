"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Tape } from "@/components/Decor";
import { ModelView } from "@/components/Lazy3D";
import { modelSources } from "@/data/models";
import { fetchStock } from "@/lib/api";
import { addProduct, MAX_QTY } from "@/lib/cart";
import { categoryTint } from "@/lib/catalog";
import { asset, price } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductView({ product: p }: { product: Product }) {
  const [view, setView] = useState<"3d" | "photo">("photo");
  const [qty, setQty] = useState(1);
  const [stock, setStock] = useState(p.stock);
  const [added, setAdded] = useState(false);
  const source = modelSources[p.model.file];

  useEffect(() => {
    fetchStock(p.slug)
      .then((s) => s !== null && setStock(s))
      .catch(() => {});
  }, [p.slug]);

  const limit = Math.min(MAX_QTY, stock);

  function add() {
    addProduct({ ...p, stock }, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-12 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div>
        <div className="polaroid rotate-[-1deg] !pb-3">
          <Tape className="-top-3 left-10" />
          <Tape kind="dots" className="-top-3 right-10" style={{ ["--rot" as string]: "5deg" }} />
          <div className="polaroid-photo aspect-square" style={{ ["--tint" as string]: categoryTint[p.category] }}>
            {view === "3d" ? (
              <ModelView spec={p.model} className="!absolute inset-0" />
            ) : (
              <img src={asset(p.image)} alt={p.title} className="h-full w-full object-contain p-6" />
            )}
          </div>
          <div className="flex items-center justify-between gap-3 px-1 pt-3">
            <p className="hand text-lg text-ink-soft">{view === "3d" ? "тяните, чтобы покрутить" : p.subtitle}</p>
            <div className="flex gap-1.5">
              <button type="button" className="pick !py-1" data-on={view === "photo"} onClick={() => setView("photo")}>
                фото
              </button>
              <button type="button" className="pick !py-1" data-on={view === "3d"} onClick={() => setView("3d")}>
                3D
              </button>
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center gap-3">
          {p.isNew && <span className="stamp rotate-[-3deg] px-2 py-0.5 text-[0.68rem]">новинка</span>}
          <span className="kicker">№ {String(p.slug.length * 7 + p.price % 97).padStart(3, "0")}</span>
        </div>
        <h1 className="font-serif mt-3 text-5xl leading-[1.02] font-semibold sm:text-6xl">{p.title}</h1>
        <p className="hand mt-2 text-2xl text-ink-soft">{p.subtitle}</p>

        <div className="mt-6 flex items-center gap-4">
          <span className="tag !text-xl !py-1">{price(p.price)}</span>
          {p.oldPrice && <s className="mono text-ink-faint">{price(p.oldPrice)}</s>}
        </div>
        <p className={`mono mt-3 text-[0.85rem] ${stock > 0 ? "text-sage" : "text-red"}`}>
          {stock > 5 ? "есть на полке" : stock > 0 ? `осталось совсем чуть-чуть: ${stock} шт.` : "разобрали, скоро напечатаем ещё"}
        </p>

        <p className="mt-6 text-[1.08rem] leading-relaxed">{p.description}</p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <div className="mono flex items-center border-[1.5px] border-ink">
            <button type="button" className="h-10 w-10 hover:bg-butter" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Меньше">
              −
            </button>
            <span className="w-8 text-center tabular-nums" aria-live="polite">
              {qty}
            </span>
            <button type="button" className="h-10 w-10 hover:bg-butter" onClick={() => setQty((q) => Math.min(limit, q + 1))} aria-label="Больше">
              +
            </button>
          </div>
          <button type="button" className="btn" disabled={stock <= 0} onClick={add}>
            {added ? "уже в корзине" : "положить в корзину"}
          </button>
          {added && (
            <Link href="/cart/" className="mono text-[0.85rem] underline underline-offset-4">
              перейти в корзину
            </Link>
          )}
        </div>

        <dl className="sheet-lined sheet mt-10 px-6 py-3">
          {p.specs.map(([k, v]) => (
            <div key={k} className="flex h-7 items-end justify-between gap-4">
              <dt className="mono text-[0.8rem] text-ink-soft">{k}</dt>
              <dd className="text-right">{v}</dd>
            </div>
          ))}
        </dl>

        {source && (
          <p className="mt-6 text-[0.92rem] leading-relaxed text-ink-soft">
            Модель «
            <a href={source.url} className="underline decoration-dotted underline-offset-2 hover:text-red" target="_blank" rel="noreferrer">
              {source.title}
            </a>
            » нарисовал(а) {source.author}, лицензия{" "}
            <a href={source.licenseUrl} className="underline decoration-dotted underline-offset-2 hover:text-red" target="_blank" rel="noreferrer">
              {source.license}
            </a>
            . Мы только печатаем и красим.
          </p>
        )}
      </div>
    </div>
  );
}
