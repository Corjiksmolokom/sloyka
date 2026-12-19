import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Squiggle, Tape } from "@/components/Decor";
import { postBySlug, posts } from "@/data/journal";
import { date } from "@/lib/format";

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = postBySlug((await params).slug);
  return p ? { title: p.title, description: p.lead } : {};
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = postBySlug((await params).slug);
  if (!post) notFound();
  const others = posts.filter((p) => p.slug !== post.slug);

  return (
    <article className="mx-auto max-w-3xl px-5 pt-10">
      <Link href="/journal/" className="mono text-[0.82rem] text-ink-soft hover:text-red">
        ← все записи
      </Link>
      <p className="mono mt-8 text-[0.82rem] text-red">
        {date(post.date)} · {post.minutes} мин чтения
      </p>
      <h1 className="font-serif mt-3 text-5xl leading-[1.04] font-semibold sm:text-6xl">{post.title}</h1>
      <p className="mt-5 text-xl leading-relaxed text-ink-soft italic">{post.lead}</p>
      <Squiggle className="mt-6 h-3 w-32 text-red/70" />

      <div className="sheet-lined sheet relative prose-note mt-10 px-7 pt-9 pb-4 text-[1.06rem] sm:px-12">
        <Tape className="-top-3 left-10" />
        {post.body.map((b, i) => (
          <section key={i}>
            {b.h && <h2>{b.h}</h2>}
            <p>{b.p}</p>
          </section>
        ))}
      </div>

      <aside className="mt-16 grid gap-4 sm:grid-cols-2">
        {others.map((p) => (
          <Link key={p.slug} href={`/journal/${p.slug}/`} className="sheet p-5 transition-transform hover:-translate-y-1">
            <span className="hand block text-lg text-red">ещё почитать</span>
            <span className="font-serif text-2xl leading-tight font-semibold">{p.title}</span>
          </Link>
        ))}
      </aside>
    </article>
  );
}
