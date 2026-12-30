// Shared look and structure for the stock-pick Reels (9:16).
// Each reel supplies a 3D world plus five shots; narration timing comes from timeline.json.
import * as THREE from "three";
import { ExplainerStage } from "/core/runtime/stage.js";
import { Easing, clamp, lerp, spring } from "/core/runtime/motion.js";
import { createPhysicalWorld, PhysicalMaterials as Mat } from "/core/runtime/physical-world.js";

export { THREE, Mat, Easing, clamp, lerp, spring };
export const FONT = '"Inter Display", Inter, sans-serif';
export const ease = (u, a = 0, d = 0.7) => Easing.easeOutCubic(clamp((u - a) / d));
export const inOut = (u, a = 0, d = 0.7) => Easing.easeInOutCubic(clamp((u - a) / d));
export const pop = (u, a = 0) => (u <= a ? 0 : spring(u - a, { stiffness: 170, damping: 17 }));

// Instagram covers the top ~220px, the bottom ~400px and a strip at lower right.
const X = 84, TOP = 262, CAP_Y = 1446;

// Narration captions, in short chunks timed to the voice.
export function captions(stage, shots, cfg, t) {
  const ctx = stage.ctx;
  for (const s of shots) for (const line of s.lines) {
    if (t < line.start - 0.05 || t >= line.end + 0.12) continue;
    const words = line.text.replace(/(\d) (billion|months|times)/g, "$1\u00a0$2").split(" ");
    const n = Math.max(1, Math.ceil(line.text.length / 34));
    const chunks = Array.from({ length: n }, () => []);
    let used = 0;
    words.forEach((w) => { chunks[Math.min(n - 1, Math.floor((used + w.length / 2) / line.text.length * n))].push(w); used += w.length + 1; });
    let a = line.start;
    const total = line.text.length;
    for (let i = 0; i < n; i++) {
      const str = chunks[i].join(" ");
      const b = i === n - 1 ? line.end + 0.12 : a + (line.end - line.start) * (str.length + 1) / total;
      if (t < b || i === n - 1) {
        const k = ease(t, a - 0.05, 0.14);
        ctx.save();
        ctx.font = `700 46px ${FONT}`;
        const w = Math.min(860, ctx.measureText(str).width) + 56;
        ctx.globalAlpha = k;
        ctx.fillStyle = cfg.capBg;
        ctx.beginPath(); ctx.roundRect(540 - w / 2, CAP_Y - 44, w, 88, 14); ctx.fill();
        ctx.restore();
        stage.drawText(str, 540, CAP_Y + 1, { size: 46, weight: 700, family: FONT, color: cfg.capInk, align: "center", baseline: "middle", maxWidth: 860, alpha: k, role: "caption" });
        return;
      }
      a = b;
    }
  }
}

