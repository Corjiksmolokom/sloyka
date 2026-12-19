"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Paperclip, Star, Tape } from "@/components/Decor";
import { hasApi, login, logout, myOrders, register, session } from "@/lib/api";
import { date, price } from "@/lib/format";
import type { Order } from "@/lib/types";

const statuses: Record<string, string> = {
  new: "принят",
  printing: "печатается",
  shipped: "в пути",
  done: "получен",
  cancelled: "отменён",
};

export default function AccountPage() {
  const s = session.use();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (hasApi && !s) {
      setOrders(null);
      return;
    }
    myOrders()
      .then(setOrders)
      .catch((e: Error) => setError(e.message));
  }, [s]);

  return (
    <div className="mx-auto max-w-4xl px-5 pt-10">
      <p className="kicker">{s ? `привет, ${s.user.name}!` : "личный уголок"}</p>
      <h1 className="font-serif text-5xl font-semibold sm:text-6xl">Мои заказы</h1>

      {hasApi && !s ? (
        <AuthForm />
      ) : (
        <>
          {!hasApi && (
            <div className="relative mt-8 max-w-xl -rotate-1 bg-butter px-6 py-5 shadow-[0_14px_24px_-18px_rgb(58_48_42/0.6)]">
              <Paperclip className="absolute -top-4 right-8 h-12 w-6" />
              <p className="hand text-xl leading-snug">
                Сайт открыт как витрина на GitHub Pages, без сервера. Поэтому входа здесь нет, а заказы хранятся в этом
                браузере. Если запустить API на Go, появятся аккаунты и общая база заказов.
              </p>
            </div>
          )}
          {s && (
            <button type="button" className="btn-line mt-6" onClick={logout}>
              выйти из {s.user.email}
            </button>
          )}
          {error && <p className="mt-6 font-bold text-red">{error}</p>}
          {orders && orders.length === 0 && (
            <div className="sheet mt-8 grid place-items-center p-12 text-center">
              <Star className="h-20 w-20" />
              <p className="mt-3 font-serif text-2xl font-semibold">Заказов пока нет</p>
              <Link href="/catalog/" className="btn mt-5">
                выбрать что-нибудь
              </Link>
            </div>
          )}
          <ul className="mt-10 space-y-8">
            {orders?.map((o, n) => (
              <li key={o.number} className="sheet relative px-6 pt-7 pb-6">
                <Tape kind={n % 2 ? "dots" : "kraft"} className="-top-3 left-10" style={{ ["--rot" as string]: n % 2 ? "3deg" : "-3deg" }} />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="kicker">{date(o.createdAt)}</p>
                    <h2 className="font-serif text-3xl font-semibold">Заказ {o.number}</h2>
                  </div>
                  <span className="stamp rotate-[-4deg] px-3 py-1 text-[0.75rem]">{statuses[o.status] ?? o.status}</span>
                </div>
                <ul className="mono mt-5 space-y-1.5 text-[0.85rem]">
                  {o.items.map((it, i) => (
                    <li key={i} className="flex items-baseline gap-2">
                      <span>
                        {it.slug ? (
                          <Link href={`/product/${it.slug}/`} className="hover:underline">
                            {it.title}
                          </Link>
                        ) : (
                          it.title
                        )}{" "}
                        <span className="text-ink-faint">× {it.qty}</span>
                      </span>
                      <span className="flex-1 border-b border-dotted border-ink/30" />
                      <span className="tabular-nums">{price(it.unitPrice * it.qty)}</span>
                    </li>
                  ))}
                </ul>
                <p className="cut mono mt-5 pt-4 text-right text-2xl tabular-nums">{price(o.total)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function AuthForm() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await login(email, password);
      else await register(email, name, password);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="sheet relative mt-10 max-w-md space-y-3 px-6 pt-7 pb-6">
      <Tape kind="stripes" className="-top-3 left-1/2 -translate-x-1/2" />
      <div className="flex gap-2">
        <button type="button" className="pick" data-on={mode === "login"} onClick={() => setMode("login")}>
          вход
        </button>
        <button type="button" className="pick" data-on={mode === "register"} onClick={() => setMode("register")}>
          регистрация
        </button>
      </div>
      <input className="field" type="email" required placeholder="Почта" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      {mode === "register" && (
        <input className="field" required maxLength={60} placeholder="Как к вам обращаться" autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} />
      )}
      <input
        className="field"
        type="password"
        required
        minLength={8}
        maxLength={72}
        placeholder="Пароль, от 8 символов"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="bg-rose-soft p-3 font-bold">{error}</p>}
      <button type="submit" className="btn w-full" disabled={busy}>
        {mode === "login" ? "войти" : "завести аккаунт"}
      </button>
    </form>
  );
}
