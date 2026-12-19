import Link from "next/link";
import { categories } from "@/lib/catalog";
import { LogoMark, Sprig } from "./Decor";

export function Footer() {
  return (
    <footer className="relative mt-28 overflow-hidden bg-kraft/70">
      <div className="h-3 bg-[repeating-linear-gradient(90deg,var(--color-paper)_0_10px,transparent_10px_20px)] opacity-70" />
      <Sprig className="pointer-events-none absolute -right-2 top-6 h-56 w-28 rotate-[18deg] text-ink/25" />

      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="h-11 w-11" />
            <span className="font-serif text-3xl font-semibold italic">Слойка</span>
          </Link>
          <p className="mt-4 max-w-sm leading-relaxed text-ink/85">
            Маленькая мастерская 3D-печати. Печатаем котиков, домики и ёлочки по моделям художников, которые
            поделились ими под свободной лицензией, а ещё продаём пластик и принтеры.
          </p>
          <p className="hand mt-5 text-2xl text-ink/80">пишите, если хочется чего-то особенного</p>
        </div>

        <div>
          <h3 className="kicker">магазин</h3>
          <ul className="mt-4 space-y-2">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/catalog/?category=${c.slug}`} className="hover:text-red">
                  {c.title}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/builder/" className="hover:text-red">
                Собрать свою фигурку
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="kicker">мастерская</h3>
          <ul className="mt-4 space-y-2">
            <li>
              <Link href="/about/" className="hover:text-red">
                Как мы работаем
              </Link>
            </li>
            <li>
              <Link href="/about/#delivery" className="hover:text-red">
                Доставка и оплата
              </Link>
            </li>
            <li>
              <Link href="/about/#authors" className="hover:text-red">
                Авторы моделей
              </Link>
            </li>
            <li>
              <Link href="/journal/" className="hover:text-red">
                Журнал
              </Link>
            </li>
            <li>
              <Link href="/account/" className="hover:text-red">
                Мои заказы
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="cut mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6">
        <p className="mono text-[0.78rem] text-ink-soft">
          учебный проект: заказы здесь не превращаются в посылки, а котики остаются на виртуальной полке
        </p>
        <span className="stamp rotate-[-4deg] px-3 py-1 text-[0.7rem]">напечатано слой за слоем</span>
      </div>
    </footer>
  );
}
