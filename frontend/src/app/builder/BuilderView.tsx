"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Squiggle, Tape } from "@/components/Decor";
import { BuilderScene } from "@/components/Lazy3D";
import { addBuild } from "@/lib/cart";
import { builderOptions as o, quote } from "@/lib/catalog";
import { plural, price } from "@/lib/format";
import type { BuildConfig } from "@/lib/types";

function initial(params: URLSearchParams): BuildConfig {
  const pick = <T extends { id: string }>(list: T[], v: string | null) => (list.some((x) => x.id === v) ? v! : list[0].id);
  return {
    character: pick(o.characters, params.get("character")),
    material: pick(o.materials, params.get("material")),
    color: pick(o.colors, params.get("color")),
    size: params.get("size") && o.sizes.some((s) => s.id === params.get("size")) ? params.get("size")! : "m",
    accessories: (params.get("acc") ?? "box")
      .split(",")
      .filter((a) => o.accessories.some((x) => x.id === a))
      .slice(0, o.maxAccessories),
    name: "",
  };
}

export function BuilderView() {
  const params = useSearchParams();
  const [cfg, setCfg] = useState<BuildConfig>(() => initial(params));
  const [night, setNight] = useState(false);
  const [added, setAdded] = useState(false);
  const q = useMemo(() => quote(o, cfg), [cfg]);

  const set = <K extends keyof BuildConfig>(k: K, v: BuildConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));

  function toggleAccessory(id: string) {
    setCfg((c) => {
      if (c.accessories.includes(id)) return { ...c, accessories: c.accessories.filter((a) => a !== id) };
      if (c.accessories.length >= o.maxAccessories) return c;
      return { ...c, accessories: [...c.accessories, id] };
    });
  }

  function add() {
    if (!q) return;
    addBuild({ ...cfg, name: cfg.name.trim() }, q.title, q.total);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  const glow = cfg.material === "glow";

  return (
    <div className="mx-auto max-w-6xl px-5 pt-12">
      <p className="kicker">конструктор</p>
      <h1 className="font-serif mt-1.5 text-5xl font-semibold sm:text-6xl">Собери свою фигурку</h1>
      <Squiggle className="mt-2 h-3 w-32 text-red/70" />
      <p className="mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-ink/85">
        Выберите зверька, цвет и пластик. Фигурку можно крутить мышкой, а цена пересчитывается сразу. Напечатаем именно такую.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-6 lg:h-fit">
          <div className="polaroid rotate-[-0.8deg] !pb-3">
            <Tape kind="stripes" className="-top-3 left-1/2 -translate-x-1/2" />
            <div className={`polaroid-photo aspect-square transition-colors duration-700 ${night ? "!bg-[#2b2a33]" : ""}`} style={{ ["--tint" as string]: "#efe6da" }}>
              <BuilderScene config={cfg} options={o} night={night} />
              {night && <p className="hand pointer-events-none absolute bottom-5 left-0 right-0 text-center text-xl text-white/80">вот так он светится ночью</p>}
            </div>
            <div className="flex items-center justify-between px-1 pt-3">
              <p className="hand text-lg text-ink-soft">{cfg.name.trim() ? `это ${cfg.name.trim()}` : "тяните, чтобы покрутить"}</p>
              {glow && (
                <button type="button" className="pick !py-1" data-on={night} onClick={() => setNight((n) => !n)}>
                  {night ? "включить свет" : "выключить свет"}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-9">
          <Group n={1} title="Кто это будет">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {o.characters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => set("character", c.id)}
                  aria-pressed={cfg.character === c.id}
                  className="pick !flex-col !items-start !gap-0.5 !px-3 !py-2 text-left"
                  data-on={cfg.character === c.id}
                >
                  <span className="font-serif text-[1.2rem] font-semibold leading-tight">{c.title}</span>
                  <span className="text-[0.72rem] leading-snug text-ink-soft">{c.blurb}</span>
                </button>
              ))}
            </div>
          </Group>

          <Group n={2} title="Цвет" hint={o.colors.find((c) => c.id === cfg.color)?.title.toLowerCase()}>
            <div className="flex flex-wrap gap-3">
              {o.colors.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.title}
                  aria-label={c.title}
                  aria-pressed={cfg.color === c.id}
                  onClick={() => set("color", c.id)}
                  className={`h-10 w-10 rounded-full transition-transform hover:scale-110 ${cfg.color === c.id ? "outline outline-[1.5px] outline-offset-[3px] outline-ink" : ""}`}
                  style={{ background: c.hex, boxShadow: "inset 0 0 0 1px rgb(58 48 42 / .15)" }}
                />
              ))}
            </div>
          </Group>

          <Group n={3} title="Пластик">
            <div className="grid gap-2 sm:grid-cols-2">
              {o.materials.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    set("material", m.id);
                    if (m.id !== "glow") setNight(false);
                  }}
                  aria-pressed={cfg.material === m.id}
                  className="pick !flex-col !items-stretch !gap-0.5 !px-3 !py-2 text-left"
                  data-on={cfg.material === m.id}
                >
                  <span className="flex justify-between gap-2">
                    <span className="font-serif text-[1.15rem] font-semibold">{m.title}</span>
                    <span className="text-ink-soft">{m.extra ? `+${price(m.extra)}` : "в цене"}</span>
                  </span>
                  <span className="text-[0.72rem] leading-snug text-ink-soft">{m.blurb}</span>
                </button>
              ))}
            </div>
          </Group>

          <Group n={4} title="Рост">
            <div className="flex flex-wrap gap-2">
              {o.sizes.map((s) => (
                <button key={s.id} type="button" className="pick" data-on={cfg.size === s.id} onClick={() => set("size", s.id)}>
                  {s.title.toLowerCase()} <span className="text-ink-soft">{s.height / 10} см</span>
                </button>
              ))}
            </div>
          </Group>

          <Group n={5} title="К подарку" hint={`до ${o.maxAccessories} штук`}>
            <div className="grid gap-2 sm:grid-cols-2">
              {o.accessories.map((a) => {
                const on = cfg.accessories.includes(a.id);
                const full = !on && cfg.accessories.length >= o.maxAccessories;
                return (
                  <button
                    key={a.id}
                    type="button"
                    disabled={full}
                    onClick={() => toggleAccessory(a.id)}
                    aria-pressed={on}
                    className="flex items-start gap-2.5 py-1 text-left disabled:opacity-40"
                  >
                    <Check done={on} className="mt-0.5 h-6 w-6 shrink-0" />
                    <span>
                      <span className="flex gap-2">
                        <span>{a.title}</span>
                        <span className="mono text-[0.8rem] text-ink-soft">+{price(a.price)}</span>
                      </span>
                      <span className="hand block text-[1rem] leading-snug text-ink-soft">{a.blurb}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Group>

          <Group n={6} title="Как зовут" hint="если хочется">
            <input className="field hand !text-xl" maxLength={24} placeholder="например, Пончик" value={cfg.name} onChange={(e) => set("name", e.target.value)} />
            <p className="mono mt-2 text-[0.72rem] text-ink-faint">имя напишем на донышке и на коробочке</p>
          </Group>

          {q && (
            <div className="sheet relative px-6 pt-7 pb-6">
              <Tape kind="kraft" className="-top-3 right-8" style={{ ["--rot" as string]: "4deg" }} />
              <p className="kicker">чек</p>
              <p className="font-serif mt-1 text-2xl font-semibold">{q.title}</p>
              <ul className="mono mt-4 space-y-1.5 text-[0.82rem]">
                {q.lines.map((l) => (
                  <li key={l.title} className="flex items-baseline gap-2">
                    <span>{l.title}</span>
                    <span className="flex-1 border-b border-dotted border-ink/30" />
                    <span className="tabular-nums">{price(l.amount)}</span>
                  </li>
                ))}
              </ul>
              <div className="cut mt-5 flex flex-wrap items-end justify-between gap-4 pt-4">
                <div>
                  <div className="mono text-3xl">{price(q.total)}</div>
                  <div className="hand text-lg text-ink-soft">
                    печать около {q.hours} {plural(q.hours, "часа", "часов", "часов")}
                  </div>
                </div>
                <button type="button" className="btn" onClick={add}>
                  {added ? "лежит в корзине" : "хочу такую"}
                </button>
              </div>
              {added && (
                <Link href="/cart/" className="mono mt-3 inline-block text-[0.85rem] underline underline-offset-4">
                  перейти в корзину
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Group({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 flex items-baseline gap-3">
        <span className="mono text-[0.8rem] text-red">0{n}</span>
        <span className="font-serif text-[1.6rem] font-semibold">{title}</span>
        {hint && <span className="hand text-lg text-ink-soft">{hint}</span>}
      </h2>
      {children}
    </section>
  );
}
