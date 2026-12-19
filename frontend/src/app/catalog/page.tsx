import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView } from "./CatalogView";

export const metadata: Metadata = { title: "Каталог" };

export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-20 hand text-2xl">раскладываем по полкам…</div>}>
      <CatalogView />
    </Suspense>
  );
}
