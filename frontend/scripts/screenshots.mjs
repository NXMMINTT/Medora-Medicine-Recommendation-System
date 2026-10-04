// Captures README screenshots from a running server: npm run screenshots [-- baseURL]
import { fileURLToPath } from "node:url";
import { chromium, devices } from "@playwright/test";

const base = process.argv[2] ?? "http://127.0.0.1:8765";
const out = fileURLToPath(new URL("../../docs/screenshots", import.meta.url));
const browser = await chromium.launch();

async function shot(name, { mobile = false, setup } = {}) {
  const context = await browser.newContext(mobile ? devices["Pixel 7"] : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.goto(base + "/");
  await page.evaluate(() => localStorage.setItem("medora-lang", "th"));
  await setup(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${out}/${name}.png` });
  await context.close();
  console.log("saved", name);
}

const runExample = async (page, id) => {
  await page.goto(base + "/");
  await page.getByTestId(`example-${id}`).click();
  await page.getByRole("tab").first().waitFor();
};
const scrollTo = (page, locator) =>
  locator.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90 }));

await shot("home", { setup: (page) => page.goto(base + "/") });
await shot("results", {
  setup: async (page) => {
    await runExample(page, "dengue");
    await scrollTo(page, page.getByRole("heading", { name: "ผลการวิเคราะห์" }));
  },
});
await shot("follow-up", {
  setup: async (page) => {
    await runExample(page, "dengue");
    await scrollTo(page, page.getByText("ตอบเพิ่มอีกนิด"));
  },
});
await shot("emergency", {
  setup: async (page) => {
    await runExample(page, "heart_attack");
    await scrollTo(page, page.getByRole("heading", { name: "ผลการวิเคราะห์" }));
  },
});
await shot("library", { setup: (page) => page.goto(base + "/diseases") });
await shot("disease-detail", { setup: (page) => page.goto(base + "/diseases/dengue") });
await shot("history", {
  setup: async (page) => {
    for (const id of ["allergy", "dengue"]) await runExample(page, id);
    await page.goto(base + "/history");
  },
});
await shot("mobile-results", {
  mobile: true,
  setup: async (page) => {
    await runExample(page, "allergy");
    await scrollTo(page, page.getByRole("heading", { name: "ผลการวิเคราะห์" }));
  },
});

await browser.close();
