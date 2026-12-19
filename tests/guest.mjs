import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({
    baseURL: process.env.BASE_URL || "http://localhost:3000",
  });
  page.setDefaultTimeout(12000);
  await page.goto("/product/classic");
  await page.getByText("Add to cart").click();
  await page.getByText("Cart (1)").waitFor();
  const expiry = await page.evaluate(
    () => JSON.parse(localStorage["layerslab.cart"]).expires,
  );
  assert.ok(Math.abs(expiry - Date.now() - 30 * 86400000) < 60000);
  await page.goto("/");
  await page.getByText("Cart (1)").waitFor();
  await page.getByText("Clear history").click();
  await page.evaluate(() => {
    const cart = JSON.parse(localStorage["layerslab.cart"]);
    cart.expires = Date.now() - 1;
    localStorage["layerslab.cart"] = JSON.stringify(cart);
  });
  await page.reload();
  await page.locator("html[data-theme]").waitFor();
  await page.getByText("Cart (0)").waitFor();
  assert.equal(await page.getByText("Recently viewed").count(), 0);
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage["layerslab.cart"])),
    null,
  );
  await page.evaluate(
    () =>
      (localStorage["layerslab.cart"] = JSON.stringify([
        { id: "classic", size: "M", qty: 2 },
      ])),
  );
  await page.goto("/cart");
  await page.getByText("Cart (2)").waitFor();
  console.log("Guest cart, migration, expiry and history passed");
} finally {
  await browser.close();
}
