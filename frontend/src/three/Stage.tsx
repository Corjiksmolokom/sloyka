"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { asset } from "@/lib/format";
import type { Finish, ModelSpec } from "@/lib/types";
import { printed } from "./materials";

// Все модели заранее приведены к высоте 2 и стоят на полу в начале координат
const TARGET: [number, number, number] = [0, 0.95, 0];

export function modelUrl(file: string) {
  return asset(`/models/${file}.glb`);
}

// Деталь с именем main красится в выбранный цвет, остальные сохраняют свой цвет из файла
export function PrintedModel({ file, color, finish, scale = 1 }: { file: string; color: string; finish: Finish; scale?: number }) {
  const { scene } = useGLTF(modelUrl(file));
  const model = useMemo(() => {
    const copy = scene.clone(true);
    copy.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const own = o.material instanceof THREE.MeshStandardMaterial ? "#" + o.material.color.getHexString() : color;
      const isMain = o.name.startsWith("main") || o.parent?.name.startsWith("main");
      o.material = printed(isMain ? color : own, isMain ? finish : "matte");
      o.castShadow = true;
      // у моделей с небольшим числом граней сглаживаем нормали, острые рёбра оставляем
      const tris = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      if (tris < 25000) o.geometry = toCreasedNormals(o.geometry, Math.PI / 5);
    });
    return copy;
  }, [scene, color, finish]);
  return <primitive object={model} scale={scale} />;
}

type StageProps = {
  children: ReactNode;
  interactive?: boolean;
  autoRotate?: boolean;
  night?: boolean;
  className?: string;
};

// Свет как у фото на столе у окна: мягкий тёплый свет слева сверху, светлая подложка, тень под фигуркой
export function Stage({ children, interactive = true, autoRotate = false, night = false, className }: StageProps) {
  const k = night ? 0.1 : 1;
  return (
    <Canvas
      className={className}
      dpr={[1, 2]}
      camera={{ position: [1.9, 1.95, 5.5], fov: 30, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping }}
      onCreated={({ camera }) => camera.lookAt(...TARGET)}
    >
      <ambientLight intensity={0.55 * k} />
      <directionalLight position={[-3, 5, 4]} intensity={2.1 * k} color="#fff4e6" />
      <directionalLight position={[4, 2.5, 3]} intensity={0.8 * k} color="#f1f2f5" />
      <directionalLight position={[0, 3, -4]} intensity={0.5 * k} color="#fff8ef" />
      <Environment resolution={128} environmentIntensity={night ? 0.05 : 1}>
        <Lightformer form="rect" intensity={2.4} color="#fff6ea" position={[-3, 3, 3]} scale={[4, 3, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#f4efe6" position={[3, 2, 2]} scale={[3, 3, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#ffffff" position={[0, 5, -2]} scale={[6, 1, 1]} />
      </Environment>

      <Suspense fallback={null}>{children}</Suspense>

      <ContactShadows position={[0, 0.001, 0]} opacity={night ? 0.1 : 0.6} scale={6} blur={2} far={2} color="#5a4636" />
      <OrbitControls
        target={TARGET}
        enabled={interactive}
        enablePan={false}
        enableZoom={interactive}
        autoRotate={autoRotate}
        autoRotateSpeed={0.7}
        minDistance={3.5}
        maxDistance={9}
        minPolarAngle={0.3}
        maxPolarAngle={Math.PI / 2 - 0.05}
        makeDefault
      />
    </Canvas>
  );
}

export default function ModelView({ spec, autoRotate = true, className }: { spec: ModelSpec; autoRotate?: boolean; className?: string }) {
  return (
    <Stage autoRotate={autoRotate} className={className}>
      <PrintedModel file={spec.file} color={spec.color} finish={spec.finish} />
    </Stage>
  );
}
