// "What happened at a company" format: six scenes, no ratings or price targets.
// ?text=0 renders the clean version (pictures and voice only, for adding text in an editor).
import { ExplainerStage } from "/core/runtime/stage.js";
import { createPhysicalWorld } from "/core/runtime/physical-world.js";
import { FONT, ease, captions } from "./reel.js";

const X = 84, TOP = 262;

export async function explain(cfg) {
  const [{ shots, duration }] = await Promise.all([fetch("./timeline.json").then((r) => r.json()), document.fonts.ready]);
  const withText = new URLSearchParams(location.search).get("text") !== "0";
  const cover = new URLSearchParams(location.search).get("cover") === "1";
  // Every scene gets the same sounds, so no point is scored differently from another.
  const events = shots.flatMap((s, i) => [
    ...(i ? [{ t: s.start - 0.12, sfx: "whoosh", gain: 0.3 }] : []),
    ...(cfg.scenes[i].rows ?? []).map((r) => ({ t: s.lines[r.line].start + (r.delay ?? 0), sfx: "click", gain: 0.28 })),
  ]).sort((a, b) => a.t - b.t);
  const stage = new ExplainerStage({ id: cfg.id, title: cfg.title, duration, fps: 30, aspect: "9:16", bg: cfg.bg[0], events, bgm: cfg.bgm });
  const ctx = stage.ctx;
  const world = createPhysicalWorld(cfg.preset, { fov: 34, shadowSpan: 9, floorColor: cfg.floor, fogDensity: 0.02 });
  world.scene.fog.color.set(cfg.fogColor);
  const surface = { w: 1080, h: 1920, dpr: 1, ctx };
  const groups = cfg.build(world);
  groups.forEach((g) => g.traverse((o) => o.isMesh && [].concat(o.material).forEach((m) => { m.fog = false; })));

  const text = (s, x, y, size, o = {}) =>
    stage.drawText(s, x, y, { size, weight: 800, family: FONT, color: cfg.ink, letterSpacing: -size * 0.02, maxWidth: 1080 - 2 * X, ...o });

  function panel(scene, shot, t) {
    const u = t - shot.start;
    let y = TOP;
    scene.title.forEach((row, i) => {
      const k = ease(u, 0.05 + i * 0.08, 0.4);
      y += scene.size * (i ? 1.0 : 0.76);
      text(row, X, y + (1 - k) * 36, scene.size, { weight: 900, letterSpacing: -scene.size * 0.028, alpha: k });
    });
    if (scene.sub) { y += 84; text(scene.sub, X, y, 44, { weight: 600, color: cfg.soft, letterSpacing: -0.5, alpha: ease(u, 0.3, 0.4) }); }
    y += 26;
    for (const r of scene.rows ?? []) {
      const k = ease(t, shot.lines[r.line].start + (r.delay ?? 0) - 0.05, 0.35);
      y += 74;
      ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = cfg.grid; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X, y - 52); ctx.lineTo(1080 - X, y - 52); ctx.stroke(); ctx.restore();
      text(r.label, X, y, 42, { weight: 600, color: cfg.soft, letterSpacing: -0.4, alpha: k, maxWidth: 560 });
      text(r.value, 1080 - X, y, 50, { align: "right", alpha: k, maxWidth: 520 });
    }
    if (scene.source) text(scene.source, 540, 1536, 32, { weight: 600, letterSpacing: 0, align: "center", color: cfg.soft, maxWidth: 820, alpha: ease(u, 0.4, 0.4) });
  }

  stage.start((t0) => {
    const t = cover ? shots[0].end - 0.5 : t0;
    let i = shots.findIndex((s) => t < s.end);
    if (i < 0) i = shots.length - 1;
    const scene = cfg.scenes[i], u = t - shots[i].start;
    groups.forEach((g, j) => (g.visible = j === scene.group));
    world.camera.clearViewOffset();
    world.camera.zoom = scene.zoom ?? 0.7;
    scene.move(u, shots[i].end - shots[i].start, world);
    world.camera.setViewOffset(1080, 1920, 0, scene.shift ?? 0, 1080, 1920);
    world.renderToStage(surface, { bgTop: cfg.bg[0], bgBottom: cfg.bg[1] });
    if (cover) panel(cfg.cover, { start: -9, lines: [] }, t);
    else if (withText) { panel(scene, shots[i], t); captions(stage, shots, cfg, t); }
  });
}
