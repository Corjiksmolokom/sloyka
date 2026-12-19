import type { Metadata } from "next";
import Link from "next/link";
import { Squiggle, Tape } from "@/components/Decor";
import { posts } from "@/data/journal";
import { date } from "@/lib/format";

export const metadata: Metadata = { title: "Журнал" };

export default function JournalPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 pt-12">
      <p className="kicker">журнал мастерской</p>
      <h1 className="font-serif mt-1.5 text-5xl font-semibold sm:text-6xl">Почитать под пледом</h1>
      <Squiggle className="mt-2 h-3 w-32 text-red/70" />
      <p className="mt-5 max-w-xl text-[1.05rem] leading-relaxed text-ink/85">
        Пишем о том, как печатаем, из чего и почему котики получаются именно такими.
      </p>

      <ul className="mt-12 space-y-10">
        {posts.map((p, i) => (
          <li key={p.slug}>
            <Link
              href={`/journal/${p.slug}/`}
              className="sheet-lined sheet group relative grid gap-2 px-7 pt-9 pb-7 transition-transform hover:-translate-y-1 sm:grid-cols-[130px_1fr] sm:gap-8 sm:pl-10"
              style={{ transform: `rotate(${[-0.5, 0.4, -0.3][i % 3]}deg)` }}
            >
              <Tape kind={(["dots", "", "stripes"] as const)[i % 3]} className="-top-3 left-8" />
              <div>
                <p className="mono text-[0.8rem] text-red">{date(p.date)}</p>
                <p className="hand mt-1 text-lg text-ink-soft">{p.minutes} мин</p>
              </div>
              <div>
                <h2 className="font-serif text-3xl leading-tight font-semibold group-hover:text-red">{p.title}</h2>
                <p className="mt-2 leading-[28px] text-ink/85">{p.lead}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
