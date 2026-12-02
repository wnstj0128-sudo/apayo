import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  channel: "msedge",
  args: [
    "--enable-webgl",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 1040 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
await page.goto(process.env.APAYO_TEST_URL ?? "http://127.0.0.1:3000", {
  waitUntil: "networkidle",
});
await page.locator("canvas").waitFor();
await expect(page.locator(".body-stage")).toHaveAttribute(
  "data-model-state",
  "ready",
);
await page.waitForTimeout(400);
await page.screenshot({
  path: "artifacts/apayo-v0.2-desktop.png",
  fullPage: true,
});
console.log(
  JSON.stringify(
    {
      errors,
      overflow: await page.evaluate(() => ({
        width: innerWidth,
        document: document.documentElement.scrollWidth,
      })),
      canvas: await page.locator("canvas").boundingBox(),
    },
    null,
    2,
  ),
);
await page.setViewportSize({ width: 390, height: 844 });
await expect(page.locator(".body-stage")).toHaveAttribute(
  "data-quality",
  "low",
);
await expect(page.locator(".body-stage")).toHaveAttribute(
  "data-model-state",
  "ready",
);
await page.waitForTimeout(400);
await page.screenshot({
  path: "artifacts/apayo-v0.2-mobile.png",
  fullPage: true,
});
console.log(
  "mobile",
  await page.evaluate(() => ({
    width: innerWidth,
    document: document.documentElement.scrollWidth,
  })),
);
await browser.close();
if (errors.length) process.exitCode = 1;