export async function reel(cfg) {
  const get = (f) => fetch(f).then((r) => r.json());
  const [timeline, prices] = await Promise.all([get("./timeline.json"), get("./prices.json"), document.fonts.ready]);
  const { shots, duration } = timeline;
  const events = [
    ...shots.slice(1).map((s) => ({ t: Math.max(0, s.start - 0.12), sfx: "whoosh", gain: 0.45 })),
    ...cfg.events(shots),
  ].sort((a, b) => a.t - b.t);
  const stage = new ExplainerStage({
    id: cfg.id, title: cfg.title, duration, fps: 30, aspect: "9:16", bg: cfg.bg[0], events, bgm: cfg.bgm,
  });
  const ctx = stage.ctx;
  const world = createPhysicalWorld(cfg.preset, { fov: 34, shadowSpan: 9, floorColor: cfg.floor, fogDensity: cfg.fog ?? 0.02, ...cfg.worldOpts });
  world.scene.fog.color.set(cfg.fogColor);
  const surface = { w: 1080, h: 1920, dpr: 1, ctx };
  const groups = cfg.build(world);
  // Haze belongs to the floor and horizon, not to the subject.
  groups.forEach((g) => g.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => { m.fog = false; })));
  if (cfg.exposure) world.renderer.toneMappingExposure *= cfg.exposure;
  const ink = cfg.ink, accent = cfg.accent;

  const text = (s, x, y, size, o = {}) =>
    stage.drawText(s, x, y, { size, weight: 900, family: FONT, color: ink, letterSpacing: -size * 0.028, maxWidth: 1080 - X - Math.max(X, x), ...o });

  // One monumental line plus one short supporting line, sliding up into place.
  function headline(u, big, small, { size = 190, color = ink, at = 0.05 } = {}) {
    const rows = Array.isArray(big) ? big : [big];
    let y = TOP;
    rows.forEach((row, i) => {
      const k = ease(u, at + i * 0.09, 0.45);
      y += size * (i ? 0.98 : 0.76);
      text(row, X, y + (1 - k) * 46, size, { color, alpha: k });
    });
    const k = ease(u, at + 0.28, 0.45);
    if (small) text(small, X, y + size * 0.12 + 62 + (1 - k) * 26, 50, { weight: 600, letterSpacing: -0.8, alpha: k, color: cfg.soft });
  }

  // Verdict: a year of real closing prices, today's price, and the memo's target.
  function verdict(u) {
    const { price, target, upside, targetLabel } = cfg.verdict;
    const k = ease(u, 0, 0.45);
    text("BUY", X - 8, TOP + 192, 256, { color: accent, alpha: pop(u, 0.02) > 0 ? clamp(pop(u, 0.02)) : 0 });
    text(cfg.name, 630, TOP + 78, 58, { alpha: k, weight: 800, maxWidth: 380 });
    text("Medium conviction", 630, TOP + 138, 40, { alpha: k, weight: 600, letterSpacing: -0.5, color: cfg.soft, maxWidth: 400 });
    text("AI-generated rating", 630, TOP + 192, 40, { alpha: k, weight: 600, letterSpacing: -0.5, color: cfg.soft, maxWidth: 400 });

    const box = { l: X, r: 770, t: 640, b: 1240 };
    const vals = prices.map((p) => p[1]);
    const lo = Math.min(...vals, target), hi = Math.max(...vals, target);
    const y = (v) => lerp(box.b, box.t, (v - lo) / (hi - lo));
    const days = prices.map((p) => Date.parse(p[0])), d0 = days[0], dN = days[days.length - 1];
    const x = (i) => lerp(box.l, box.r, (days[i] - d0) / (dN - d0));
    const draw = inOut(u, 0.35, 1.7);
    ctx.save();
    ctx.strokeStyle = cfg.grid; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(box.l, box.b + 26); ctx.lineTo(1080 - X, box.b + 26); ctx.stroke();
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    const end = draw * (vals.length - 1);
    ctx.beginPath();
    for (let i = 0; i <= Math.floor(end); i++) i ? ctx.lineTo(x(i), y(vals[i])) : ctx.moveTo(x(i), y(vals[i]));
    ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.stroke();
    const i0 = Math.floor(end);
    ctx.beginPath(); ctx.arc(x(i0), y(vals[i0]), 13, 0, 7); ctx.fillStyle = ink; ctx.fill();
    const g = inOut(u, 2.1, 0.7);
    if (g > 0) {
      const ty = lerp(y(price), y(target), g), tx = lerp(box.r, 905, g);
      ctx.setLineDash([4, 18]); ctx.strokeStyle = accent; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(box.r, y(price)); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(tx, ty, 19, 0, 7); ctx.fillStyle = accent; ctx.fill();
    }
    ctx.restore();
    text("Dec 2025", X, box.b + 74, 34, { weight: 600, letterSpacing: 0, color: cfg.soft });
    text("29 Dec 2026", box.r, box.b + 74, 34, { weight: 600, letterSpacing: 0, color: cfg.soft, align: "center", maxWidth: 400 });
    const p1 = ease(u, 2.0, 0.4), p2 = ease(u, 2.6, 0.4);
    text(cfg.verdict.priceText, box.r + 30, y(price) + 62, 46, { alpha: p1, weight: 800, letterSpacing: -1, maxWidth: 260 });
    text(targetLabel, 1080 - X, y(target) - 78, 74, { alpha: p2, color: accent, align: "right", maxWidth: 420 });
    text(`target, ${upside}`, 1080 - X, y(target) - 36, 38, { alpha: p2, weight: 700, letterSpacing: -0.4, align: "right", maxWidth: 420 });
    text("Not financial advice. AI research can be wrong.", 540, 1536, 34, { weight: 600, letterSpacing: 0, align: "center", color: cfg.soft, maxWidth: 800, alpha: k });
  }

  // Small registered label pinned to a 3D point.
  function pin(vec, s, size = 40, o = {}) {
    const p = world.projectWorldToStage(surface, vec);
    text(s, p.x, p.y, size, { align: "center", weight: 800, letterSpacing: -0.5, maxWidth: 500, ...o });
  }

  const cover = new URLSearchParams(location.search).get("cover") === "1";
  stage.start((t0) => {
    const t = cover ? cfg.coverTime ?? 3 : t0;
    let i = shots.findIndex((s) => t < s.end);
    if (i < 0) i = shots.length - 1;
    const u = t - shots[i].start, d = shots[i].end - shots[i].start;
    world.camera.clearViewOffset();
    world.camera.zoom = cfg.shots[i]?.zoom ?? 0.78;
    if (i < 4) {
      groups.forEach((g, j) => (g.visible = j === i));
      const s = cfg.shots[i];
      s.move(u, d, world, t);
      // Shift the picture down so the subject sits between headline and caption.
      world.camera.setViewOffset(1080, 1920, 0, (s.shift ?? 0) - (cover ? cfg.coverShift ?? 0 : 0), 1080, 1920);
      world.renderToStage(surface, { bgTop: cfg.bg[0], bgBottom: cfg.bg[1] });
      s.overlay?.({ u, d, t, text, headline, pin, ctx, ink, accent });
      if (cover) cfg.cover({ text, headline, ctx, X, TOP });
      else headline(u, s.big, s.small, s.type);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 1920);
      g.addColorStop(0, cfg.verdictBg[0]); g.addColorStop(1, cfg.verdictBg[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      ctx.save();
      verdict(u);
      ctx.restore();
    }
    if (!cover) captions(stage, shots, cfg, t);
  });
}

// ---- small modelling helpers
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
}
export const std = (color, roughness = 0.5, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const glow = (color, k = 2.5) => new THREE.MeshStandardMaterial({ color: "#000", emissive: color, emissiveIntensity: k, fog: false });
export function rod(a, b, r, mat, parent) {
  const v = b.clone().sub(a);
  const m = mesh(new THREE.CylinderGeometry(r, r, 1, 12), mat, 0, 0, 0, parent);
  m.castShadow = false;
  m.setBetween = (p, q) => {
    const w = q.clone().sub(p), l = Math.max(1e-4, w.length());
    m.position.copy(p).addScaledVector(w, 0.5); m.scale.set(1, l, 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.normalize());
  };
  m.setBetween(a, b);
  return m;
}
export function rounded(w, h, d, r, mat, x, y, z, parent) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI);
  s.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI); s.absarc(a, -b, r, 1.5 * Math.PI, 2 * Math.PI);
  const bevel = Math.min(0.06, d / 5);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, -d / 2 + bevel);
  return mesh(g, mat, x, y, z, parent);
}
export function look(world, pos, at) { world.camera.position.set(...pos); world.camera.lookAt(...at); }
