const rub = new Intl.NumberFormat("ru-RU");

export function price(n: number) {
  return `${rub.format(n)} ₽`;
}

// 1 штука, 2 штуки, 5 штук
export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export function date(iso: string) {
  const d = new Date(iso.includes("T") ? iso : iso.replace(" ", "T") + "Z");
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).replace(" г.", "");
}

// Картинки и прочие файлы из public. На Pages сайт лежит в подпапке, поэтому путь нужно дополнить
export function asset(path: string) {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
