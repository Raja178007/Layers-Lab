import { chromium } from "playwright";
import assert from "node:assert/strict";
const baseURL = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      baseURL,
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const fits = async () =>
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + width + " " + page.url(),
      );
    await page.goto("/");
    await page.getByRole("button", { name: "Add to cart" }).first().waitFor();
    await fits();
    if (process.env.SNAPSHOTS)
      await page.screenshot({
        path: "../home" + width + ".png",
        fullPage: true,
      });
    await page.locator(".tile.hoodies").click();
    await page.getByLabel("Filter by size").selectOption("L");
    await page.getByLabel("Filter by price").selectOption("low");
    assert.equal(await page.locator("article").count(), 1);
    await fits();
    await page.getByText("Add to cart").click();
    await page.getByRole("link", { name: "Cart (1)" }).click();
    await page.getByRole("button", { name: /Increase/ }).click();
    await page.reload();
    await page.getByText("₹1,598", { exact: true }).waitFor();
    await page.getByText(/Size L/).waitFor();
    await fits();
    if (!process.env.TEST_DB)
      assert(await page.locator(".checkout").isDisabled());
    await page.getByRole("button", { name: /Remove/ }).click();
    await page.getByText("Browse the shop.").click();
    await page.getByText("Classic fleece hoodie", { exact: true }).click();
    await page
      .getByRole("heading", { name: "Classic fleece hoodie" })
      .waitFor();
    await fits();
    await page.locator("#theme").click();
    await page.goto("/policies");
    await page.locator("html[data-theme]").waitFor();
    await fits();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "passed");
  }
} finally {
  await browser.close();
}
