"use client";

import dynamic from "next/dynamic";

function Placeholder() {
  return (
    <div className="grid h-full w-full place-items-center">
      <span className="hand text-xl text-ink-soft">ставим фигурку на стол</span>
    </div>
  );
}

// three.js работает только в браузере, поэтому сцены грузятся отдельно и без серверного рендера
export const ModelView = dynamic(() => import("@/three/Stage"), { ssr: false, loading: Placeholder });
export const BuilderScene = dynamic(() => import("@/three/BuilderScene"), { ssr: false, loading: Placeholder });
