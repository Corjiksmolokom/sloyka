import type { CSSProperties, SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

const pen = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// Знак мастерской: круглый штамп, внутри три слоя, как у напечатанной детали
export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <g fill="none" stroke="#c0533e" strokeLinecap="round">
        <circle cx="24" cy="24" r="21" strokeWidth="2" />
        <circle cx="24" cy="24" r="17.5" strokeWidth="0.9" strokeDasharray="1.5 2.4" />
        <path d="M13.5 29.5h21M15.5 24h17M18 18.5h12" strokeWidth="2.6" />
      </g>
    </svg>
  );
}

// Звёздочка, нарисованная одним движением ручки
export function Star(props: P) {
  return (
    <svg viewBox="0 0 40 40" {...props} aria-hidden>
      <path {...pen} d="M20.5 4.5c1.2 4.6 2.4 9.3 3.9 12.2 3.7.4 8.1.2 11.6.6-3.2 2.2-6.4 4.3-9.4 6.9 1.1 3.9 2.6 7.6 3.6 11.1-3.3-2.2-6.6-4.8-10-7-3.4 2.4-6.7 4.9-10.3 7.2 1.3-3.8 2.7-7.4 3.9-11.4-3-2.4-6.2-4.6-9.5-6.9 4-.3 8-.3 11.9-.7 1.4-4 2.9-8 4.3-12z" />
    </svg>
  );
}

export function Heart(props: P) {
  return (
    <svg viewBox="0 0 40 40" {...props} aria-hidden>
      <path {...pen} d="M20.3 33.5C14 28.9 6.2 23.4 5.6 15.6 5.1 9.9 10.8 6 15.6 8.3c2.3 1.1 3.8 3.4 4.6 5.6.9-2.6 2.7-5.1 5.6-6 5.1-1.6 9.6 3 8.6 8.4-1.3 7.2-8.5 12.4-14.1 17.2" />
    </svg>
  );
}

// Стрелочка-завитушка, которой подписывают фото в альбоме
export function Arrow(props: P) {
  return (
    <svg viewBox="0 0 90 50" {...props} aria-hidden>
      <path {...pen} d="M4 40c10-4 19-12 25-21 3-5 3-12-2-12-6 0-6 9-1 13 9 7 30 9 52 1" />
      <path {...pen} d="M70 14c4 2 7 5 9 8-4 1-8 3-11 6" />
    </svg>
  );
}

// Сухая веточка с листиками, как засушенная между страниц
export function Sprig(props: P) {
  return (
    <svg viewBox="0 0 60 120" {...props} aria-hidden>
      <path {...pen} d="M31 117c-2-22-1-46 1-70 1-14 1-28-1-42" />
      {[
        "M31 96c-7-2-13-8-15-15 7 1 12 6 15 15z",
        "M31 82c6-3 12-9 13-16-7 1-11 7-13 16z",
        "M31 62c-6-3-11-9-12-15 6 1 10 6 12 15z",
        "M32 47c5-3 10-8 11-14-6 1-9 6-11 14z",
        "M32 28c-5-2-8-7-9-12 5 1 8 5 9 12z",
        "M31 15c3-2 6-5 7-9-4 1-6 4-7 9z",
      ].map((d) => (
        <path key={d} {...pen} strokeWidth={1.3} d={d} />
      ))}
    </svg>
  );
}

// Волнистое подчёркивание под заголовком
export function Squiggle({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 140 12" className={className} style={style} preserveAspectRatio="none" aria-hidden>
      <path {...pen} strokeWidth={1.8} d="M2 7c9-5 15 4 24 0s14-5 23 0 15 4 24 0 14-5 23-1 15 5 24 0 12-3 18-1" />
    </svg>
  );
}

// Скрепка, прижимающая записку
export function Paperclip(props: P) {
  return (
    <svg viewBox="0 0 24 64" {...props} aria-hidden>
      <path
        fill="none"
        stroke="#8a8f96"
        strokeWidth="2.2"
        strokeLinecap="round"
        d="M15 18v30a5 5 0 0 1-10 0V12a7 7 0 0 1 14 0v38a9 9 0 0 1-18 0V22"
      />
    </svg>
  );
}

// Галочка в квадратике, как в списке дел
export function Check({ done = false, className = "h-5 w-5" }: { done?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...pen} strokeWidth={1.4} d="M4.5 5c5-.4 10-.3 15 .2.3 4.8.2 9.6-.2 14.3-4.9.3-9.8.2-14.6-.1-.4-4.8-.5-9.6-.2-14.4z" />
      {done && <path fill="none" stroke="#c0533e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M7 12.5c1.6 1.4 2.8 2.8 3.8 4.6 2.5-4.6 5.6-8.6 9.5-12.1" />}
    </svg>
  );
}

// Полоска скотча, позиция и наклон задаются снаружи
export function Tape({
  className = "",
  kind = "",
  style,
}: {
  className?: string;
  kind?: "" | "stripes" | "dots" | "check" | "kraft";
  style?: CSSProperties;
}) {
  return <span className={`tape ${kind} ${className}`} style={style} aria-hidden />;
}
