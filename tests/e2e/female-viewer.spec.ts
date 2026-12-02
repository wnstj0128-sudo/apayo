import { test, expect } from "@playwright/test";

test("female skin, skeleton and organs fit the viewport on desktop and mobile after repeated changes", async ({
  page,
}) => {
  await page.goto("/?anatomyDebug=true");
  const stage = page.locator(".body-stage");
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page.getByRole("button", { name: "여성", exact: true }).click();
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1040 });
    for (const [layer, top, bottom] of [
      ["skin", "BODY_HEAD", "BODY_RIGHT_FOOT"],
      ["skeleton", "BONE_C1", "BONE_SACRUM"],
      ["organs", "ORGAN_BRAIN", "ORGAN_VAGINA"],
      ["skin", "BODY_HEAD", "BODY_RIGHT_FOOT"],
    ]) {
      await page
        .locator(`input[name="anatomy-layer"][value="${layer}"]`)
        .check();
      await expect(stage).toHaveAttribute("data-model-state", "ready");
      await stage.scrollIntoViewIfNeeded();
      await expect
        .poll(async () =>
          page.evaluate(
            ([top, bottom]) => {
              const canvas = document
                .querySelector("canvas")!
                .getBoundingClientRect();
              const a = window.__APAYO_ANATOMY__!.project(top);
              const b = window.__APAYO_ANATOMY__!.project(bottom);
              if (!a || !b) return false;
              return (
                Math.abs(b.y - a.y) > canvas.height * 0.4 &&
                [a, b].every(
                  (p) =>
                    p.x > canvas.left &&
                    p.x < canvas.right &&
                    p.y > canvas.top + 20 &&
                    p.y < canvas.bottom - 20,
                )
              );
            },
            [top, bottom],
          ),
        )
        .toBe(true);
      await stage.screenshot({
        path: `artifacts/female-fix-${width}-${layer}.png`,
        animations: "disabled",
      });
    }
  }
});

test("a pending previous female layer does not block the active model", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?anatomyDebug=true");
  const stage = page.locator(".body-stage");
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  let intercepted = false;
  await page.route("**/female/skin/*.glb", async (route) => {
    intercepted = true;
    await pending;
    await route.continue();
  });
  try {
    await page.getByRole("button", { name: "여성", exact: true }).click();
    await expect.poll(() => intercepted).toBe(true);
    await page.getByRole("radio", { name: "장기 레이어" }).check();
    await expect
      .poll(() =>
        page.evaluate(
          () => window.__APAYO_ANATOMY__?.project("ORGAN_BRAIN") ?? null,
        ),
      )
      .not.toBeNull();
    await expect(stage).toHaveAttribute("data-model-state", "ready");
    await expect(stage.locator(".model-loading-overlay")).toHaveCount(0);
  } finally {
    release();
  }
});

test("changing a female layer exits isolated view and restores all organs on return", async ({
  page,
}) => {
  await page.goto("/?anatomyDebug=true");
  const stage = page.locator(".body-stage");
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page.getByRole("button", { name: "여성", exact: true }).click();
  await page.getByRole("button", { name: "자궁", exact: true }).click();
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page.getByRole("button", { name: "선택 부위만 확대" }).click();
  await expect(stage).toHaveAttribute("data-isolated", "true");
  await page.getByRole("radio", { name: "피부 레이어" }).check();
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page.getByRole("radio", { name: "골격 레이어" }).check();
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page.getByRole("radio", { name: "장기 레이어" }).check();
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await expect(stage).toHaveAttribute("data-isolated", "false");
  await expect
    .poll(() =>
      page.evaluate(() => window.__APAYO_ANATOMY__?.project("ORGAN_BRAIN")),
    )
    .not.toBeNull();
});
