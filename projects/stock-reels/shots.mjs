// Quick stills: node shots.mjs <reel> <outDir> <t,t,...|cover>
import { startStaticServer, REPO_ROOT } from "../../core/render/server.mjs";
import { launchHeadlessBrowser } from "../../core/render/browser.mjs";
const [reel, out, times] = process.argv.slice(2);
const srv = await startStaticServer({ rootDir: REPO_ROOT }), b = await launchHeadlessBrowser();
const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage();
p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text()));
const cover = times === "cover";
await p.goto(`${srv.baseUrl}/projects/stock-reels/${reel}/index.html?aspect=9:16&capture=1${cover ? "&cover=1" : ""}`);
await p.waitForFunction(() => window.READY === true, null, { timeout: 40000 });
for (const t of cover ? [1] : times.split(",").map(Number)) {
  const t0 = Date.now();
  await p.evaluate((x) => window.seekTo(x), t);
  await p.screenshot({ path: `${out}/${reel}_${cover ? "cover" : t.toFixed(1)}.png` });
  console.log(reel, t, Date.now() - t0, "ms");
}
await b.close(); await srv.close(); process.exit(0);
