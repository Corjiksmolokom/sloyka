"use client";

import { characterModel } from "@/data/models";
import type { BuildConfig, BuilderOptions } from "@/lib/types";
import { PrintedModel, Stage } from "./Stage";

const SIZE_SCALE: Record<string, number> = { s: 0.8, m: 1, l: 1.25 };

export default function BuilderScene({ config, options, night }: { config: BuildConfig; options: BuilderOptions; night: boolean }) {
  const color = options.colors.find((c) => c.id === config.color)?.hex ?? "#e9b4bc";
  const finish = options.materials.find((m) => m.id === config.material)?.finish ?? "matte";
  const file = characterModel[config.character] ?? "kotik-zefir";

  return (
    <Stage night={night}>
      <PrintedModel key={file} file={file} color={color} finish={finish} scale={SIZE_SCALE[config.size] ?? 1} />
    </Stage>
  );
}
