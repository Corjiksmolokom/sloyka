export type Finish = "matte" | "silk" | "glossy" | "glow" | "flex";

// file это имя модели в public/models, color красит основную деталь
export type ModelSpec = { file: string; color: string; finish: Finish };

export type Category = {
  slug: string;
  title: string;
  tagline: string;
  count: number;
};

export type Product = {
  slug: string;
  category: string;
  title: string;
  subtitle: string;
  description: string;
  price: number;
  oldPrice?: number;
  stock: number;
  material: string;
  color: string;
  colorHex: string;
  tags: string[];
  specs: [string, string][];
  model: ModelSpec;
  image: string;
  isNew: boolean;
};

export type BuilderOptions = {
  characters: { id: string; title: string; blurb: string; base: number }[];
  materials: { id: string; title: string; blurb: string; finish: Finish; extra: number }[];
  colors: { id: string; title: string; hex: string }[];
  sizes: { id: string; title: string; height: number; percent: number; hours: number }[];
  accessories: { id: string; title: string; blurb: string; price: number }[];
  maxAccessories: number;
};

export type BuildConfig = {
  character: string;
  material: string;
  color: string;
  size: string;
  accessories: string[];
  name: string;
};

export type Quote = {
  title: string;
  lines: { title: string; amount: number }[];
  total: number;
  hours: number;
};

export type CartLine =
  | { key: string; kind: "product"; slug: string; title: string; image: string; price: number; qty: number }
  | { key: string; kind: "build"; config: BuildConfig; title: string; price: number; qty: number };

export type Customer = {
  name: string;
  email: string;
  city: string;
  address: string;
  comment: string;
};

export type Order = {
  number: string;
  status: string;
  total: number;
  createdAt: string;
  items: { kind: string; slug?: string; title: string; unitPrice: number; qty: number }[];
};

export type User = { id: number; email: string; name: string };
