import {
  AdditiveBlending,
  BackSide,
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
} from "three";
import { atmosphereFragmentShader, atmosphereVertexShader } from "./shaders";

export function createAtmosphere(radius: number): Mesh {
  const geometry = new SphereGeometry(radius * 1.08, 64, 64);
  const material = new ShaderMaterial({
    vertexShader: atmosphereVertexShader,
    fragmentShader: atmosphereFragmentShader,
    uniforms: {
      uColor: { value: new Color("#5ee7ff") },
      uIntensity: { value: 0.9 },
    },
    blending: AdditiveBlending,
    side: BackSide,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "atmosphere";
  return mesh;
}
