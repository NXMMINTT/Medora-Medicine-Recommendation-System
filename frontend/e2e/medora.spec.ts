import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Every test starts in Thai with an empty history.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("e2e-init")) {
      localStorage.clear();
      sessionStorage.setItem("e2e-init", "1");
    }
  });
});

test("demo example shows ranked results and a shareable link", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("example-dengue").click();

  const tabs = page.getByRole("tab");
  await expect(tabs).toHaveCount(3);
  await expect(tabs.first()).toContainText("ไข้เลือดออก");
  await expect(page).toHaveURL(/#s=high_fever/);
});

test("free text in Thai becomes symptom chips", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("เล่าอาการของคุณ").fill("ปวดหัว คลื่นไส้ ไม่มีไข้");
  await page.getByRole("button", { name: "ดึงอาการจากข้อความ" }).click();

  const selected = page.locator("aside");
  await expect(selected).toContainText("ปวดหัว");
  await expect(selected).toContainText("คลื่นไส้");
  await expect(selected).not.toContainText("ไข้");
});

test("answering a follow-up question updates the result", async ({ page }) => {
  await page.goto("/");
  const search = page.getByLabel("หรือค้นหาจากรายการ");
  for (const symptom of ["ปวดหัว", "คลื่นไส้"]) {
    await search.fill(symptom);
    // Pick from the dropdown so the test waits for the symptom list to load.
    await page.getByRole("listitem").getByRole("button", { name: new RegExp(`^${symptom}`) }).click();
  }
  await page.getByRole("button", { name: /^วิเคราะห์อาการ/ }).click();
  await expect(page.getByRole("tab")).toHaveCount(3);

  const question = page.getByText(/มีอาการ “อ่อนแรงซีกใดซีกหนึ่ง” ไหม/);
  await expect(question).toBeVisible();
  await question.locator("xpath=ancestor::li").getByRole("button", { name: "มี", exact: true }).click();

  await expect(page.getByRole("tab").first()).toContainText("อัมพาต");
  await expect(page.getByRole("alert")).toContainText("1669");
});

test("emergency example shows a call-1669 warning", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("example-heart_attack").click();
  const alert = page.getByRole("alert");
  await expect(alert).toBeVisible();
  await expect(alert.getByRole("link", { name: "1669" })).toHaveAttribute("href", "tel:1669");
});

test("condition library: search, open detail, check with its symptoms", async ({ page }) => {
  await page.goto("/diseases");
  await expect(page.getByText("41 โรค", { exact: true })).toBeVisible();

  await page.getByLabel(/ค้นหาโรค/).fill("ไมเกรน");
  await expect(page.getByText("1 โรค", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /ไมเกรน/ }).click();

  await expect(page).toHaveURL(/\/diseases\/migraine$/);
  await expect(page.getByRole("heading", { level: 1, name: "ไมเกรน" })).toBeVisible();
  await page.getByRole("link", { name: /ตรวจด้วยอาการเหล่านี้/ }).click();

  await expect(page.getByRole("tab").first()).toContainText("ไมเกรน");
});

test("urgency filter is kept in the URL", async ({ page }) => {
  await page.goto("/diseases?urgency=emergency");
  await expect(page.getByRole("button", { name: "ฉุกเฉิน" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("3 โรค", { exact: true })).toBeVisible();
});

test("history records checks and can be cleared", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("example-allergy").click();
  await expect(page.getByRole("tab")).toHaveCount(3);

  await page.getByRole("link", { name: "ประวัติ" }).first().click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(page.getByRole("heading", { level: 2, name: "ภูมิแพ้" })).toBeVisible();

  await page.getByRole("button", { name: "ล้างประวัติทั้งหมด" }).click();
  await expect(page.getByText("ยังไม่มีประวัติการตรวจ")).toBeVisible();
});

test("language toggle switches the UI to English", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "EN" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Check your symptoms" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("unknown pages show a 404", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByText("404")).toBeVisible();
  await expect(page.getByRole("link", { name: "กลับหน้าแรก" })).toBeVisible();
});
