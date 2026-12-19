"use client";

import Link from "next/link";
import { useState } from "react";
import { addProduct } from "@/lib/cart";
import { categoryTint } from "@/lib/catalog";
import { asset, price } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Tape } from "./Decor";

const tilts = [-1.6, 1.2, -0.6, 1.8, -1.1, 0.7];
const tapes = ["", "stripes", "dots", "check", "kraft"] as const;

export function ProductCard({ product: p, index = 0 }: { product: Product; index?: number }) {
  const [added, setAdded] = useState(false);
  const soldOut = p.stock <= 0;

  function add() {
    addProduct(p);
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }

  return (
    <article className="group flex flex-col">
      <Link
        href={`/product/${p.slug}/`}
        className="polaroid block transition-transform duration-300 group-hover:rotate-0 group-hover:-translate-y-1"
        style={{ transform: `rotate(${tilts[index % tilts.length]}deg)` }}
      >
        <Tape kind={tapes[index % tapes.length]} className="-top-3 left-1/2 -translate-x-1/2" style={{ ["--rot" as string]: `${index % 2 ? 3 : -4}deg` }} />
        <div className="polaroid-photo aspect-square" style={{ ["--tint" as string]: categoryTint[p.category] }}>
          <img src={asset(p.image)} alt={p.title} loading="lazy" className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-[1.04]" />
          {p.isNew && <span className="stamp absolute right-2 top-2 rotate-[8deg] bg-sheet/40 px-1.5 py-0.5 text-[0.62rem]">новинка</span>}
        </div>
        <p className="hand truncate px-1 py-2.5 text-center text-[1.15rem] text-ink-soft">{p.subtitle}</p>
      </Link>

      <div className="mt-4 flex flex-1 flex-col px-1">
        <Link href={`/product/${p.slug}/`} className="font-serif text-[1.45rem] font-semibold leading-tight hover:text-red">
          {p.title}
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="tag">
            {p.oldPrice && <s className="text-ink-faint">{price(p.oldPrice)}</s>}
            {price(p.price)}
          </span>
          <button
            type="button"
            onClick={add}
            disabled={soldOut}
            className="mono text-[0.82rem] underline decoration-dotted underline-offset-4 hover:text-red disabled:opacity-40"
            aria-label={soldOut ? "Нет в наличии" : `Положить «${p.title}» в корзину`}
          >
            {soldOut ? "закончился" : added ? "лежит в корзине" : "+ в корзину"}
          </button>
        </div>
      </div>
    </article>
  );
}
