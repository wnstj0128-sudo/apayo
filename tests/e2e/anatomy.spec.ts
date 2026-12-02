import { test, expect } from "@playwright/test";
test("four real layers lazy load and preserve independent surface and anatomy selection", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".glb")) requests.push(r.url());
  });
  await page.goto("/?anatomyDebug=true");
  const stage = page.locator(".body-stage");
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  expect(requests.every((u) => u.includes("/skin/"))).toBe(true);
  await page
    .getByRole("textbox", { name: "신체 부위 검색" })
    .fill("오른쪽 어깨");
  await page.getByRole("button", { name: "오른쪽 어깨", exact: true }).click();
  for (const [layer, label, query] of [
    ["muscle", "근육", "오른쪽 삼각근 앞부분"],
    ["skeleton", "골격", "L4"],
    ["organs", "장기", "충수"],
  ]) {
    await page.getByRole("radio", { name: `${label} 레이어` }).check();
    await expect(stage).toHaveAttribute("data-layer", layer);
    await expect(stage).toHaveAttribute("data-model-state", "ready");
    await page.getByRole("textbox", { name: "신체 부위 검색" }).fill(query);
    const result = page.locator(".search-results").getByRole("button", {
      name: layer === "skeleton" ? /L4 요추/ : new RegExp(query),
    });
    await expect(result).toHaveCount(1);
    await result.click();
    await expect(
      page.getByRole("button", {
        name: `${layer === "skeleton" ? "L4 요추" : query} 선택 해제`,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "오른쪽 어깨 선택 해제" }),
    ).toBeVisible();
    await page.screenshot({
      path: `artifacts/v03-desktop-${layer}.png`,
      fullPage: true,
      animations: "disabled",
    });
  }
  await expect(page.locator(".selected-chip")).toHaveCount(4);
  expect(requests.some((u) => u.includes("/organs/"))).toBe(true);
  await page.getByRole("radio", { name: "피부 레이어" }).check();
  await expect(stage).toHaveAttribute("data-model-state", "ready");
});
test("male/female and three LODs retain canvas and back view", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  const stage = page.locator(".body-stage");
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page
    .locator("canvas")
    .evaluate((c) => c.setAttribute("data-instance", "original"));
  await page.getByRole("button", { name: "뒷면", exact: true }).click();
  for (const gender of ["여성", "남성"]) {
    await page.getByRole("button", { name: gender, exact: true }).click();
    for (const quality of ["low", "medium", "high"]) {
      await page
        .getByRole("combobox", { name: "모델 품질" })
        .selectOption(quality);
      await expect(stage).toHaveAttribute("data-model-state", "ready");
      await expect(page.locator("canvas")).toHaveAttribute(
        "data-instance",
        "original",
      );
      await expect(
        page.getByRole("button", { name: "뒷면", exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
    }
  }
  expect(errors).toEqual([]);
});
test("failed internal layer retains interactive skin and can retry", async ({
  page,
}) => {
  await page.goto("/");
  const stage = page.locator(".body-stage");
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page.route("**/male/muscle/*.glb", (r) => r.abort());
  await page.getByRole("radio", { name: "근육 레이어" }).check();
  await expect(stage).toHaveAttribute("data-model-state", "fallback");
  await expect(stage).toHaveAttribute("data-displayed-layer", "skin");
  await expect(page.locator(".anatomy-error")).toContainText(
    "근육 모델을 불러오지 못했습니다.",
  );
  await page.unroute("**/male/muscle/*.glb");
  await page
    .getByRole("button", { name: "다시 불러오기", exact: true })
    .click();
  await expect(stage).toHaveAttribute("data-model-state", "ready");
});
test("actual anatomy raycasting selects a bone without replacing its base colour", async ({
  page,
}) => {
  await page.goto("/?anatomyDebug=true");
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  await page.getByRole("radio", { name: "골격 레이어" }).check();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  const hit = await page.evaluate(() => {
    const d = window.__APAYO_ANATOMY__!;
    const p = d.project("BONE_CLAVICLE_RIGHT")!;
    return { ...p, ...d.pick(p.x, p.y) };
  });
  expect(hit.id).toMatch(/^BONE_/);
  expect(hit.color).toBeTruthy();
  await page.mouse.click(hit.x, hit.y);
  await expect(page.locator(".selected-chip")).toHaveCount(1);
  const after = await page.evaluate(
    (p) => window.__APAYO_ANATOMY__!.pick(p.x, p.y),
    hit,
  );
  expect(after.color).toBe(hit.color);
  await page.mouse.click(hit.x, hit.y);
  await expect(page.locator(".selected-chip")).toHaveCount(0);
});
test("female and mobile internal layers load their actual partial datasets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const stage = page.locator(".body-stage");
  await expect(stage).toHaveAttribute("data-model-state", "ready");
  await page.getByRole("button", { name: "여성", exact: true }).click();
  for (const label of ["근육", "골격", "장기"]) {
    await page.getByRole("radio", { name: `${label} 레이어` }).check();
    await expect(stage).toHaveAttribute("data-model-state", "ready");
    await expect(stage).toHaveAttribute("data-quality", "low");
  }
  await page.locator(".body-stage").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "artifacts/v03-mobile-female-organs.png",
    fullPage: true,
    animations: "disabled",
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("without WebGL, loading ends and accessible surface search remains available", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).includes("webgl")) return null;
      return original.apply(this, args);
    } as typeof original;
  });
  await page.goto("/");
  await expect(page.locator(".canvas-fallback")).toBeVisible();
  await expect(page.locator(".model-loading-overlay")).toBeHidden();
  await page.getByRole("textbox", { name: "신체 부위 검색" }).fill("왼쪽 무릎");
  await page.getByRole("button", { name: "왼쪽 무릎", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "왼쪽 무릎 선택 해제" }),
  ).toBeVisible();
});
