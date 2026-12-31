import { THREE, mesh, std, glow, rod, rounded, look, clamp, lerp } from "../reel.js";
import { wafer, machine } from "../chip-props.js";
import { jars, pour } from "../jars.js";
import { explain } from "../explain.js";
const V = (...a) => new THREE.Vector3(...a);
const steel = std("#DADCEA", 0.35, 0.35), dark = std("#3B2F73", 0.4, 0.3), frame = std("#4A437A", 0.45, 0.4), sheet = std("#ECEAF7", 0.8);
let disc, spot, path, beams = [], cut, fills;

function build(world) {
  const G = [0, 1, 2, 3, 4, 5].map(() => { const g = new THREE.Group(); world.scene.add(g); return g; });
  // Wafer on a round stage under a thin beam
  disc = wafer(1.9, G[0], 0, 1.1, 0);
  mesh(new THREE.CylinderGeometry(1.0, 1.25, 1.02, 64), std("#2A2744", 0.5, 0.4), 0, 0.53, 0, G[0]);
  rod(V(0.35, 1.15, 0.5), V(0.35, 3.1, 0.5), 0.035, glow("#C9B6FF", 4), G[0]);
  mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.9, 56), steel, 0.35, 3.75, 0.5, G[0]);
  mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.16, 56), dark, 0.35, 3.9, 0.5, G[0]);
  mesh(new THREE.CylinderGeometry(0.62, 0.4, 0.32, 56), steel, 0.35, 3.14, 0.5, G[0]);
  spot = new THREE.PointLight(0xa98bff, 20, 7); spot.position.set(0.35, 1.75, 0.5); G[0].add(spot);
  // Cutaway: light bounces between mirrors down to a wafer
  cut = G[1];
  for (const x of [-1.95, 1.95]) for (const z of [-0.8, 0.8]) rounded(0.13, 4.4, 0.13, 0.03, frame, x, 2.2, z, cut);
  for (const y of [0.1, 4.4]) rounded(4.05, 0.16, 1.8, 0.04, frame, 0, y, 0, cut);
  path = [V(-1.5, 3.95, 0), V(1.35, 3.45, 0), V(-1.35, 2.8, 0), V(1.35, 2.2, 0), V(-1.1, 1.6, 0), V(0.25, 0.62, 0)];
  path.slice(1, 5).forEach((p, i) => {
    const m = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 48), std("#E4E6F6", 0.28, 0.25), p.x + (i % 2 ? -0.1 : 0.1), p.y, 0, cut);
    mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.2, 48), frame, 0, -0.16, 0, m).castShadow = false;
    m.rotation.z = (i % 2 ? -1 : 1) * Math.PI / 2 * 0.93;
  });
  mesh(new THREE.SphereGeometry(0.18, 24, 16), glow("#D9CCFF", 4), -1.5, 3.95, 0, cut);
  for (let i = 0; i < 5; i++) beams.push(rod(path[i], path[i + 1], 0.04, glow("#B9A2FF", 3.4), cut));
  wafer(1.0, cut, 0.2, 0.5, 0); rounded(2.5, 0.3, 1.5, 0.06, std("#23203A", 0.5, 0.4), 0.2, 0.32, 0, cut);
  // A row of identical machines, the nearest behind a plain gate
  for (let i = 0; i < 5; i++) machine(G[2], 0.68, -0.75 + i * 0.5, 1.5 - i * 1.65);
  const bar = std("#C9CCDD", 0.4, 0.4), gate = new THREE.Group(); gate.position.set(-0.75, 0, 2.55); G[2].add(gate);
  for (let i = 0; i < 6; i++) rounded(0.08, 1.75, 0.08, 0.03, bar, -1.2 + i * 0.48, 0.88, 0, gate);
  for (const y of [0.3, 1.5]) rounded(2.7, 0.1, 0.11, 0.03, bar, 0, y, 0, gate);
  // Closed folder beside a machine model
  const desk = std("#5A5290", 0.6);
  rounded(5.0, 0.18, 3.4, 0.06, desk, 0, 0.9, 0, G[3]);
  for (const x of [-2.25, 2.25]) for (const z of [-1.4, 1.4]) rounded(0.16, 0.82, 0.16, 0.04, frame, x, 0.41, z, G[3]);
  const model = machine(G[3], 0.72, 1.05, -0.3); model.position.y = 0.99;
  const folder = new THREE.Group(); folder.position.set(-1.45, 1.02, 0.45); folder.rotation.y = 0.22; G[3].add(folder);
  rounded(1.75, 0.05, 2.2, 0.02, std("#8E7BD6", 0.6), 0, 0.03, 0, folder); rounded(1.6, 0.05, 2.05, 0.01, sheet, 0.06, 0.08, 0, folder);
  rounded(1.75, 0.05, 2.2, 0.02, std("#A592EA", 0.6), 0, 0.13, 0, folder); rounded(0.5, 0.05, 0.2, 0.02, std("#A592EA", 0.6), -0.5, 0.13, -1.15, folder);
  // Blank wall calendar with one marker
  const cal = new THREE.Group(); cal.position.set(0, 0.55, 0); G[4].add(cal);
  rounded(4.7, 3.9, 0.2, 0.05, std("#4A437A", 0.85), 0, 1.7, -0.3, cal);
  rounded(3.7, 3.1, 0.08, 0.05, sheet, 0, 1.7, 0, cal); rounded(3.7, 0.5, 0.1, 0.05, std("#8E6BF0", 0.5), 0, 3.0, 0.01, cal);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) rounded(0.47, 0.45, 0.03, 0.03, std("#D3CFEA", 0.85), -1.39 + c * 0.556, 2.38 - r * 0.56, 0.05, cal).castShadow = false;
  mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 40), std("#8E6BF0", 0.4), -0.278, 0.7, 0.1, cal).rotation.x = Math.PI / 2;
  fills = jars(G[5], [[12.7, std("#8E6BF0", 0.4)]], { base: frame, rim: steel, tint: "#BDB4E8", opacity: 0.3 });
  return G;
}
const pushIn = (u, d, w) => { const k = u / d; look(w, [lerp(1.6, 1.2, k), 3.9, lerp(13.6, 12.8, k)], [0, 1.8, 0]); };
const results = "Source: ASML results, 14 Oct 2026";

