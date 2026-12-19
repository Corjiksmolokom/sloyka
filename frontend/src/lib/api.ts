"use client";

import { createStore } from "./store";
import type { CartLine, Customer, Order, Product, User } from "./types";
import type { Filters } from "./catalog";
import { filterProducts, products } from "./catalog";

// Если адрес API задан, сайт говорит с сервером на Go. Без него (на GitHub Pages)
// работает витрина: каталог из выгрузки, заказы сохраняются в браузере
export const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
export const hasApi = API_URL !== "";

export const session = createStore<{ token: string; user: User } | null>("sloyka.session", null);
const localOrders = createStore<Order[]>("sloyka.orders", []);

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = session.get()?.token;
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError("Сервер не отвечает. Он точно запущен?", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) session.set(null);
    throw new ApiError(body.error ?? "Что-то пошло не так", res.status);
  }
  return body as T;
}

export async function searchProducts(f: Filters): Promise<Product[]> {
  if (!hasApi) return filterProducts(products, f);
  const qs = new URLSearchParams({ limit: "100" });
  if (f.category) qs.set("category", f.category);
  if (f.q) qs.set("q", f.q);
  if (f.material) qs.set("material", f.material);
  if (f.color) qs.set("color", f.color);
  if (f.inStock) qs.set("inStock", "true");
  if (f.maxPrice) qs.set("maxPrice", String(f.maxPrice));
  if (f.sort && f.sort !== "popular") qs.set("sort", f.sort);
  const page = await call<{ items: Product[] }>(`/api/products?${qs}`);
  return page.items;
}

// Живой остаток с сервера. На витрине берём число из выгрузки
export async function fetchStock(slug: string): Promise<number | null> {
  if (!hasApi) return null;
  const p = await call<Product>(`/api/products/${encodeURIComponent(slug)}`);
  return p.stock;
}

export async function placeOrder(customer: Customer, lines: CartLine[]): Promise<Order> {
  const items = lines.map((l) =>
    l.kind === "product" ? { kind: "product", slug: l.slug, qty: l.qty } : { kind: "build", config: l.config, qty: l.qty },
  );
  if (hasApi) {
    return call<Order>("/api/orders", { method: "POST", body: JSON.stringify({ customer, items }) });
  }
  const prev = localOrders.get();
  const order: Order = {
    number: `СЛ-В${String(prev.length + 1).padStart(4, "0")}`,
    status: "new",
    total: lines.reduce((n, l) => n + l.price * l.qty, 0),
    createdAt: new Date().toISOString(),
    items: lines.map((l) => ({
      kind: l.kind,
      slug: l.kind === "product" ? l.slug : undefined,
      title: l.title,
      unitPrice: l.price,
      qty: l.qty,
    })),
  };
  localOrders.set([order, ...prev]);
  return order;
}

export async function myOrders(): Promise<Order[]> {
  if (!hasApi) return localOrders.get();
  return call<Order[]>("/api/orders");
}

export async function login(email: string, password: string) {
  const s = await call<{ token: string; user: User }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  session.set(s);
  return s.user;
}

export async function register(email: string, name: string, password: string) {
  const s = await call<{ token: string; user: User }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, name, password }),
  });
  session.set(s);
  return s.user;
}

export function logout() {
  session.set(null);
}
