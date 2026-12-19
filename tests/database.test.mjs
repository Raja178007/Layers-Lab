import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
test("Catalog and order inquiry integrity", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const path of [
    "migrations/001_store.sql",
    "migrations/002_admin.sql",
    "seed.sql",
    "seed.sql",
  ])
    await db.exec(await readFile("supabase/" + path, "utf8"));
  assert.equal((await db.query("select * from layers.catalog")).rows.length, 6);
  const line = { id: "classic", size: "L", price: 799, qty: 2 };
  const order = (items) =>
    db.query("select layers.inquire($1::jsonb)", [JSON.stringify(items)]);
  for (const bad of [
    [],
    [line, line],
    ...[
      { price: 1 },
      { qty: 6 },
      { qty: 0 },
      { size: "XX" },
      { id: "fake" },
    ].map((p) => [{ ...line, ...p }]),
  ])
    await assert.rejects(order(bad), { code: "22023" });
  await order([line, { ...line, size: "M" }]);
  await db.exec("update layers.products set price=850 where id='classic'");
  assert.deepEqual(
    (await db.query("select total,status from layers.orders")).rows,
    [{ total: 3196, status: "inquiry" }],
  );
  assert.equal(
    (
      await db.query(
        "select sum(qty*unit_price)::int as total from layers.order_items",
      )
    ).rows[0].total,
    3196,
  );
});
