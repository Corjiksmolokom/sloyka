"use client";

import { createStore } from "./store";
import type { BuildConfig, CartLine, Product } from "./types";

export const MAX_QTY = 20;

export const cart = createStore<CartLine[]>("sloyka.cart", []);

export function addProduct(p: Product, qty = 1) {
  cart.set((lines) => {
    const key = `p:${p.slug}`;
    const found = lines.find((l) => l.key === key);
    if (found) {
      const limit = Math.min(MAX_QTY, p.stock);
      return lines.map((l) => (l.key === key ? { ...l, qty: Math.min(limit, l.qty + qty) } : l));
    }
    return [
      ...lines,
      { key, kind: "product", slug: p.slug, title: p.title, image: p.image, price: p.price, qty: Math.min(qty, p.stock) },
    ];
  });
}

export function addBuild(config: BuildConfig, title: string, price: number) {
  cart.set((lines) => {
    const key = `b:${JSON.stringify({ ...config, accessories: [...config.accessories].sort() })}`;
    const found = lines.find((l) => l.key === key);
    if (found) {
      return lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
    }
    return [...lines, { key, kind: "build", config, title, price, qty: 1 }];
  });
}

export function setQty(key: string, qty: number) {
  cart.set((lines) =>
    qty <= 0 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty: Math.min(MAX_QTY, qty) } : l)),
  );
}

export function clearCart() {
  cart.set([]);
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.qty, 0);
}

export function cartTotal(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.price * l.qty, 0);
}
