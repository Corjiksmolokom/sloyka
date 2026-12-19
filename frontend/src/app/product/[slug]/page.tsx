import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { categoryBySlug, productBySlug, products } from "@/lib/catalog";
import { ProductView } from "./ProductView";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = productBySlug((await params).slug);
  return p ? { title: p.title, description: p.description } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = productBySlug((await params).slug);
  if (!p) notFound();
  const cat = categoryBySlug(p.category);
  const related = products.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <nav className="mono flex flex-wrap items-center gap-2 text-[0.8rem] text-ink-soft" aria-label="Хлебные крошки">
        <Link href="/catalog/" className="hover:text-red">
          Каталог
        </Link>
        <span>/</span>
        {cat && (
          <>
            <Link href={`/catalog/?category=${cat.slug}`} className="hover:text-red">
              {cat.title}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-ink">{p.title.toLowerCase()}</span>
      </nav>

      <ProductView product={p} />

      {related.length > 0 && (
        <section className="mt-24">
          <p className="kicker">с той же полки</p>
          <h2 className="font-serif mt-1 text-4xl font-semibold">Может, ещё и это?</h2>
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r, i) => (
              <ProductCard key={r.slug} product={r} index={i + 1} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
