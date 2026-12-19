import * as THREE from "three";
import type { Finish } from "@/lib/types";

// Слои печати: чуть затемняем цвет полосками по высоте, как у настоящей фигурки с принтера
function withLayers<T extends THREE.MeshStandardMaterial>(mat: T, layersPerUnit: number, strength = 0.07): T {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLayers = { value: layersPerUnit };
    shader.uniforms.uLayerStrength = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vLayerY;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvLayerY = (modelMatrix * vec4(transformed, 1.0)).y;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vLayerY;\nuniform float uLayers;\nuniform float uLayerStrength;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nfloat lp = abs(fract(vLayerY * uLayers) - 0.5);\ndiffuseColor.rgb *= 1.0 - uLayerStrength * smoothstep(0.3, 0.5, lp);",
      );
  };
  mat.customProgramCacheKey = () => `layers-${layersPerUnit}-${strength}`;
  return mat;
}

const cache = new Map<string, THREE.Material>();

export function printed(color: string, finish: Finish = "matte", layers = 110): THREE.Material {
  const key = `${color}|${finish}|${layers}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const c = new THREE.Color(color);
  let mat: THREE.MeshStandardMaterial;
  switch (finish) {
    case "silk":
      mat = new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.3,
        metalness: 0.28,
        clearcoat: 0.6,
        clearcoatRoughness: 0.25,
        sheen: 1,
        sheenColor: c.clone().lerp(new THREE.Color("#ffffff"), 0.6),
        iridescence: 0.25,
      });
      break;
    case "glossy":
      mat = new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.18,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      });
      break;
    case "glow":
      mat = new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.6,
        emissive: new THREE.Color("#8ff0c0"),
        emissiveIntensity: 0.22,
      });
      break;
    case "flex":
      mat = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color("#ffffff") });
      break;
    default:
      mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 });
  }
  withLayers(mat, layers, finish === "silk" ? 0.035 : 0.05);
  cache.set(key, mat);
  return mat;
}
