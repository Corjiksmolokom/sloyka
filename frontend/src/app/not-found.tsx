import Link from "next/link";
import { Arrow, Tape } from "@/components/Decor";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 pt-20 text-center">
      <div className="sheet-lined sheet relative rotate-[-1deg] px-8 pt-10 pb-8">
        <Tape kind="check" className="-top-3 left-1/2 -translate-x-1/2" />
        <p className="mono text-red">404</p>
        <h1 className="font-serif mt-2 text-5xl font-semibold">Страничка потерялась</h1>
        <p className="hand mt-4 text-2xl text-ink-soft">наверное, её вырвали из блокнота</p>
        <Arrow className="mx-auto mt-4 h-10 w-20 text-ink-soft" />
        <Link href="/" className="btn mt-4">
          на главную
        </Link>
      </div>
    </div>
  );
}
