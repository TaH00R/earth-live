import {
  CanvasTexture,
  Mesh,
  MeshPhongMaterial,
  SphereGeometry,
  Texture,
  TextureLoader,
} from "three";

const EARTH_TEXTURE_URL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/earth_atmos_2048.jpg";
const EARTH_SPECULAR_URL =
  "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/earth_specular_2048.jpg";

function fallbackTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 2;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#13314f";
  ctx.fillRect(0, 0, 2, 2);
  return new CanvasTexture(canvas);
}

function loadTexture(url: string): Texture {
  const loader = new TextureLoader();
  const fallback = fallbackTexture();
  return loader.load(url, undefined, undefined, () => {
    // Network unavailable for the CDN texture — fallback stays applied.
  }) ?? fallback;
}

export function createEarth(radius: number): Mesh {
  const geometry = new SphereGeometry(radius, 96, 96);
  const material = new MeshPhongMaterial({
    map: loadTexture(EARTH_TEXTURE_URL),
    specularMap: loadTexture(EARTH_SPECULAR_URL),
    specular: 0x333333,
    shininess: 6,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "earth";
  return mesh;
}
