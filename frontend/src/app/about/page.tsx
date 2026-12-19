import type { Metadata } from "next";
import Link from "next/link";
import { Heart, Sprig, Squiggle, Star, Tape } from "@/components/Decor";
import { modelSources } from "@/data/models";

export const metadata: Metadata = { title: "О мастерской" };

const notes = [
  { title: "Отправляем", tint: "#d9e0cd", text: "Готовые фигурки уезжают за 1–2 дня, собранные в конструкторе за 3–5: их ещё нужно напечатать и отшлифовать. Доставка по России от 290 ₽, от 3 000 ₽ бесплатно." },
  { title: "Упаковываем", tint: "#f0e2bd", text: "Каждая фигурка едет в крафтовой коробочке с бумажной стружкой. Пластик и принтеры кладём в плотный картон, чтобы ничего не помялось." },
  { title: "Если что-то не так", tint: "#d8e1ea", text: "Отломилось ушко или пришёл не тот цвет? Напечатаем заново и пришлём бесплатно, только покажите фото." },
  { title: "Оплата", tint: "#f1dcd4", text: "Это учебный проект, поэтому настоящей оплаты здесь нет. Заказ можно оформить, и он сохранится, но посылка не приедет." },
];

export default function AboutPage() {
  const authors = Object.values(modelSources);
  return (
    <div className="mx-auto max-w-4xl px-5 pt-12">
      <p className="kicker">о мастерской</p>
      <h1 className="font-serif mt-1.5 text-5xl font-semibold sm:text-6xl">Печатаем уют слой за слоем</h1>
      <Squiggle className="mt-2 h-3 w-32 text-red/70" />

      <div className="sheet-lined sheet relative mt-10 px-8 pt-9 pb-6 sm:px-12">
        <Tape className="-top-3 left-10" />
        <Sprig className="absolute -right-6 -bottom-10 hidden h-44 w-24 rotate-[14deg] text-sage sm:block" />
        <div className="prose-note text-[1.06rem]">
          <p>
            Слойка началась с одного принтера на подоконнике и котика, который вышел кривоватым, но очень милым. Его
            забрала подруга, потом её мама, а потом стало понятно, что печатать маленькие уютные вещи интереснее всего
            на свете.
          </p>
          <p>
            Модели для фигурок рисуют художники со всего мира и выкладывают их под свободными лицензиями. Мы выбираем
            самых милых, подбираем пластик, печатаем тонким слоем, шлифуем и упаковываем. Под каждым товаром подписано,
            чья это работа.
          </p>
          <p className="hand !text-[1.35rem] text-ink-soft">а ещё продаём пластик и принтеры, на которых работаем сами</p>
        </div>
      </div>

      <section id="delivery" className="mt-20 scroll-mt-10">
        <p className="kicker">как всё устроено</p>
        <h2 className="font-serif mt-1 text-4xl font-semibold">Доставка и оплата</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {notes.map((n, i) => (
            <div key={n.title} className="relative p-6 shadow-[0_12px_20px_-16px_rgb(58_48_42/0.6)]" style={{ background: n.tint, transform: `rotate(${[-1, 0.8, 0.6, -0.7][i]}deg)` }}>
              {i % 2 ? <Star className="h-7 w-7 text-ink/60" /> : <Heart className="h-7 w-7 text-red/80" />}
              <h3 className="font-serif mt-2 text-2xl font-semibold">{n.title}</h3>
              <p className="mt-1 leading-relaxed">{n.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="authors" className="mt-20 scroll-mt-10">
        <p className="kicker">спасибо им</p>
        <h2 className="font-serif mt-1 text-4xl font-semibold">Авторы моделей</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink/85">
          Мы печатаем только модели, которые авторы разрешили использовать. Фотографии на сайте мы сделали сами, отрендерив
          их файлы. Если вам понравилась фигурка, загляните к автору: там можно скачать модель и напечатать её у себя.
        </p>
        <ul className="sheet mt-8 divide-y divide-dashed divide-ink/20 px-6 py-2">
          {authors.map((a) => (
            <li key={a.url} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
              <a href={a.url} target="_blank" rel="noreferrer" className="font-serif text-xl font-semibold hover:text-red">
                {a.title}
              </a>
              <span className="mono text-[0.82rem] text-ink-soft">
                {a.author} ·{" "}
                <a href={a.licenseUrl} target="_blank" rel="noreferrer" className="underline decoration-dotted underline-offset-2 hover:text-red">
                  {a.license}
                </a>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16 text-center">
        <Link href="/catalog/" className="btn">
          посмотреть, что на полках
        </Link>
      </div>
    </div>
  );
}
