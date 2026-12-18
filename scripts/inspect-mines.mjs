// Run with Vite on 5193. Renders the real game without menus or a moving clock.
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const dir = "artifacts/mines";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  args: [
    "--enable-webgl",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 300));
  });
  await page.route("**/mines-qa", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0"><div id="viewport" style="width:100vw;height:100vh"></div></body>',
    }),
  );
  await page.goto("http://127.0.0.1:5193/mines-qa");
  await page.evaluate(async () => {
    const { Simulation, initPhysics } = await import("/src/simulation.ts");
    const { GameView } = await import("/src/view.ts");
    const { officialFileTracks } = await import("/src/official-levels.ts");
    const { registerCustomTrack } = await import("/src/custom-level.ts");
    await initPhysics();
    const tracks = officialFileTracks.filter((t) =>
      t.sourceFile.includes("/magical-mines/"),
    );
    for (const t of tracks) registerCustomTrack(t);
    const s = new Simulation();
    const view = new GameView(document.getElementById("viewport"), s);
    Object.assign(window, {
      s,
      view,
      tracks,
      T: await import("/node_modules/three/build/three.module.js"),
    });
  });
  for (const arg of process.argv.slice(2)) {
    const [index, shot = "spawn"] = arg.split(":");
    const id = await page.evaluate(
      ([i, shot]) => {
        const { s, view, tracks, T } = window,
          t = tracks[i];
        const vid = shot.startsWith("brim") ? "brimstone" : "monster-truck";
        if (s.vehicleId !== vid) {
          s.setVehicle(vid);
          view.resetTruck();
        }
        window.__captureFreeze = false;
        s.weather.night = false;
        s.startTrack(t.id);
        s.run(0.6);
        const l = t.custom;
        function place(p, a = 0, dist = 0, offset = 0) {
          s.body.setTranslation(
            {
              x: p.x - Math.sin(a) * dist + Math.cos(a) * offset,
              y: p.y + 2,
              z: p.z - Math.cos(a) * dist - Math.sin(a) * offset,
            },
            true,
          );
          s.body.setRotation(
            new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a),
            true,
          );
          s.previousPosition.copy(s.body.translation());
        }
        s.magicPortals = shot.startsWith("portal");
        if (s.magicPortals) {
          const p = l.prefabs.find(
            (p) =>
              p.kind ===
              (shot === "portal-exit" ? "magic-portal-exit" : "magic-portal"),
          );
          place(p, p.yaw, 22);
          if (s.scripts.nightmare) {
            s.scripts.nightmare.reset();
            s.run(0.03);
          }
        } else if (shot.startsWith("brimskid")) {
          for (let j = 0; j < 225; j++)
            s.step({
              throttle: 1,
              steer: j < 120 ? 0 : j < 172 ? 0.86 : -0.85,
            });
          const points = s.skidStrokes.flatMap((stroke) => stroke.points);
          if (!points.length) throw Error("No skid marks");
          const center = points
            .reduce((o, p) => o.add(p), new T.Vector3())
            .divideScalar(points.length);
          s.time += Number(shot.slice(8));
          window.__captureFreeze = true;
          view.camera.position.copy(center).add(new T.Vector3(2, 21, -8));
          view.camera.lookAt(center);
        } else if (shot.startsWith("brim")) {
          for (let j = 0; j < (shot === "brimturn" ? 255 : 155); j++) {
            s.step({
              throttle: 1,
              steer:
                j > 123 ? (shot === "brimturn" ? (j < 190 ? 1 : -1) : 0.62) : 0,
            });
            view.embers.update(
              s,
              new T.Vector3().copy(s.body.translation()),
              new T.Quaternion().copy(s.body.rotation()),
            );
          }
        } else if (shot.startsWith("impact-")) {
          const kind = shot.slice(7);
          const p = l.prefabs.filter((p) => p.kind === kind).at(-1);
          place(p, p.yaw);
          for (
            let i = 0;
            i < 300 && !s.mines.bursts.some((b) => b.kind === kind);
            i++
          )
            s.step();
          if (!s.mines.bursts.some((b) => b.kind === kind))
            throw Error("No impact for " + kind);
          s.run(0.31);
        } else if (shot === "fall") {
          const p = l.solids.find((p) => p.script === "shaft.ts");
          place({ ...p, y: p.y + p.h / 2 - 3 }, p.yaw);
          s.run(1.65);
        } else if (shot === "rim") {
          const p = l.solids.find((p) => p.id === "quarry-1");
          place({ ...p, y: p.y + p.h / 2 + 3 }, p.yaw, 19);
        } else if (shot === "bug" || shot === "breach" || shot === "wall") {
          const p = l.prefabs.find((p) => p.kind === "millipede-wall");
          const road = l.solids
            .filter((r) => r.kind === "road" || r.kind === "ramp")
            .sort(
              (a, b) =>
                Math.hypot(a.x - p.x, a.z - p.z) -
                Math.hypot(b.x - p.x, b.z - p.z),
            )[0];
          place(
            { ...p, y: p.y + 4 },
            road.yaw,
            shot === "wall" ? 30 : 17,
            Math.sin(p.yaw - road.yaw) * 16.44,
          );
          s.run(shot === "wall" ? 0.1 : shot === "breach" ? 0.24 : 0.5);
        } else if (shot.startsWith("star")) {
          const p = l.prefabs.find((p) => p.kind === "gold-star");
          place(
            { ...p, y: p.y - 2 },
            p.yaw,
            shot === "star" ? 21 : 0,
            -(shot === "star" ? 7 : 0),
          );
          // Reacquire the shoulder camera after teleporting down the course.
          if (s.scripts.nightmare) {
            s.scripts.nightmare.reset();
            s.run(0.05);
            if (shot !== "star") s.run(+shot.slice(4));
          }
        } else if (shot.startsWith("train")) {
          const p = l.prefabs.find((p) => p.kind === "mine-train");
          place(p, p.yaw);
          s.run(+shot.slice(5));
        } else if (shot.startsWith("lane")) {
          const p = l.solids.find((p) => p.id === shot);
          place({ ...p, y: p.y + 0.6 }, p.yaw);
        } else if (shot === "jump") {
          const p = l.solids.find(
            (p) => p.id.startsWith("chasm-") && p.kind === "trigger",
          );
          place({ ...p, y: p.y + p.h / 2 }, p.yaw, 35);
        } else if (shot !== "spawn") {
          const p = l.prefabs.find((p) => p.kind === shot);
          place({ ...p, y: p.y + 3 }, p.yaw, 23);
        }
        view.render(true);
        return t.id.slice(7);
      },
      [+index, shot],
    );
    await page.waitForTimeout(shot === "rim" ? 3300 : 900);
    await page.evaluate(() => window.view.render(true));
    await page.screenshot({
      path: dir + "/" + id + "-" + shot + ".png",
      timeout: 60000,
    });
    console.log("Captured", id, shot);
  }
} finally {
  await browser.close();
}
