import { chromium } from "@playwright/test";
import { createServer } from "vite";

// Usage: node scripts/profile-collection.mjs clockwork-observatory
// Samples CPU render submission, including program compilation. Does not
// force synchronous GPU readback or change the simulation's timestep.
const slug = process.argv[2];
if (!slug) throw Error("Provide the collection id as an argument");
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null, open: false },
});
await server.listen();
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
  const page = await browser.newPage({ viewport: { width: 896, height: 504 } });
  page.on("pageerror", (e) => console.log("ERROR", e.message.slice(0, 250)));
  page.on("console", (e) => {
    if (e.type() == "error" || e.text().startsWith("INIT"))
      console.log(e.text().slice(0, 260));
  });
  await page.route("**/lens", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0"><div id="viewport" style="height:100vh"></div></body>',
    }),
  );
  await page.goto(server.resolvedUrls.local[0] + "lens");
  const name = await page.evaluate(async (slug) => {
    const { Simulation, initPhysics } = await import("/src/simulation.ts");
    const { GameView } = await import("/src/view.ts");
    const { officialFileTracks } = await import("/src/official-levels.ts");
    const { registerCustomTrack } = await import("/src/custom-level.ts");
    const { driver } = await import("/tests/journey-driver.ts");
    await initPhysics();
    const tracks = officialFileTracks;
    const sim = new Simulation(),
      view = new GameView(document.querySelector("#viewport"), sim);

    window.measure = async (name, tier) => {
      const t = tracks.find((t) => t.name === name);
      registerCustomTrack(t);
      const { exhibit } = await import("/src/journeys/expeditions.ts");
      const gl = view.renderer.getContext(),
        debug = gl.getExtension("WEBGL_debug_renderer_info");
      const result = {
        name,
        tier,
        renderer: debug
          ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
          : gl.getParameter(gl.RENDERER),
      };
      const ms = () => performance.now();
      view.applyQuality(tier);
      const render = () => {
        const a = ms();
        view.render(true);
        return +(ms() - a).toFixed(2);
      };
      const start = () => {
        const a = ms();
        sim.startTrack(t.id, "easy", 1);
        sim.magicPortals = true;
        view.resetTruck();
        return +(ms() - a).toFixed(2);
      };
      result.setup = start();
      result.first = render();
      await new Promise((done) => setTimeout(done, 240));
      result.restart = start();
      result.redraw = render();
      await new Promise((r) => requestAnimationFrame(r));
      result.settled = render();
      const times = [],
        steps = [],
        inputs = driver(t.custom, true);
      let portal = 0,
        cinema = 0,
        track = 0;
      for (
        let j = 0;
        j < 24000 &&
        sim.status === "driving" &&
        sim.trackRun.status === "running";
        j++
      ) {
        const time = ms();
        sim.step(inputs(sim));
        steps.push(ms() - time);
        if (
          j % 120 === 0 ||
          ((sim.portals.trip || sim.journey.hornets?.feast >= 0) &&
            j % 20 === 0)
        ) {
          const cost = render();
          times.push(cost);
          if (cost > 32)
            (result.spikes ??= []).push([sim.time.toFixed(2), runTag(), cost]);
          function runTag() {
            return sim.journey.hornets?.feast >= 0
              ? "end"
              : sim.portals.trip
                ? "portal"
                : sim.trackRun.checkpoint;
          }
          if (sim.portals.trip) portal = Math.max(portal, cost);
          else if (sim.journey.hornets?.feast >= 0)
            cinema = Math.max(cinema, cost);
          else track = Math.max(track, cost);
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
      const percentile = (arr, p) =>
        +arr.sort((a, b) => a - b)[Math.floor(p * (arr.length - 1))].toFixed(2);
      Object.assign(result, {
        drive: sim.trackRun.status,
        frames: times.length,
        step99: percentile(steps, 0.99),
        p50: percentile(times, 0.5),
        p95: percentile(times, 0.95),
        track,
        portal,
        cinema,
      });
      result.hits = {};
      const stage = exhibit(
        t.custom.prefabs.find((p) => exhibit(p.kind)).kind,
      ).stage;
      for (const kind of stage.kinds) {
        start();
        const r = sim.journey.rigs.find((r) => r.p.kind === kind);
        const p = r.origin.clone();
        p.y += r.pieces[0].pos.y;
        if (kind === stage.kinds[0]) p.y += 1.8;
        sim.body.setTranslation(p, true);
        render();
        const a = ms();
        sim.step({});
        sim.step({});
        const cost = ms() - a;
        result.hits[kind] = [+cost.toFixed(2), render()];
      }
      start();
      render();
      await new Promise((r) => requestAnimationFrame(r));
      let max = 0;
      for (let j = 0; j < 520 && sim.status === "driving"; j++) {
        sim.step({});
        if (j % 20 === 0) {
          const cost = render();
          if (sim.journey.hornets.sting >= 0) max = Math.max(max, cost);
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
      result.attack = max;
      result.caught = sim.status;
      return result;
    };
    const nightmare = tracks.find(
      (t) =>
        t.custom.backgroundTemplate === slug && t.name.endsWith(" Nightmare"),
    );
    if (!nightmare) throw Error("No Nightmare found for " + slug);
    return nightmare.name;
  }, slug);
  for (const tier of ["low", "high"]) {
    const stats = await page.evaluate(
      ([name, tier]) => window.measure(name, tier),
      [name, tier],
    );
    console.log(JSON.stringify(stats));
    if (
      stats.drive !== "completed" ||
      stats.caught !== "wrecked" ||
      !stats.cinema ||
      !stats.portal
    )
      process.exitCode = 1;
  }
} finally {
  await browser.close();
  await server.close();
}
