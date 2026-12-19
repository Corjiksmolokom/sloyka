import type { Metadata } from "next";
import { Suspense } from "react";
import { BuilderView } from "./BuilderView";

export const metadata: Metadata = {
  title: "Собрать фигурку",
  description: "Конструктор фигурки: выберите зверька, цвет, пластик и подарочные мелочи, фигурка крутится в 3D.",
};

export default function BuilderPage() {
  return (
    <Suspense fallback={null}>
      <BuilderView />
    </Suspense>
  );
}
