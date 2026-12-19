"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cart, cartCount } from "@/lib/cart";
import { LogoMark, Squiggle } from "./Decor";

const nav = [
  { href: "/catalog/", label: "каталог" },
  { href: "/builder/", label: "собрать фигурку" },
  { href: "/journal/", label: "журнал" },
  { href: "/about/", label: "о мастерской" },
];

export function Header() {
  const path = usePathname();
  const count = cartCount(cart.use());
  const active = (href: string) => path === href || path === href.replace(/\/$/, "") || path.startsWith(href);

  return (
    <header className="relative z-40 bg-paper/90 backdrop-blur-[2px]">
      <div className="border-b border-ink/10 bg-kraft/35">
        <p className="mono mx-auto max-w-6xl truncate px-5 py-1.5 text-center text-[0.72rem] text-ink-soft">
          заказы до 22 декабря успеваем напечатать к празднику · доставка бесплатно от 3000 ₽
        </p>
      </div>

      <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-4">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Слойка, на главную">
          <LogoMark className="h-11 w-11 transition-transform duration-300 group-hover:rotate-[-12deg]" />
          <span className="leading-none">
            <span className="font-serif block text-[1.9rem] font-semibold italic">Слойка</span>
            <span className="kicker block !text-[0.6rem]">мастерская 3D-печати</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-6 md:flex" aria-label="Разделы">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="mono relative py-1 text-[0.92rem] hover:text-red">
              {n.label}
              {active(n.href) && <Squiggle className="absolute -bottom-1.5 left-0 h-2 w-full text-red" />}
            </Link>
          ))}
        </nav>

        <div className="mono ml-auto flex items-center gap-5 text-[0.92rem]">
          <Link href="/account/" className="hidden hover:text-red sm:inline">
            мои заказы
          </Link>
          <Link href="/cart/" className="relative flex items-center gap-2 hover:text-red" aria-label={`Корзина, ${count} шт.`}>
            корзина
            <span className="grid h-7 min-w-7 place-items-center rounded-full border-[1.5px] border-current px-1 text-[0.8rem] tabular-nums">
              {count}
            </span>
          </Link>
        </div>
      </div>

      <nav className="mono flex gap-5 overflow-x-auto px-5 pb-3 text-[0.88rem] md:hidden" aria-label="Разделы">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className={`shrink-0 ${active(n.href) ? "text-red underline underline-offset-4" : ""}`}>
            {n.label}
          </Link>
        ))}
        <Link href="/account/" className="shrink-0">
          мои заказы
        </Link>
      </nav>
      <div className="mx-auto h-[5px] max-w-6xl border-y border-ink/20" />
    </header>
  );
}
