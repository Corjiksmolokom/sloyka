"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, Tape } from "@/components/Decor";
import { hasApi, placeOrder, session } from "@/lib/api";
import { cart, cartCount, cartTotal, clearCart, MAX_QTY, setQty } from "@/lib/cart";
import { asset, plural, price } from "@/lib/format";
import type { Customer, Order } from "@/lib/types";

const FREE_SHIPPING = 3000;

export default function CartPage() {
  const lines = cart.use();
  const user = session.use()?.user;
  const [customer, setCustomer] = useState<Customer>({ name: "", email: "", city: "", address: "", comment: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order | null>(null);

  const subtotal = cartTotal(lines);
  const count = cartCount(lines);

  // вошедшему покупателю подставляем имя и почту, но поле можно стереть и написать своё
  useEffect(() => {
    if (user) setCustomer((c) => ({ ...c, name: c.name || user.name, email: c.email || user.email }));
  }, [user]);

  const field = (k: keyof Customer) => ({
    value: customer[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setCustomer((c) => ({ ...c, [k]: e.target.value })),
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      const o = await placeOrder(customer, lines);
      setOrder(o);
      clearCart();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (order) {
    return (
      <div className="mx-auto max-w-2xl px-5 pt-16 text-center">
        <Heart className="mx-auto h-20 w-20" />
        <p className="hand mt-4 text-3xl text-red">спасибо!</p>
        <h1 className="font-serif text-5xl font-semibold">Заказ {order.number} принят</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-ink-soft">
          {hasApi
            ? "Сервер сохранил заказ и списал товары со склада. Его видно в разделе «Мои заказы»."
            : "Это витрина на GitHub Pages, поэтому заказ сохранился только в вашем браузере. Его видно в разделе «Мои заказы»."}
        </p>
        <p className="mono mt-3 text-2xl">{price(order.total)}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/account/" className="btn">
            мои заказы
          </Link>
          <Link href="/catalog/" className="btn-line">
            в каталог
          </Link>
        </div>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-2xl px-5 pt-20 text-center">
        <Heart className="mx-auto h-20 w-20" />
        <h1 className="mt-4 font-serif text-5xl font-semibold">Корзина пока пустая</h1>
        <p className="mt-3 text-lg text-ink-soft">Самое время налить какао и выбрать кого-нибудь пушистого.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/catalog/" className="btn">
            в каталог
          </Link>
          <Link href="/builder/" className="btn-line">
            собрать фигурку
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10">
      <p className="kicker">твоя полка</p>
      <h1 className="font-serif text-5xl font-semibold sm:text-6xl">Корзина</h1>
      <p className="mono mt-1 text-[0.85rem] text-ink-soft">
        {count} {plural(count, "позиция", "позиции", "позиций")} · {price(subtotal)}
      </p>

      <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="sheet relative px-5 pt-6 pb-2">
          <Tape className="-top-3 left-10" />
          <ul>
            {lines.map((l, i) => (
              <li key={l.key} className={`flex items-center gap-5 py-5 ${i ? "cut" : ""}`}>
                <div
                  className="shrink-0 bg-white p-1.5 pb-4 shadow-[0_8px_16px_-10px_rgb(58_48_42/0.5)]"
                  style={{ transform: `rotate(${i % 2 ? 2.5 : -2}deg)` }}
                >
                  <div className="grid h-20 w-20 place-items-center" style={{ background: "#f1dcd4" }}>
                    {l.kind === "product" ? (
                      <img src={asset(l.image)} alt="" className="h-full w-full object-contain" />
                    ) : (
                      <span className="hand text-center text-lg leading-tight">своя<br />фигурка</span>
                    )}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  {l.kind === "product" ? (
                    <Link href={`/product/${l.slug}/`} className="font-serif text-xl font-semibold hover:underline">
                      {l.title}
                    </Link>
                  ) : (
                    <p className="font-serif text-xl font-semibold">{l.title}</p>
                  )}
                  <p className="mono text-[0.78rem] text-ink-soft">{price(l.price)} за штуку</p>
                  <div className="mt-2 flex items-center gap-4">
                    <div className="mono flex items-center border-[1.5px] border-ink text-[0.9rem]">
                      <button type="button" className="h-8 w-8 hover:bg-butter" onClick={() => setQty(l.key, l.qty - 1)} aria-label="Меньше">
                        −
                      </button>
                      <span className="w-7 text-center tabular-nums">{l.qty}</span>
                      <button
                        type="button"
                        className="h-8 w-8 hover:bg-butter disabled:opacity-40"
                        disabled={l.qty >= MAX_QTY}
                        onClick={() => setQty(l.key, l.qty + 1)}
                        aria-label="Больше"
                      >
                        +
                      </button>
                    </div>
                    <button type="button" className="mono text-[0.78rem] text-ink-faint underline underline-offset-4 hover:text-red" onClick={() => setQty(l.key, 0)}>
                      убрать
                    </button>
                  </div>
                </div>
                <div className="mono text-lg tabular-nums">{price(l.price * l.qty)}</div>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={submit} className="sheet relative space-y-3 px-6 pt-7 pb-6 lg:sticky lg:top-28">
          <Tape kind="kraft" className="-top-3 right-8" style={{ ["--rot" as string]: "4deg" }} />
          <p className="kicker">оформление</p>
          <h2 className="font-serif text-3xl font-semibold">Куда везти</h2>
          <input className="field" required maxLength={80} placeholder="Как вас зовут" autoComplete="name" {...field("name")} />
          <input className="field" required type="email" maxLength={120} placeholder="Почта для письма о заказе" autoComplete="email" {...field("email")} />
          <input className="field" required maxLength={80} placeholder="Город" autoComplete="address-level2" {...field("city")} />
          <input className="field" required maxLength={200} placeholder="Адрес или пункт выдачи" autoComplete="street-address" {...field("address")} />
          <textarea className="field min-h-20" maxLength={500} placeholder="Пожелания, например «упакуйте как подарок»" {...field("comment")} />

          <div className="cut pt-4">
            <div className="mono flex items-baseline gap-2 text-[0.85rem]">
              <span>товары</span>
              <span className="flex-1 border-b border-dotted border-ink/30" />
              <span className="tabular-nums">{price(subtotal)}</span>
            </div>
            <p className="hand mt-1 text-lg leading-tight text-red">
              {subtotal >= FREE_SHIPPING
                ? "доставка за наш счёт"
                : `доставку оплатите при получении, ещё ${price(FREE_SHIPPING - subtotal)} и она будет бесплатной`}
            </p>
            <div className="mono mt-3 text-3xl tabular-nums">{price(subtotal)}</div>
          </div>

          {error && <p className="bg-rose-soft p-3 font-bold">{error}</p>}
          <button type="submit" className="btn w-full" disabled={sending}>
            {sending ? "отправляем…" : "оформить заказ"}
          </button>
          {!hasApi && <p className="mono text-center text-[0.7rem] text-ink-faint">учебная витрина: деньги не списываются, заказ сохранится в браузере</p>}
        </form>
      </div>
    </div>
  );
}
