// node projects/stock-reels/render.mjs <reel> <outDir> [clean]: mix audio, render frames, encode the MP4 and cover.
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import { startStaticServer, REPO_ROOT } from "../../core/render/server.mjs";
import { launchHeadlessBrowser } from "../../core/render/browser.mjs";
const [reel, out, variant = ""] = process.argv.slice(2), name = variant ? `${reel}-${variant}` : reel, dir = `${REPO_ROOT}/projects/stock-reels/${reel}`, FPS = 30;
fs.mkdirSync(out, { recursive: true });
const { duration } = JSON.parse(fs.readFileSync(`${dir}/timeline.json`));
const srv = await startStaticServer({ rootDir: REPO_ROOT }), b = await launchHeadlessBrowser();
const open = async (q = "") => {
  const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
  p.on("pageerror", (e) => { console.error(reel, e.message); process.exit(1); });
  await p.goto(`${srv.baseUrl}/projects/stock-reels/${reel}/index.html?aspect=9:16&capture=1${q}`);
  await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  return p;
};
const page = await open(variant === "clean" ? "&text=0" : "");
const meta = await page.evaluate(() => ({ events: window.EV, bgm: window.EXPLAINER_META.bgm }));
if (!meta.events) throw new Error("no sound events exposed");
fs.writeFileSync(`${out}/${name}_events.json`, JSON.stringify(meta.events));
execFileSync("python3", ["projects/stock-reels/mix.py", "--duration", duration, "--bgm", meta.bgm || "minimal_pad", "--bgm-gain", "0.16", "--events-json", `${out}/${name}_events.json`, "--voice", `${dir}/voice.wav`, "--voice-offset", "0", "--out", `${out}/${name}.wav`].map(String), { cwd: REPO_ROOT, stdio: "inherit" });
const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", FPS, "-c:v", "mjpeg", "-i", "-", "-i", `${out}/${name}.wav`, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", duration, "-movflags", "+faststart", `${out}/${name}.mp4`].map(String), { stdio: ["pipe", "inherit", "inherit"] });
const N = Math.round(duration * FPS);
for (let i = 0; i < N; i++) {
  await page.evaluate((x) => window.seekTo(x), i / FPS);
  const buf = await page.screenshot({ type: "jpeg", quality: 95 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  if (i % 300 === 0) console.log(reel, i, "/", N);
}
ff.stdin.end();
const code = await new Promise((r) => ff.on("close", r));
const c = await open("&cover=1"); await c.evaluate(() => window.seekTo(1));
await c.screenshot({ path: `${out}/${name}_cover.jpg`, type: "jpeg", quality: 94 });
await b.close(); await srv.close(); process.exit(code);
