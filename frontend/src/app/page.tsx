import Link from "next/link";
import { Arrow, Check, Heart, Paperclip, Sprig, Squiggle, Star, Tape } from "@/components/Decor";
import { ProductCard } from "@/components/ProductCard";
import { posts } from "@/data/journal";
import { categories, categoryTint, productBySlug, products } from "@/lib/catalog";
import { asset, date, plural } from "@/lib/format";
import type { Product } from "@/lib/types";

const covers: Record<string, string> = {
  figurki: "kotik-zefir",
  modelki: "gribnoy-domik",
  plastik: "pla-lavandovyy-raf",
  printery: "printer-kroha",
};

const night = [
  { time: "21:00", title: "Выбираем модель", text: "Берём модель художника и пластик под неё. Печатаем только то, что авторы разрешили печатать." },
  { time: "21:30", title: "Режем на слои", text: "Слайсер делит котика примерно на шестьсот слоёв, каждый тоньше листа бумаги." },
  { time: "22:00", title: "Запускаем принтер", text: "Он тихо шуршит до утра, а мы заваряем какао и смотрим, как растёт подушка." },
  { time: "06:30", title: "Снимаем со стола", text: "Аккуратно отделяем поддержки и проверяем, не убежал ли где-нибудь слой." },
  { time: "10:00", title: "Шлифуем и заворачиваем", text: "Проходимся мелкой шкуркой, кладём в крафтовую коробочку с сухой веточкой." },
];

function pick(slugs: string[]) {
  return slugs.map((s) => productBySlug(s)).filter((p): p is Product => p !== undefined);
}