export const asml = (law) => explain({
  id: law ? "asml-v2-law" : "asml-v2", title: "ASML explained", preset: "noir-maquette", bgm: "minimal_pad",
  bg: ["#120E26", "#2A2150"], fogColor: "#1B1638", floor: "#231D40", ink: "#F7F5FF", soft: "#D0C9EA", grid: "#5A5188",
  capBg: "#F7F5FF", capInk: "#17122E", build,
  cover: { title: ["ASML:", "what happened?"], size: 128, sub: "The maker of EUV chip machines, explained" },
  scenes: [
    { group: 0, title: ["ASML"], size: 170, sub: "Says it is the only maker of EUV machines", source: "US shares, closing prices to 29 Dec 2026", shift: -125, zoom: 0.68,
      rows: [{ label: "Shares, 1 year", value: "+29%", line: 1 }, { label: "Since 30 June high", value: "\u221231%", line: 1, delay: 2.4 }],
      move(u, d, w) { const a = -0.45 + u * 0.05; look(w, [Math.sin(a) * 11.5, 5.4, Math.cos(a) * 11.5], [0, 2.1, 0]); disc.rotation.y = u * 0.2; } },
    { group: 5, title: ["Financial standing"], size: 104, source: "Sources: company results, Financial Modeling Prep, 30 Dec 2026", shift: -190, zoom: 0.44,
      rows: [{ label: "Cash and investments", value: "€12.7B", line: 0, delay: 1.4 },
        { label: "Operating margin, past year", value: "39%", line: 1, delay: 1.6 },
        { label: "Applied Materials, Lam, KLA", value: "32–43%", line: 1, delay: 4.6 },
        { label: "Free cash flow, share of sales", value: "54%", line: 2 },
        { label: "Applied Materials, Lam, KLA", value: "18–28%", line: 2, delay: 5 },
        { label: "Price to earnings", value: "about 37x", line: 3 }],
      move(u, d, w) { pour(fills, u, d, w, [1.2]); } },
    { group: 1, title: ["Improving"], size: 150, source: "Sources: ASML results, Oct 2025 and Oct 2026", shift: -165, zoom: 0.62,
      rows: [{ label: "Q3 sales, a record", value: "\u20ac11.7B", line: 0, delay: 1.8 }, { label: "Q3 sales a year earlier", value: "\u20ac7.5B", line: 0, delay: 5 }, { label: "Gross margin", value: "57.5%", line: 1 }],
      move(u, d, w) { pushIn(u, d, w); beams.forEach((b, i) => { const k = clamp((u - 0.3 - i * 0.3) / 0.3); b.visible = k > 0; if (k > 0) b.setBetween(path[i], path[i].clone().lerp(path[i + 1], k)); }); } },
    { group: 2, title: ["Concerning"], size: 150, source: "Source: ASML results and call, Oct 2026", shift: -45, zoom: 0.72,
      rows: [{ label: "China, 2026 sales", value: "around 20%", line: 0, delay: 1.0 }, { label: law ? "New US law" : "US bill", value: "targets China tools", line: 0, delay: 3.6 }, { label: "2027 and 2028 output", value: "below demand", line: 1 }],
      move: pushIn },
    { group: 3, title: ["Risks to note"], size: 128, source: law ? "Source: ASML results and call, Oct 2026" : "As of 30 Dec 2026", shift: -190, zoom: 0.68,
      rows: [{ label: law ? "New US law" : "US bill", value: law ? "now law" : "may be law by 1 Jan", line: 0 }, { label: "Effect on China sales", value: "unknown", line: 1 }, { label: "Evidence: sales growth", value: "strong", line: 2 }, { label: "Evidence: China impact", value: "thin", line: 3 }],
      move(u, d, w) { look(w, [-1.4 + u * 0.2, 4.6, 12.6], [0, 1.5, 0]); } },
    { group: 4, title: ["27 Jan 2027"], size: 150, sub: "Full-year results", source: results, shift: -130, zoom: 0.72,
      rows: [{ label: "Look for", value: "total 2026 sales", line: 0, delay: 1.6 }, { label: "ASML's forecast", value: "\u20ac44\u201345B", line: 1 }],
      move(u, d, w) { look(w, [0.7, 2.9, 12.6], [0, 2.1, 0]); } },
    { group: 0, title: ["What would you", "check next?"], size: 116, zoom: 0.6, shift: -110,
      rows: [{ label: "Education only.", value: "Not a recommendation.", line: 1 }],
      move(u, d, w) { look(w, [-2.5, 5.4, 11.2], [0, 2.1, 0]); disc.rotation.y = 2.3; } },
  ],
});
