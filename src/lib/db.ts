import "server-only";
import postgres from "postgres";
import demo from "./demo.json";
import type { Product } from "./store";
import { cache } from "react";

export const db = process.env.DATABASE_URL
  ? postgres(process.env.DATABASE_URL, {
      prepare: false,
      max: 3,
      idle_timeout: 20,
      connect_timeout: 8,
    })
  : null;
const phone = process.env.WHATSAPP_NUMBER?.trim() || "";
export const whatsapp =
  /^[1-9]\d{7,14}$/.test(phone) && phone !== "910000000000" ? phone : null;
const handle = process.env.INSTAGRAM_HANDLE?.trim() || "";
export const instagram =
  /^[\w.]{1,30}$/.test(handle) && handle !== "yourhandle" ? handle : null;
export const catalog = cache(async (): Promise<Product[]> => {
  if (!db) return demo.map((p) => ({ ...p, sizes: Object.keys(p.stock) }));
  const rows = await db<
    Product[]
  >`select * from layers.catalog order by position,id`;
  return rows.map((row) => ({ ...row }));
});
