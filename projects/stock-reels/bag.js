import { THREE, Mat, mesh, std, rounded } from "./reel.js";
const V = (...a) => new THREE.Vector3(...a);
export const brass = std("#D9A441", 0.22, 0.9);
function trapezoid(wb, wt, h, d, r, mat, parent) {
  const s = new THREE.Shape(), b = wb / 2, t = wt / 2;
  s.moveTo(-b + r, 0); s.lineTo(b - r, 0); s.quadraticCurveTo(b, 0, b - 0.02, r);
  s.lineTo(t, h - r); s.quadraticCurveTo(t - 0.02, h, t - r, h); s.lineTo(-t + r, h); s.quadraticCurveTo(-t + 0.02, h, -t, h - r);
  s.lineTo(-b + 0.02, r); s.quadraticCurveTo(-b, 0, -b + r, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: 0.09, bevelThickness: 0.12, bevelSegments: 6, curveSegments: 14 });
  g.translate(0, 0.09, -d / 2);
  return mesh(g, mat, 0, 0, 0, parent);
}
// An original, unbranded bag.
export function bag(parent, color, dark, k = 1) {
  const g = new THREE.Group(); g.scale.setScalar(k); parent.add(g);
  const hide = Mat.paper(color); hide.roughness = 0.52; const trim = std(dark, 0.5);
  trapezoid(3.1, 2.6, 1.95, 0.95, 0.2, hide, g);
  const s = new THREE.Shape(); s.moveTo(-1.36, 0); s.lineTo(1.36, 0); s.lineTo(1.4, -0.75); s.quadraticCurveTo(1.25, -1.12, 0.6, -1.16); s.lineTo(-0.6, -1.16); s.quadraticCurveTo(-1.25, -1.12, -1.4, -0.75); s.closePath();
  const fg = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
  mesh(fg, trim, 0, 2.1, 0.62, g);
  rounded(2.6, 0.1, 1.2, 0.04, trim, 0, 2.13, 0.02, g);
  rounded(0.52, 0.36, 0.1, 0.07, brass, 0, 1.0, 0.76, g); mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 24), std("#7A5312", 0.4, 0.8), 0, 1.0, 0.82, g).rotation.x = Math.PI / 2;
  const curve = new THREE.CatmullRomCurve3([V(-0.8, 2.15, 0), V(-0.74, 2.85, 0), V(-0.35, 3.3, 0), V(0.35, 3.3, 0), V(0.74, 2.85, 0), V(0.8, 2.15, 0)]);
  mesh(new THREE.TubeGeometry(curve, 60, 0.085, 14), trim, 0, 0, 0, g);
  for (const x of [-0.8, 0.8]) mesh(new THREE.TorusGeometry(0.13, 0.04, 12, 28), brass, x, 2.24, 0, g);
  return g;
}
