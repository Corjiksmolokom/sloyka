// Next 16 при output: "export" пишет файлы предзагрузки сегментов во вложенные папки
// (about/__next.about/__PAGE__.txt), а клиент запрашивает их одним именем через точку
// (about/__next.about.__PAGE__.txt). Копируем файлы под теми именами, которые просит клиент,
// иначе статический хостинг отвечает 404 на каждую предзагрузку.
import { copyFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const out = new URL("../out/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
let copied = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (!statSync(full).isDirectory()) continue;
    if (name.startsWith("__next.")) flatten(dir, full);
    else if (name !== "_next") walk(full);
  }
}

function flatten(parent, segDir) {
  const files = [];
  (function collect(d) {
    for (const n of readdirSync(d)) {
      const f = join(d, n);
      statSync(f).isDirectory() ? collect(f) : files.push(f);
    }
  })(segDir);
  for (const f of files) {
    const flat = relative(parent, f).split(sep).join(".");
    copyFileSync(f, join(parent, flat));
    copied++;
  }
}

walk(out);
console.log(`предзагрузка: разложено файлов ${copied}`);
