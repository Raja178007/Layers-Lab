import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "playwright";

const url = new URL(process.env.TEST_DATABASE_URL);
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.pathname, "/admin_test");
const key = randomBytes(32).toString("hex");
const baseURL = "http://127.0.0.1:3031";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3031"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      ADMIN_ORIGIN: baseURL,
      ADMIN_KEY: key,
      DATABASE_URL: url.href,
      WHATSAPP_NUMBER: "12025550123",
    },
  },
);
let browser;
try {
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw Error("Test server failed");
    if (
      await fetch(baseURL + "/admin")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await wait(250);
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1280, height: 900 },
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const manage = (data, origin = baseURL) =>
    page.request.post("/admin/manage", { headers: { origin }, data });
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const input = (name) => page.locator('form [name="' + name + '"]');
  const name = "Alpine hoodie " + randomBytes(3).toString("hex");
  await page.goto("/admin?view=orders");
  await page.getByLabel("Admin key").waitFor();
  assert.equal(
    (await manage({ action: "archive", id: "classic" })).status(),
    401,
  );
  assert.equal(
    (await manage({ action: "login", key }, "https://example.org")).status(),
    403,
  );
  assert.equal(
    (await manage({ action: "login", key: "invalid" })).status(),
    401,
  );
  await input("key").fill(key);
  await btn("Sign in").click();
  await btn("+ Add product").waitFor();
  const session = (await page.context().cookies()).find(
    (c) => c.name === "ll_admin",
  );
  assert(session?.httpOnly && session.sameSite === "Strict");
  if (process.env.SNAPSHOTS)
    await page.screenshot({ path: "../inventory.png", fullPage: true });
  await btn("+ Add product").click();
  await input("name").fill(name);
  await input("category").selectOption("hoodies");
  await input("price").fill("850");
  await input("description").fill("Test product");
  await input("size0").fill("M");
  await input("stock0").fill("3");
  await btn("+ Add size").click();
  await input("size1").fill("L");
  await input("stock1").fill("0");
  await btn("Publish product").click();
  const item = page.locator("article").filter({ hasText: name });
  await item.waitFor();
  await item.getByText("Edit").click();
  await input("price").fill("800");
  await btn("Save changes").click();
  await item.getByText(/₹800/).waitFor();
  const guest = await browser.newPage({ baseURL });
  await guest.goto("/shop");
  const link = guest.getByRole("link", { name, exact: true });
  const path = await link.getAttribute("href");
  const id = path.split("/").pop();
  const order = () =>
    guest.request.post("/api/orders", {
      data: [{ id, qty: 2, price: 800, size: "M" }],
    });
  await guest.route("https://wa.me/**", (route) =>
    route.fulfill({ contentType: "text/plain", body: "Test handoff" }),
  );
  await link.click();
  await guest.locator("h1").filter({ hasText: name }).waitFor();
  await guest.getByText("Add to cart").click();
  await guest.getByRole("link", { name: "Cart (1)" }).click();
  await guest.getByRole("button", { name: /Increase/ }).click();
  await guest.getByText("₹1,600", { exact: true }).waitFor();
  await guest.getByText("Continue to WhatsApp").click();
  await guest.waitForURL("https://wa.me/**");
  const message = new URL(guest.url()).searchParams.get("text");
  await guest.goto("/shop");
  assert(message.includes(name) && message.includes("₹1600"));
  const reference = message.match(/[a-f0-9-]{36}/)[0];
  page.once("dialog", (d) => d.accept());
  await item.getByText("Remove").click();
  await item.waitFor({ state: "detached" });
  await guest.reload();
  assert.equal(await link.count(), 0);
  assert.equal((await order()).status(), 409);
  await page.getByLabel("Visibility").selectOption("archived");
  await item.getByText("Restore").click();
  await item.getByText("Edit").waitFor();
  await guest.reload();
  await link.waitFor();
  page.once("dialog", (d) => d.accept());
  await item.getByText("Remove").click();
  await item.waitFor({ state: "detached" });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.getByText("Order inquiries").click();
  await page.getByLabel("Order reference").fill(reference);
  await btn("Search").click();
  await page.waitForURL("**/*q=" + reference);
  await page.getByText(reference).waitFor();
  await page.getByText(name, { exact: false }).waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await btn("Sign out").click();
  await input("key").waitFor();
  assert.equal((await manage({ action: "archive", id })).status(), 401);
  await page.context().addCookies([session]);
  assert.equal((await manage({ action: "restore", id })).status(), 401);
  assert.deepEqual(errors, []);
  console.log("Admin, inventory, order reference and session tests passed");
} finally {
  await browser?.close();
  server.kill();
}
