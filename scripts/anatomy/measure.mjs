import { chromium } from "@playwright/test";
import { writeFile, mkdir } from "node:fs/promises";
const origin = process.env.APAYO_TEST_URL ?? "http://127.0.0.1:3004";
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--enable-webgl"],
});
const results = [];
await mkdir("artifacts", { recursive: true });
for (const [device, width, height] of [
  ["desktop", 1440, 1040],
  ["mobile-viewport", 390, 844],
]) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: width < 500,
    isMobile: width < 500,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const start = performance.now();
  await page.goto(origin + "/?anatomyDebug=true");
  await page
    .locator(".body-stage[data-model-state=ready]")
    .waitFor({ timeout: 120000 });
  const initialMs = performance.now() - start;
  const environment = await page.evaluate(() => {
    const canvas = document.querySelector("canvas"),
      gl = canvas.getContext("webgl2"),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      userAgent: navigator.userAgent,
      renderer: ext
        ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER),
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
      hardwareConcurrency: navigator.hardwareConcurrency,
    };
  });
  for (const [layer, label] of [
    ["skin", "피부"],
    ["muscle", "근육"],
    ["skeleton", "골격"],
    ["organs", "장기"],
  ]) {
    const loadStart = performance.now();
    if (layer !== "skin")
      await page.getByRole("radio", { name: label + " 레이어" }).check();
    await page
      .locator(`.body-stage[data-layer=${layer}][data-model-state=ready]`)
      .waitFor({ timeout: 120000 });
    const loadMs = layer === "skin" ? initialMs : performance.now() - loadStart;
    await page.locator(".body-stage").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "시점 초기화" }).click();
    await page.locator(".body-stage").scrollIntoViewIfNeeded();
    const box = await page.locator("canvas").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.evaluate(() => window.__APAYO_ANATOMY__.reset());
    await page.mouse.down();
    const dragStart = performance.now();
    let step = 0;
    while (performance.now() - dragStart < 3500) {
      await page.mouse.move(
        box.x + box.width / 2 + Math.sin(step / 12) * 75,
        box.y + box.height / 2 + Math.cos(step / 15) * 20,
      );
      step++;
      await page.waitForTimeout(16);
    }
    await page.mouse.up();
    const metrics = await page.evaluate(() => {
      const t = window.__APAYO_ANATOMY__;
      const c = document.querySelector("canvas").getBoundingClientRect();
      for (let y = 0; y < 10; y++)
        for (let x = 0; x < 10; x++)
          t.pick(
            c.x + c.width * (0.3 + x * 0.04),
            c.y + c.height * (0.12 + y * 0.07),
          );
      const resources = performance
        .getEntriesByType("resource")
        .filter((r) => r.name.endsWith(".glb"))
        .map((r) => ({
          url: r.name,
          durationMs: r.duration,
          transferBytes: r.transferSize,
        }));
      return {
        fps: t.fps,
        frameTimes: t.frameTimes,
        drawCalls: t.drawCalls,
        triangles: t.triangles,
        geometries: t.geometries,
        textures: t.textures,
        raycastMs: t.raycastMs,
        jsHeapBytes: performance.memory?.usedJSHeapSize,
        resources,
      };
    });
    results.push({
      device,
      layer,
      lod: await page.locator(".body-stage").getAttribute("data-quality"),
      initialMs,
      loadMs,
      environment,
      metrics,
      errors: [...errors],
    });
    await page.getByRole("button", { name: "시점 초기화" }).click();
    await page.locator(".body-stage").scrollIntoViewIfNeeded();
    await page
      .locator(".anatomy-debug")
      .evaluate((e) => (e.style.display = "none"));
    await page.waitForTimeout(350);
    await page.screenshot({
      path: `artifacts/v03-${device}-${layer}.png`,
      fullPage: true,
    });
    console.log(
      device,
      layer,
      loadMs.toFixed(0) + "ms",
      metrics.fps.toFixed(1) + "fps",
      environment.renderer,
    );
  }
  await context.close();
}
await browser.close();
await writeFile(
  "docs/anatomy-performance.json",
  JSON.stringify(
    {
      measuredAt: new Date().toISOString(),
      origin,
      method:
        "Headless Edge, hardware/default ANGLE, localhost cold page cache, continuous mouse drag for 3.5s per layer; mobile viewport is not a physical mobile device.",
      results,
    },
    null,
    2,
  ),
);
const lines = [
  "# APAYO v0.3 Anatomy performance",
  "",
  "Measured on this Windows machine in headless Edge. Localhost, no network throttling. Desktop and mobile viewport measurements are not representative of every GPU or a physical phone. FPS samples are taken during continuous drag, not idle demand rendering. JS heap is NOT total process/GPU memory.",
  "",
  "| Viewport | LOD | Layer | Ready ms | FPS | Draw calls | Triangles | JS heap MiB | Pick p95 ms |",
  "|---|---|---|---:|---:|---:|---:|---:|---:|",
];
for (const r of results) {
  const picks = [...r.metrics.raycastMs].sort((a, b) => a - b);
  lines.push(
    `| ${r.device} | ${r.lod} | ${r.layer} | ${r.loadMs.toFixed(0)} | ${r.metrics.fps.toFixed(1)} | ${r.metrics.drawCalls} | ${r.metrics.triangles} | ${(r.metrics.jsHeapBytes / 1048576).toFixed(1)} | ${picks[Math.floor(picks.length * 0.95)].toFixed(2)} |`,
  );
}
lines.push(
  "",
  ...results
    .filter((r) => r.layer === "skin")
    .map(
      (r) =>
        `- ${r.device}: FCP ${r.environment.fcp?.toFixed(0)} ms, initial skin ready ${r.initialMs.toFixed(0)} ms, renderer ${r.environment.renderer}.`,
    ),
  "",
  "The raw JSON includes per-file ResourceTiming (network/read duration), frame samples, pick samples and errors. Ready time includes decode, BVH construction and React mounting. Cached files remain in the browser/useGLTF cache; immutable hashed URLs prevent stale content. GPU allocation sizes and physical mobile thermal behaviour were not measured. No claim of guaranteed 50–60/30 FPS across devices.",
  "",
  "First navigation requests skin only; subsequent layers are lazy loaded. Per-layer files are under 9 MiB, so anatomical chunks and idle preloading were not added. All major source objects retain separate draw/pick identity. BVH uses CENTER construction and first-hit per mesh. Frustum culling and demand rendering are enabled. Desktop HIGH, tablet MEDIUM, mobile/data-saving LOW; user can override.",
);
await writeFile("docs/anatomy-performance.md", lines.join("\n") + "\n");
