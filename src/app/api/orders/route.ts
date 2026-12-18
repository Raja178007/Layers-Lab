import { db, whatsapp } from "@/lib/db";
export async function POST(request: Request) {
  const fail = (error: string, status: number) =>
    Response.json({ error }, { status });
  if (!db || !whatsapp) return fail("Ordering is unavailable.", 503);
  if (
    request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Unsupported request.", 415);
  const length = Number(request.headers.get("content-length"));
  if (!length || length > 8192) return fail("Invalid request size.", 413);
  const items = await request.json().catch(() => null);
  if (
    !Array.isArray(items) ||
    !items.length ||
    items.length > 20 ||
    items.some(
      (i) =>
        !i ||
        typeof i.id !== "string" ||
        typeof i.size !== "string" ||
        !Number.isSafeInteger(i.qty) ||
        i.qty < 1 ||
        i.qty > 20 ||
        !Number.isSafeInteger(i.price) ||
        i.price < 1 ||
        i.price > 1000000,
    )
  )
    return fail("Check your cart.", 400);
  try {
    const rows = await db.begin(
      "isolation level repeatable read",
      async (sql) => {
        const [order] =
          await sql`select layers.inquire(${sql.json(items)}::jsonb) as id`;
        return sql`select * from layers.order_items where order_id=${order.id}`;
      },
    );
    const text = [
      "Hi Layers Lab, please confirm order " + rows[0].order_id,
      ...rows.map((r) => r.name + " (" + r.size + ") × " + r.qty),
      "Total ₹" + rows.reduce((s, r) => s + r.qty * r.unit_price, 0),
    ].join("\n");
    return Response.json({
      url: "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(text),
    });
  } catch (e) {
    if ((e as { code?: string }).code === "22023")
      return fail(
        "Price or availability changed. Reload to check your cart.",
        409,
      );
    return fail("Unable to save your order. Please try again later.", 503);
  }
}
