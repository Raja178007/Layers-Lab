import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { configured, origin, authorized, login, logout } from "../auth";

const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const ok = () => Response.json({ ok: true });
function validPhoto(image: string) {
  try {
    const url = new URL(image);
    return (
      image.startsWith("https://") &&
      !url.username &&
      !url.password &&
      image.length <= 2048
    );
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!configured || !db) return fail("Admin access is disabled.", 503);
  if (
    req.headers.get("origin") !== origin ||
    req.headers.get("host") !== new URL(origin).host ||
    req.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return fail("Check the configured store address.", 403);
  const length = Number(req.headers.get("content-length"));
  if (!length || length > 32768) return fail("Invalid request size.", 413);
  const data = await req.json().catch(() => null);
  if (!data || typeof data.action !== "string") return fail("Invalid request.");
  try {
    if (data.action === "login")
      return typeof data.key === "string" && (await login(data.key))
        ? ok()
        : fail("Incorrect admin key.", 401);
    if (!(await authorized())) return fail("Sign in again to continue.", 401);
    if (data.action === "logout") {
      await logout();
      return ok();
    }
    const id = data.action === "add" ? "new" : data.id;
    if (typeof id !== "string" || !/^[a-z0-9-]{1,128}$/.test(id))
      return fail("Invalid product.");
    if (data.action === "archive" || data.action === "restore") {
      const active = data.action === "restore";
      const rows =
        await db`update layers.products set active=${active} where id=${id} returning id`;
      return rows.length ? ok() : fail("Product missing.", 404);
    }
    if (!["add", "edit"].includes(data.action)) return fail("Unknown action.");
    const { name, description, category, image, price, original, variants } =
      data;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 120 ||
      typeof description !== "string" ||
      !description.trim() ||
      description.length > 800 ||
      typeof category !== "string" ||
      !category ||
      category.length > 80
    )
      return fail("Check the product details.");
    if (typeof image !== "string" || (image && !validPhoto(image)))
      return fail("Use a full HTTPS image address.");
    if (
      !Number.isInteger(price) ||
      price < 1 ||
      price > 1000000 ||
      (original !== null &&
        (!Number.isInteger(original) ||
          original <= price ||
          original > 10000000))
    )
      return fail("Check the price and original price.");
    if (
      !Array.isArray(variants) ||
      !variants.length ||
      variants.length > 24 ||
      variants.some(
        (v) =>
          !v ||
          typeof v.size !== "string" ||
          !/^[A-Z0-9][A-Z0-9 ./-]{0,19}$/.test(v.size) ||
          !Number.isInteger(v.stock) ||
          v.stock < 0 ||
          v.stock > 100000,
      ) ||
      new Set(variants.map((v) => v.size)).size !== variants.length
    )
      return fail("Provide distinct sizes and whole stock counts.");
    const productId =
      data.action === "add"
        ? name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .slice(0, 56)
            .replace(/^-|-$/g, "") +
          "-" +
          randomUUID().slice(0, 12)
        : id;
    const saved = await db.begin(async (sql) => {
      if (data.action === "add") {
        await sql`insert into layers.products (id,category,name,description,price,original,image,tone,shadow,position)
 values (${productId},${category},${name.trim()},${description.trim()},${price},${original},${image || null},'#52657A','#273648',(select coalesce(min(position),1)-1 from layers.products))`;
      } else {
        const rows =
          await sql`update layers.products set name=${name.trim()},description=${description.trim()},category=${category},price=${price},original=${original},image=${image || null} where id=${id} and active returning id`;
        if (!rows.length) return false;
      }
      for (const [position, v] of variants.entries()) {
        await sql`insert into layers.variants(product_id,size,stock,position) values (${productId},${v.size},${v.stock},${position})
 on conflict(product_id,size) do update set stock=excluded.stock,position=excluded.position`;
      }
      return true;
    });
    return saved ? ok() : fail("Product unavailable. Reload the list.", 409);
  } catch {
    return fail(
      "Unable to save changes. Check the database setup and try again.",
      503,
    );
  }
}
