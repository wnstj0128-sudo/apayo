import { expect, test, type Page } from "@playwright/test";
async function ready(page: Page) {
  await page.goto("/?anatomyDebug=true");
  await page.locator("canvas").waitFor();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
}
async function clickBody(page: Page, point: [number, number, number]) {
  const position = await page.evaluate(
    (point) => window.__APAYO_ANATOMY__!.projectPoint(point),
    point,
  );
  await page.mouse.click(position.x, position.y);
}
async function searchSelect(page: Page, label: string) {
  await page.getByRole("textbox", { name: "신체 부위 검색" }).fill(label);
  await page.getByRole("button", { name: label, exact: true }).click();
}
async function answerQuestions(page: Page, severe = false) {
  for (const [id, value] of [
    ["pain", severe ? "7~10 · 심함" : "4~6 · 중간"],
    ["onset", "1~3일"],
    ["vomiting", "아니오"],
    ["fever", "예"],
    ["movement", "예"],
  ]) {
    await page.locator(`input[name="${id}"][value="${value}"]`).check();
  }
  for (const id of [
    "diarrhea",
    "urinary",
    "breastChange",
    "lightSensitivity",
  ]) {
    const answer = page.locator(`input[name="${id}"][value="아니오"]`);
    if (await answer.count()) await answer.check();
  }
}
test("real WebGL picking, multi-select, removal, gender and view controls", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await ready(page);
  await expect(
    page.getByRole("button", { name: "증상 확인하기" }),
  ).toBeDisabled();
  await clickBody(page, [0, 1.72, 0.1]);
  await expect(
    page.getByRole("button", { name: "머리 선택 해제" }),
  ).toBeVisible();
  await clickBody(page, [-0.21, 1.43, 0.04]);
  await expect(
    page.getByRole("button", { name: "오른쪽 어깨 선택 해제" }),
  ).toBeVisible();
  await page.screenshot({
    path: "artifacts/desktop-selected.png",
    fullPage: true,
    animations: "disabled",
  });
  await clickBody(page, [0, 1.72, 0.1]);
  await expect(
    page.getByRole("button", { name: "머리 선택 해제" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "여성", exact: true }).click();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  await expect(
    page.getByRole("button", { name: "오른쪽 어깨 선택 해제" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "뒷면", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "뒷면", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await clickBody(page, [0, 1.28, -0.1]);
  await expect(
    page.getByRole("button", { name: "등 선택 해제", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "artifacts/female-back.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "확대", exact: true }).click();
  await page.getByRole("button", { name: "축소", exact: true }).click();
  await page.getByRole("button", { name: "시점 초기화" }).click();
  await expect(
    page.getByRole("button", { name: "앞면", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const canvas = page.locator("canvas"),
    box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 100,
    box.y + box.height / 2 + 25,
    { steps: 8 },
  );
  await page.mouse.up();
  await expect(page.locator(".selected-chip")).toHaveCount(2);
  await page.getByRole("button", { name: "전체 해제" }).click();
  await expect(page.locator(".selected-chip")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("symptoms → questionnaire → red flags → sourced input-based result and edit retention", async ({
  page,
}) => {
  await ready(page);
  await searchSelect(page, "오른쪽 하복부");
  await page
    .getByRole("textbox", { name: "어떤 느낌으로 아픈가요?" })
    .fill("어제부터 오른쪽 아랫배가 찌르듯이 아파요.");
  await page.getByRole("button", { name: "찌르는 듯함", exact: true }).click();
  await page.getByRole("button", { name: "증상 확인하기" }).click();
  await expect(
    page.getByRole("button", { name: "위험 신호 확인", exact: true }),
  ).toBeDisabled();
  await answerQuestions(page);
  await page
    .getByRole("button", { name: "위험 신호 확인", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "증상 분석 결과 보기" }),
  ).toBeDisabled();
  await page
    .getByRole("checkbox", { name: "위 증상에 해당하지 않아요" })
    .check();
  await page.getByRole("button", { name: "증상 분석 결과 보기" }).click();
  await expect(
    page.getByRole("heading", {
      name: "충수염 등 오른쪽 하복부 통증 원인",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator(".disease-card").first()).toContainText(
    "오늘 진료 권장",
  );
  await expect(
    page.locator(".disease-card").first().locator(".matching-features"),
  ).toContainText("발열");
  await expect(page.getByRole("alert", { name: "위험 신호 경고" })).toHaveCount(
    0,
  );
  await page.screenshot({
    path: "artifacts/results.png",
    fullPage: true,
    animations: "disabled",
  });
  await expect(
    page.getByRole("link", { name: "NHS · Appendicitis" }),
  ).toHaveAttribute("href", "https://www.nhs.uk/conditions/appendicitis/");
  await page.getByRole("button", { name: "입력 수정" }).click();
  await expect(
    page.getByRole("textbox", { name: "어떤 느낌으로 아픈가요?" }),
  ).toHaveValue("어제부터 오른쪽 아랫배가 찌르듯이 아파요.");
  await expect(
    page.getByRole("button", { name: "오른쪽 하복부 선택 해제" }),
  ).toBeVisible();
});
test("urgent warning is immediate and persists in results; none is exclusive", async ({
  page,
}) => {
  await ready(page);
  await searchSelect(page, "가슴");
  await page.getByRole("button", { name: "욱신거림", exact: true }).click();
  await page.getByRole("button", { name: "증상 확인하기" }).click();
  await answerQuestions(page, true);
  await page
    .getByRole("button", { name: "위험 신호 확인", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "위 증상에 해당하지 않아요" })
    .check();
  await expect(
    page.getByRole("alert", { name: "위험 신호 경고" }),
  ).toContainText("심한 통증 응답");
  await page.getByRole("checkbox", { name: "심한 흉통", exact: true }).check();
  await expect(
    page.getByRole("checkbox", { name: "위 증상에 해당하지 않아요" }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("alert", { name: "위험 신호 경고" }),
  ).toContainText("심한 흉통");
  await page.getByRole("button", { name: "증상 분석 결과 보기" }).click();
  await expect(
    page.getByRole("alert", { name: "위험 신호 경고" }),
  ).toContainText("119");
  await expect(
    page.getByRole("heading", { name: "지금 응급 평가가 필요합니다" }),
  ).toBeVisible();
  await expect(page.locator(".disease-card")).toHaveCount(0);
  await page.screenshot({
    path: "artifacts/red-flag.png",
    fullPage: true,
    animations: "disabled",
  });
});
test("layers, opacity and keyboard-search selection work without canvas selection", async ({
  page,
}) => {
  await ready(page);
  const slider = page.getByRole("slider", { name: "피부 불투명도" });
  await slider.fill("50");
  await expect(slider).toHaveValue("50");
  await page.getByRole("textbox", { name: "신체 부위 검색" }).fill("왼쪽 무릎");
  const option = page.getByRole("button", { name: "왼쪽 무릎", exact: true });
  await option.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "왼쪽 무릎 선택 해제" }),
  ).toBeVisible();
  await page.getByRole("radio", { name: "근육 레이어" }).check();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  await page.getByRole("radio", { name: "피부 레이어" }).check();
  await expect(slider).toHaveValue("50");
  await expect(
    page.getByRole("button", { name: "왼쪽 무릎 선택 해제" }),
  ).toBeVisible();
});
test("desktop, tablet and mobile have a usable canvas and no horizontal overflow", async ({
  page,
}) => {
  await ready(page);
  for (const width of [1920, 1440, 1024, 820, 768, 700, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".body-stage")).toHaveAttribute(
      "data-model-state",
      "ready",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const canvas = (await page.locator("canvas").boundingBox())!;
    expect(canvas.height).toBeGreaterThan(350);
    expect(canvas.width).toBeGreaterThan(200);
    if (width === 390) {
      const panel = (await page.locator(".settings-column").boundingBox())!;
      expect(canvas.y).toBeLessThan(panel.y);
      await page.screenshot({
        path: "artifacts/mobile.png",
        fullPage: true,
        animations: "disabled",
      });
    }
    if (width === 820)
      await page.screenshot({
        path: "artifacts/tablet.png",
        fullPage: true,
        animations: "disabled",
      });
  }
});
test("mobile touch supports body picking and touch rotation", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await ready(page);
  const canvas = page.locator("canvas"),
    box = (await canvas.boundingBox())!;
  const head = await page.evaluate(() =>
    window.__APAYO_ANATOMY__!.projectPoint([0, 1.72, 0.1]),
  );
  await page.touchscreen.tap(head.x, head.y);
  await expect(page.locator(".selected-chip")).toHaveCount(1);
  const client = await context.newCDPSession(page);
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: x + 65, y: y + 30 }],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.locator(".selected-chip")).toHaveCount(1);
  await context.close();
});
test("failed model requests show recovery UI while body search remains usable", async ({
  page,
}) => {
  await page.route("**/models/**/*.glb", (route) => route.abort());
  await page.goto("/?anatomyDebug=true");
  await expect(
    page.getByText("피부 모델을 불러오지 못했습니다."),
  ).toBeVisible();
  await searchSelect(page, "오른쪽 어깨");
  await expect(
    page.getByRole("button", { name: "오른쪽 어깨 선택 해제" }),
  ).toBeVisible();
  await page.unroute("**/models/**/*.glb");
  await page.getByRole("button", { name: "다시 불러오기" }).click();
  await page.locator("canvas").waitFor();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  await clickBody(page, [0, 1.72, 0.1]);
  await expect(
    page.getByRole("button", { name: "머리 선택 해제" }),
  ).toBeVisible();
});
