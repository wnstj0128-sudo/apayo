import { test, expect, type Page } from "@playwright/test";

async function female(page: Page) {
  await page.goto("/?anatomyDebug=true");
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  await page.getByRole("button", { name: "여성", exact: true }).click();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
}
async function answer(page: Page, values: Record<string, string> = {}) {
  const answers = {
    pain: "4~6 · 중간",
    onset: "1~3일",
    vomiting: "아니오",
    fever: "아니오",
    movement: "아니오",
    diarrhea: "아니오",
    urinary: "아니오",
    pregnancy: "아니오",
    period: "생리 때마다 반복돼요",
    vaginalBleeding: "아니오",
    ...values,
  };
  for (const [id, value] of Object.entries(answers)) {
    const input = page.locator(`input[name="${id}"][value="${value}"]`);
    if (await input.count()) await input.check();
  }
}
async function result(page: Page) {
  await page
    .getByRole("button", { name: "위험 신호 확인", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "위 증상에 해당하지 않아요" })
    .check();
  await page.getByRole("button", { name: "증상 분석 결과 보기" }).click();
}

test("female real uterus, ovaries and breast selections render, isolate, and clear when unavailable on male", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await female(page);
  await page.screenshot({
    path: "artifacts/v04-female-skin.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "자궁", exact: true }).click();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  await expect(
    page.getByRole("button", { name: "자궁 선택 해제", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "선택 부위만 확대" }).click();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-isolated",
    "true",
  );
  await expect
    .poll(async () =>
      page.evaluate(() => window.__APAYO_ANATOMY__?.project("ORGAN_UTERUS")),
    )
    .toBeTruthy();
  const point = await page.evaluate(() =>
    window.__APAYO_ANATOMY__!.project("ORGAN_UTERUS")!,
  );
  const hit = await page.evaluate(
    (p) => window.__APAYO_ANATOMY__!.pick(p.x, p.y),
    point,
  );
  expect(hit.id).toBe("ORGAN_UTERUS");
  await page.screenshot({
    path: "artifacts/v04-female-uterus.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.mouse.click(point.x, point.y);
  await expect(
    page.getByRole("button", { name: "자궁 선택 해제", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "왼쪽 난소", exact: true }).click();
  await page.getByRole("button", { name: "왼쪽 유방", exact: true }).click();
  await expect(page.locator(".selected-chip")).toHaveCount(2);
  await page.getByRole("button", { name: "남성", exact: true }).click();
  await expect(page.locator(".selected-chip")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("female organ-only selection produces menstrual guidance; editing symptoms changes the result", async ({
  page,
}) => {
  await female(page);
  await page.getByRole("button", { name: "자궁", exact: true }).click();
  await page
    .getByRole("textbox", { name: "어떤 느낌으로 아픈가요?" })
    .fill("생리 때마다 아랫배가 아파요. 열과 구토는 없어요.");
  await page.getByRole("button", { name: "증상 확인하기" }).click();
  await expect(
    page.getByText("현재 임신 중이거나 임신 가능성이 있나요?", {
      exact: false,
    }),
  ).toBeVisible();
  await answer(page);
  await result(page);
  await expect(
    page.getByRole("heading", { name: "생리통", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "반복되는 생리통·자궁내막증 관련 정보" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "NHS · Period pain" }),
  ).toHaveAttribute("href", "https://www.nhs.uk/symptoms/period-pain/");
  await expect(page.locator(".results-page")).not.toContainText(
    "개발용 예시 데이터",
  );
  await expect(page.locator(".matching-features")).not.toContainText([
    "발열",
    "구토",
  ]);
  await page.screenshot({
    path: "artifacts/v04-period-result.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "입력 수정" }).click();
  await page
    .getByRole("textbox", { name: "어떤 느낌으로 아픈가요?" })
    .fill("소변을 볼 때 따가워요.");
  await page.getByRole("button", { name: "증상 확인하기" }).click();
  await answer(page, { urinary: "예", period: "관련 없어요" });
  await result(page);
  await expect(
    page.getByRole("heading", { name: "요로감염·방광염" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "생리통", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "오늘 의료기관에 연락해 진료받으세요" }),
  ).toBeVisible();
});

test("danger in typed symptoms is visible immediately without completing the wizard", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "어떤 느낌으로 아픈가요?" })
    .fill("숨이 안 쉬어져요. 가슴이 조여요.");
  await expect(
    page.getByRole("alert", { name: "위험 신호 경고" }),
  ).toContainText("119");
  await expect(
    page.getByRole("button", { name: "증상 확인하기" }),
  ).toBeDisabled();
  await page.screenshot({
    path: "artifacts/v04-immediate-warning.png",
    fullPage: true,
    animations: "disabled",
  });
});

test("mobile female selection and menstrual results remain readable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await female(page);
  await page.getByRole("button", { name: "왼쪽 난소", exact: true }).click();
  await expect(page.locator(".body-stage")).toHaveAttribute(
    "data-model-state",
    "ready",
  );
  await page
    .getByRole("textbox", { name: "어떤 느낌으로 아픈가요?" })
    .fill("생리 때마다 아랫배가 아파요.");
  await page.getByRole("button", { name: "증상 확인하기" }).click();
  await answer(page);
  await result(page);
  await expect(
    page.getByRole("heading", { name: "생리통", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "artifacts/v04-mobile-result.png",
    fullPage: true,
    animations: "disabled",
  });
});
