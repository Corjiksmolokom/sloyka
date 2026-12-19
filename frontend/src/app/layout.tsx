import type { Metadata, Viewport } from "next";
// Шрифты лежат в пакетах @fontsource, поэтому сборке не нужен доступ к Google Fonts
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-600-italic.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "@fontsource/cormorant-garamond/latin-700-italic.css";
import "@fontsource/cormorant-garamond/cyrillic-500.css";
import "@fontsource/cormorant-garamond/cyrillic-500-italic.css";
import "@fontsource/cormorant-garamond/cyrillic-600.css";
import "@fontsource/cormorant-garamond/cyrillic-600-italic.css";
import "@fontsource/cormorant-garamond/cyrillic-700.css";
import "@fontsource/cormorant-garamond/cyrillic-700-italic.css";
import "@fontsource/lora/latin-400.css";
import "@fontsource/lora/latin-400-italic.css";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/latin-500-italic.css";
import "@fontsource/lora/latin-600.css";
import "@fontsource/lora/latin-600-italic.css";
import "@fontsource/lora/cyrillic-400.css";
import "@fontsource/lora/cyrillic-400-italic.css";
import "@fontsource/lora/cyrillic-500.css";
import "@fontsource/lora/cyrillic-500-italic.css";
import "@fontsource/lora/cyrillic-600.css";
import "@fontsource/lora/cyrillic-600-italic.css";
import "@fontsource/bad-script/latin-400.css";
import "@fontsource/bad-script/cyrillic-400.css";
import "@fontsource/pt-mono/latin-400.css";
import "@fontsource/pt-mono/cyrillic-400.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Слойка: уютные фигурки с 3D-принтера",
    template: "%s · Слойка",
  },
  description:
    "Маленькая мастерская 3D-печати: котики, мишки, грибные домики, пластик спокойных цветов и принтеры. Можно собрать свою фигурку в конструкторе.",
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/favicon.svg` },
};

export const viewport: Viewport = {
  themeColor: "#f5efe3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className="min-h-screen antialiased">
        <Header />
        <main className="overflow-x-clip">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