export default function Home() {
  const shelf = pick(["kotik-zefir", "lisyonok-ryzhik", "mishka-knizhnik", "lyagushonok-myata"]);
  const more = pick(["gribnoy-domik", "snegovichok", "pla-klubnichnoe-moloko", "printer-kroha"]);
  const collage = pick(["kotik-zefir", "gribnoy-domik", "lisyonok-ryzhik"]);

  return (
    <>
      {/* разворот ежедневника */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-10 md:grid-cols-[1.05fr_1fr] md:pt-16">
        <div className="relative">
          <div className="flex items-center gap-4">
            <span className="stamp rotate-[-3deg] px-2.5 py-1 text-[0.72rem]">зимний выпуск</span>
            <span className="kicker">мастерская 3D-печати</span>
          </div>
          <h1 className="font-serif mt-6 text-[2.9rem] leading-[1.02] font-semibold sm:text-6xl lg:text-[4.4rem]">
            Маленькие фигурки, <i className="text-red">напечатанные</i> слой за слоем
          </h1>
          <p className="mt-6 max-w-md text-[1.08rem] leading-relaxed text-ink/85">
            Котики на подушках, спящие лисята и грибные домики. Модели рисуют художники, а мы печатаем их по ночам,
            шлифуем руками и заворачиваем в крафт. Ещё у нас есть <span className="hl">пластик спокойных цветов</span> и
            принтеры, чтобы печатать такое дома.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/catalog/?category=figurki" className="btn">
              смотреть фигурки
            </Link>
            <Link href="/builder/" className="btn-line">
              собрать свою
            </Link>
          </div>
          <div className="mt-10 hidden items-end gap-2 text-ink-soft md:flex">
            <p className="hand max-w-[15rem] text-[1.35rem] leading-snug">
              все фигурки можно покрутить в 3D прямо на странице
            </p>
            <Arrow className="mb-3 h-10 w-20 -scale-y-100 rotate-[-8deg]" />
          </div>
        </div>

        <div className="relative mx-auto aspect-[5/5.2] w-full max-w-[520px]">
          {collage.map((p, i) => {
            const pos = [
              "left-[4%] top-[6%] w-[54%] rotate-[-5deg]",
              "right-[2%] top-[0%] w-[46%] rotate-[4deg]",
              "left-[30%] bottom-[0%] w-[48%] rotate-[-1.5deg]",
            ][i];
            return (
              <Link key={p.slug} href={`/product/${p.slug}/`} className={`polaroid absolute block transition-transform hover:z-10 hover:scale-[1.03] ${pos}`}>
                <Tape kind={(["", "dots", "stripes"] as const)[i]} className="-top-3 left-1/2 -translate-x-1/2" />
                <div className="polaroid-photo aspect-square" style={{ ["--tint" as string]: categoryTint[p.category] }}>
                  <img src={asset(p.image)} alt={p.title} className="h-full w-full object-contain p-3" />
                </div>
                <p className="hand py-2 text-center text-lg text-ink-soft">{p.title.toLowerCase()}</p>
              </Link>
            );
          })}

          <div className="ticket absolute -left-3 bottom-[18%] z-10 rotate-[-8deg] px-6 py-2.5 text-center">
            <p className="kicker !text-ink/70 !text-[0.6rem]">слой</p>
            <p className="mono text-lg leading-none">0,12 мм</p>
          </div>

          <div className="absolute -right-2 bottom-[8%] z-10 w-40 rotate-[5deg] bg-butter p-3 shadow-[0_10px_16px_-12px_rgb(58_48_42/0.6)]">
            <Paperclip className="absolute -top-6 right-5 h-12 w-5" />
            <p className="hand text-[1.05rem] leading-snug">не забыть: купить мятный пластик и зефирки</p>
          </div>

          <Star className="absolute -top-4 left-[50%] h-8 w-8 text-mustard" />
        </div>
      </section>

      {/* полки-разделители */}
      <section className="mx-auto mt-16 max-w-6xl px-5">
        <Heading kicker="что у нас есть" title="Четыре полки мастерской" />
        <div className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c, i) => {
            const cover = productBySlug(covers[c.slug]);
            return (
              <Link key={c.slug} href={`/catalog/?category=${c.slug}`} className="group relative block pt-6">
                <span
                  className="mono absolute top-0 h-7 w-24 rounded-t-md px-3 pt-1 text-[0.75rem]"
                  style={{ left: `${12 + i * 14}%`, background: categoryTint[c.slug] }}
                >
                  0{i + 1}
                </span>
                <div className="sheet relative flex h-full flex-col p-5 transition-transform duration-300 group-hover:-translate-y-1" style={{ borderTop: `6px solid ${categoryTint[c.slug]}` }}>
                  <h3 className="font-serif text-[1.9rem] font-semibold leading-none">{c.title}</h3>
                  <p className="mt-2 text-[0.95rem] leading-snug text-ink-soft">{c.tagline}</p>
                  {cover && <img src={asset(cover.image)} alt="" className="mx-auto mt-4 aspect-square w-[78%] object-contain transition-transform duration-500 group-hover:rotate-[-3deg]" />}
                  <p className="mono mt-auto pt-3 text-[0.8rem] text-ink-soft">
                    {c.count} {plural(c.count, "позиция", "позиции", "позиций")} →
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* полка с фигурками */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading kicker="сейчас на полке" title="Фигурки, которые ждут хозяев" />
          <Link href="/catalog/?category=figurki" className="mono text-[0.9rem] underline decoration-dotted underline-offset-4 hover:text-red">
            все фигурки →
          </Link>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {shelf.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i} />
          ))}
        </div>
      </section>

      {/* ночь в мастерской */}
      <section className="mx-auto mt-28 grid max-w-6xl gap-10 px-5 md:grid-cols-[0.8fr_1.2fr]">
        <div>
          <Heading kicker="как это происходит" title="Одна ночь в мастерской" />
          <p className="mt-6 max-w-sm leading-relaxed text-ink/85">
            Большинство фигурок печатается ночью: так принтер никому не мешает, а утром на столе уже кто-то сидит и
            ждёт, когда его снимут.
          </p>
          <Sprig className="mt-8 hidden h-40 w-20 rotate-[-12deg] text-sage md:block" />
        </div>
        <ol className="sheet-lined sheet relative py-7 pr-6 pl-20">
          <span className="absolute inset-y-0 left-16 w-px bg-red/40" aria-hidden />
          <Tape kind="kraft" className="-top-3 right-10" style={{ ["--rot" as string]: "6deg" }} />
          {night.map((n) => (
            <li key={n.time} className="relative pb-5 last:pb-0">
              <span className="mono absolute -left-16 top-0.5 text-[0.85rem] text-red">{n.time}</span>
              <h3 className="font-serif text-[1.45rem] font-semibold leading-tight">{n.title}</h3>
              <p className="mt-0.5 leading-[28px] text-ink/85">{n.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* конструктор */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <div className="sheet relative grid items-center gap-10 px-6 py-12 md:grid-cols-[1fr_1.1fr] md:px-12">
          <Tape kind="check" className="-top-3 left-12" style={{ ["--rot" as string]: "-3deg", ["--w" as string]: "120px" }} />
          <div>
            <p className="kicker">конструктор</p>
            <h2 className="font-serif mt-2 text-4xl leading-tight font-semibold sm:text-5xl">
              Собери фигурку, какой <i>ещё нет</i> ни у кого
            </h2>
            <ul className="mt-7 space-y-3">
              {["выбрать зверька", "подобрать цвет и пластик", "решить, какого он будет роста", "придумать имя"].map((t, i) => (
                <li key={t} className="flex items-center gap-3">
                  <Check done={i < 2} className="h-6 w-6 shrink-0" />
                  <span className="hand text-[1.3rem]">{t}</span>
                </li>
              ))}
            </ul>
            <Link href="/builder/" className="btn mt-8">
              открыть конструктор
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {pick(["kotik-dryoma", "zayka-plombir", "pingvin-snezhok", "lisyonok-ryzhik", "mishka-knizhnik", "lyagushonok-myata"]).map((p, i) => (
              <div key={p.slug} className="polaroid !pb-2.5" style={{ transform: `rotate(${[-4, 3, -2, 2, -3, 4][i]}deg)` }}>
                <div className="polaroid-photo aspect-square" style={{ ["--tint" as string]: ["#f1dcd4", "#f0e2bd", "#d8e1ea", "#d9e0cd", "#ece3d8", "#d9e0cd"][i] }}>
                  <img src={asset(p.image)} alt="" className="h-full w-full object-contain p-2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ещё уют */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading kicker="для полки и для принтера" title="Ещё немного уюта" />
          <Link href="/catalog/" className="mono text-[0.9rem] underline decoration-dotted underline-offset-4 hover:text-red">
            весь каталог →
          </Link>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {more.map((p, i) => (
            <ProductCard key={p.slug} product={p} index={i + 2} />
          ))}
        </div>
      </section>

      {/* журнал */}
      <section className="mx-auto mt-28 max-w-6xl px-5">
        <Heading kicker="журнал мастерской" title="Почитать под пледом" />
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {posts.map((p, i) => (
            <Link
              key={p.slug}
              href={`/journal/${p.slug}/`}
              className="sheet-lined sheet group relative flex flex-col px-6 pt-8 pb-6 transition-transform hover:-translate-y-1"
              style={{ transform: `rotate(${[-0.8, 0.6, -0.4][i]}deg)` }}
            >
              <Tape kind={(["dots", "", "stripes"] as const)[i]} className="-top-3 left-6" />
              <p className="mono text-[0.78rem] text-red">{date(p.date)}</p>
              <h3 className="font-serif mt-2 text-[1.6rem] leading-[1.1] font-semibold group-hover:text-red">{p.title}</h3>
              <p className="mt-3 flex-1 leading-[28px] text-ink/85">{p.lead}</p>
              <p className="hand mt-4 text-lg text-ink-soft">читать, {p.minutes} мин</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-28 flex max-w-2xl flex-col items-center px-5 text-center">
        <Heart className="h-10 w-10 text-red" />
        <p className="hand mt-4 text-[1.9rem] leading-snug">
          наливайте какао и выбирайте того, кто будет встречать вас на полке
        </p>
      </section>
    </>
  );
}

function Heading({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div>
      <p className="kicker">{kicker}</p>
      <h2 className="font-serif mt-1.5 text-[2.4rem] leading-[1.05] font-semibold sm:text-5xl">{title}</h2>
      <Squiggle className="mt-2 h-3 w-32 text-red/70" />
    </div>
  );
}
