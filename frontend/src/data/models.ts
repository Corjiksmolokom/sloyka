// Модели, по которым мы печатаем. Все они опубликованы авторами под лицензиями Creative Commons,
// поэтому у каждого товара на странице подписан автор и лицензия
export type ModelSource = {
  title: string;
  author: string;
  license: string;
  licenseUrl: string;
  url: string;
};

const cc = (code: string) => `https://creativecommons.org/licenses/${code}/4.0/`;
const tv = (id: number) => `https://www.thingiverse.com/thing:${id}`;

export const modelSources: Record<string, ModelSource> = {
  "kotik-zefir": { title: "Cute chubby cat", author: "Akyelle", license: "CC BY-NC-SA 4.0", licenseUrl: cc("by-nc-sa"), url: tv(6826464) },
  "kotik-dryoma": { title: "Sleepy cat", author: "Akyelle", license: "CC BY-NC-SA 4.0", licenseUrl: cc("by-nc-sa"), url: tv(6834095) },
  "mishka-knizhnik": { title: "KUMATY: Polar Bear Reading a Book", author: "takman29", license: "CC BY-NC-SA 4.0", licenseUrl: cc("by-nc-sa"), url: tv(4646580) },
  "zayka-plombir": { title: "Cute Bunny", author: "birrozza", license: "CC BY-SA 4.0", licenseUrl: cc("by-sa"), url: tv(7310666) },
  "lisyonok-ryzhik": { title: "Little Cute Sleeping Fox", author: "DavVvE", license: "CC BY 4.0", licenseUrl: cc("by"), url: tv(4111348) },
  "lyagushonok-myata": { title: "Cute Simple Frog", author: "K8Design", license: "CC BY-NC-SA 4.0", licenseUrl: cc("by-nc-sa"), url: tv(6711979) },
  "pingvin-snezhok": { title: "baby penguin figure", author: "Alp555", license: "CC BY 4.0", licenseUrl: cc("by"), url: tv(6162225) },
  snegovichok: { title: "Snowman Figure", author: "pablocope", license: "CC BY-SA 4.0", licenseUrl: cc("by-sa"), url: tv(6875386) },
  "gribnoy-domik": { title: "Mushroom House", author: "SpaceLord87", license: "CC BY-NC 4.0", licenseUrl: cc("by-nc"), url: tv(4884710) },
  yolochka: { title: "Christmas Tree / Pine Tree", author: "ROBK636", license: "CC BY 4.0", licenseUrl: cc("by"), url: tv(1216450) },
  "kruzhka-kakao": { title: "Hot Chocolate Mug", author: "turtlegamer2000", license: "CC BY 4.0", licenseUrl: cc("by"), url: tv(4836766) },
  printer: { title: "3d printer printing a 3d printer ornament", author: "ejxj", license: "CC BY-SA 4.0", licenseUrl: cc("by-sa"), url: tv(6838860) },
  spool: { title: "Miniature filament spool keychain", author: "Bombermine", license: "CC BY-SA 4.0", licenseUrl: cc("by-sa"), url: tv(7246917) },
};

// Какая модель стоит за каждым зверьком конструктора
export const characterModel: Record<string, string> = {
  cat: "kotik-zefir",
  bear: "mishka-knizhnik",
  bunny: "zayka-plombir",
  fox: "lisyonok-ryzhik",
  penguin: "pingvin-snezhok",
  frog: "lyagushonok-myata",
};
