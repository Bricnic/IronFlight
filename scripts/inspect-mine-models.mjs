import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("artifacts/mines", { recursive: true });
const browser = await chromium.launch({
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage();
  await page.route("**/mines-qa", (r) =>
    r.fulfill({ contentType: "text/html", body: "<body></body>" }),
  );
  await page.goto("http://127.0.0.1:5193/mines-qa");
  const sheet = await page.evaluate(async () => {
    const T = await import("/node_modules/three/build/three.module.js");
    const { mineModel } = await import("/src/mine-models.ts");
    const { mineKinds } = await import("/src/custom-level.ts");
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setSize(236, 156);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(37, 236 / 156, 0.05, 280);
    const lamp = new T.DirectionalLight(0xffd6aa, 3.7);
    lamp.position.set(5, 12, -7);
    scene.background = new T.Color(0x253045);
    scene.add(lamp, new T.HemisphereLight(0xfffbea, 0x858ccf, 2.1));
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d");
    const kinds = [...mineKinds, "millipede"];
    canvas.width = 236 * 8;
    canvas.height = 156 * kinds.length;
    const triangles = {};
    const meshes = kinds.map((k) => mineModel(k));
    await new Promise((r) => setTimeout(r, 1100));
    for (const [j, g] of meshes.entries()) {
      const bounds = new T.Box3().setFromObject(g),
        center = bounds.getCenter(new T.Vector3()),
        r = bounds.getSize(new T.Vector3()).length() * 1.55;
      scene.add(g);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * i) / 4;
        camera.position
          .set(Math.sin(a), i === 6 ? 1.8 : i === 3 ? -0.77 : 0.3, -Math.cos(a))
          .normalize()
          .multiplyScalar(r)
          .add(center);
        camera.lookAt(center);
        renderer.render(scene, camera);
        triangles[kinds[j]] = renderer.info.render.triangles;
        ctx.drawImage(renderer.domElement, 236 * i, 156 * j);
      }
      scene.remove(g);
    }
    return { triangles, url: canvas.toDataURL("image/png") };
  });
  console.log(sheet.triangles);
  await writeFile(
    "artifacts/mines/models.png",
    Buffer.from(sheet.url.split(",")[1], "base64"),
  );
} finally {
  await browser.close();
}
