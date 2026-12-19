import type { Metadata } from "next";

export const metadata: Metadata = { title: "Корзина" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
