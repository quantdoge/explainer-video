// Clear containers for the Financial standing scene. `items` is [[amount, material], ...]: levels are
// drawn to one scale, so two containers can be compared. One container stands alone, about three-quarters full.
import { THREE, mesh, rounded, look, lerp, inOut } from "./reel.js";
export function jars(parent, items, { base, rim, tint = "#D6E2FB", opacity = 0.42 }) {
  const glass = new THREE.MeshPhysicalMaterial({ color: tint, transparent: true, opacity, roughness: 0.05, clearcoat: 1, depthWrite: false });
  const n = items.length, top = Math.max(...items.map(([a]) => a));
  rounded(n > 1 ? 6.2 : 3.6, 0.3, 2.8, 0.08, base, 0, 0.15, 0, parent);
  return items.map(([amount, mat], i) => {
    const x = n > 1 ? (i ? 1.45 : -1.45) : 0;
    const jar = mesh(new THREE.CylinderGeometry(1.05, 1.05, 3.3, 64), glass, x, 1.97, 0, parent); jar.renderOrder = 2; jar.castShadow = false;
    mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.12, 64), rim, x, 0.36, 0, parent);
    mesh(new THREE.TorusGeometry(1.05, 0.05, 16, 64), rim, x, 3.62, 0, parent).rotation.x = Math.PI / 2;
    return { level: mesh(new THREE.CylinderGeometry(0.98, 0.98, 1, 64), mat, x, 0.5, 0, parent), full: n > 1 ? (2.88 * amount) / top : 2.4 };
  });
}
export function pour(list, u, d, w, starts) {
  const a = lerp(-0.16, 0.16, u / d);
  look(w, [Math.sin(a) * 13, 4.6, Math.cos(a) * 13], [0, 1.8, 0]);
  list.forEach((f, i) => { const h = Math.max(0.02, f.full * inOut(u, starts[i], 1.6)); f.level.scale.y = h; f.level.position.y = 0.42 + h / 2; });
}
