import { THREE, mesh, std, glow, rounded } from "./reel.js";
const violet = "#A98BFF";

function waferTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d");
  const hue = g.createLinearGradient(0, 0, 1024, 1024);
  ["#4B3F9E", "#7C5CE0", "#3E8FC4", "#5AC0B4", "#8B63D9", "#372F7E"].forEach((k, i) => hue.addColorStop(i / 5, k));
  g.fillStyle = hue; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const px = x * 64, py = y * 64;
    g.fillStyle = `rgba(12,10,32,${0.22 + 0.16 * ((x * 7 + y * 5) % 3)})`; g.fillRect(px + 3, py + 3, 58, 58);
    g.fillStyle = "rgba(230,222,255,.32)";
    g.fillRect(px + 9, py + 9, 20, 18); g.fillRect(px + 34, py + 9, 20, 8); g.fillRect(px + 9, py + 34, 44, 5); g.fillRect(px + 34, py + 44, 20, 9);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const face = waferTexture();
export function wafer(r, parent, x = 0, y = 0, z = 0) {
  const top = std("#ffffff", 0.22, 0.55, { map: face }), rim = std("#8E93A8", 0.25, 0.9);
  return mesh(new THREE.CylinderGeometry(r, r, 0.07, 96), [rim, top, rim], x, y, z, parent);
}
export function machine(parent, k = 1, x = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(k); parent.add(g);
  rounded(3.2, 1.9, 1.7, 0.12, std("#E9EBF3", 0.38, 0.1), 0, 1.15, 0, g);
  rounded(3.24, 0.34, 1.76, 0.06, std("#3B2F73", 0.4, 0.2), 0, 0.3, 0, g);
  rounded(1.15, 1.15, 0.1, 0.08, std("#1A1730", 0.25, 0.4), -0.75, 1.3, 0.86, g);
  const w = mesh(new THREE.CircleGeometry(0.42, 40), glow(violet, 1.7), -0.75, 1.3, 0.93, g); w.castShadow = false;
  rounded(1.0, 0.16, 0.08, 0.05, std("#B9BED0", 0.4, 0.3), 0.75, 1.62, 0.87, g);
  rounded(1.0, 0.16, 0.08, 0.05, std("#B9BED0", 0.4, 0.3), 0.75, 1.32, 0.87, g);
  return g;
}
