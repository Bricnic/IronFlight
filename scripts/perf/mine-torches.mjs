// Start Vite on PERF_PORT (default 5193), then run:
// node scripts/perf/mine-torches.mjs low before
// Play the same camera path twice. Force GPU completion to expose shader
// stalls rather than measuring only how fast the browser queues commands.
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const [tier = "low", label = "current"] = process.argv.slice(2);
const base = "http://127.0.0.1:" + (process.env.PERF_PORT || 5193);
const file = "artifacts/mines/torch-" + tier + "-" + label;
await mkdir("artifacts/mines", { recursive: true });
const browser = await chromium.launch({
  channel: "chromium",
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=default",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.on("pageerror", (e) => console.error(e.message));
  await page.route("**/torch-qa", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0"><div id="viewport" style="height:100vh"></div></body>',
    }),
  );
  await page.goto(base + "/torch-qa");
  const gpu = await page.evaluate(async (tier) => {
    localStorage.setItem(
      "iron-flight-settings-v1",
      JSON.stringify({ video: tier }),
    );
    const { Simulation, initPhysics } = await import("/src/simulation.ts");
    const { GameView } = await import("/src/view.ts");
    const { officialFileTracks } = await import("/src/official-levels.ts");
    const { registerCustomTrack } = await import("/src/custom-level.ts");
    await initPhysics();
    const track = officialFileTracks.find((x) => x.name === "Gilded Fault");
    registerCustomTrack(track);
    const sim = new Simulation();
    const view = new GameView(document.querySelector("#viewport"), sim);
    sim.startTrack(track.id);
    sim.run(0.6);
    view.applyQuality(tier);
    const renderer = view.renderer,
      gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const torches = track.custom.prefabs.filter((p) => p.kind === "mine-torch");
    const path = [];
    for (let i = 0; i < 80; i += 2) {
      const a = torches[i],
        b = torches[i + 1];
      path.push({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2 - 2,
        z: (a.z + b.z) / 2,
        yaw: a.yaw - Math.PI / 2,
      });
    }
    const pixel = new Uint8Array(4);
    const finish = () =>
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const render = (i) => {
      const k = Math.floor(i / 4),
        a = path[k],
        b = path[k + 1],
        f = i / 4 - k;
      const pos = {
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
        z: a.z + (b.z - a.z) * f,
      };
      const yaw = a.yaw + (b.yaw - a.yaw) * f;
      sim.body.setTranslation(pos, true);
      sim.body.setRotation(
        { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
        true,
      );
      sim.previousPosition.copy(pos);
      sim.previousRotation.copy(sim.body.rotation());
      view.render(true);
    };
    let links = 0;
    const link = gl.linkProgram.bind(gl);
    gl.linkProgram = (program) => {
      links++;
      link(program);
    };
    window.sample = (i) => {
      const old = links,
        t0 = performance.now();
      render(i);
      const cpu = performance.now() - t0;
      finish();
      const ms = performance.now() - t0;
      let count = 0;
      view.scene.traverseVisible((o) => {
        if (o.isPointLight) count++;
      });
      return {
        i,
        ms,
        cpu,
        links: links - old,
        points: count,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      };
    };
    window.sample(5);
    return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  }, tier);
  console.log(tier, gpu);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    window.sample(5);
    window.sample(5);
  });
  const passes = [];
  for (let pass = 0; pass < 2; pass++) {
    const frames = await page.evaluate(
      (n) => Array.from({ length: n }, (_, i) => window.sample(i + 5)),
      Number(process.env.TORCH_FRAMES || 144),
    );
    const median = (key, q = 0.5) =>
      +frames
        .map((f) => f[key])
        .sort((a, b) => a - b)
        [Math.floor((frames.length - 1) * q)].toFixed(2);
    const summary = {
      frames: frames.length,
      lights: [...new Set(frames.map((f) => f.points))],
      links: frames.reduce((n, f) => n + f.links, 0),
      p50: median("ms"),
      p95: median("ms", 0.95),
      worst: median("ms", 1),
      cpu: median("cpu"),
      draws: median("calls"),
      triangles: median("triangles"),
    };
    console.log(
      pass,
      JSON.stringify(summary),
      JSON.stringify(
        frames
          .filter((f) => f.links)
          .map(({ i, links, points, ms }) => [i, links, points, Math.round(ms)])
          .slice(0, 15),
      ),
    );
    passes.push({ summary, frames });
  }
  await writeFile(
    file + ".json",
    JSON.stringify({ tier, gpu, passes }, null, 2),
  );
  await page.evaluate(() => window.sample(20));
  await page.screenshot({ path: file + ".png" });
} finally {
  await browser.close();
}
