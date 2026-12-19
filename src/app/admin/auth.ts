import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const key = process.env.ADMIN_KEY || "";
export const origin = process.env.ADMIN_ORIGIN || "";
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
export const configured =
  !!db &&
  /^[a-f0-9]{64}$/.test(key) &&
  (local || /^https:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(origin));
const name = "ll_admin";
const options = {
  httpOnly: true,
  secure: !local,
  sameSite: "strict" as const,
  path: "/admin",
};
const digest = (token: string) =>
  createHmac("sha256", key).update(token).digest("hex");

export async function authorized() {
  if (!configured || !db) return false;
  const token = (await cookies()).get(name)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
  const rows =
    await db`select 1 from layers.admin_sessions where digest=${digest(token)} and expires_at>now()`;
  return rows.length > 0;
}

export async function login(value: string) {
  if (
    !configured ||
    !db ||
    !/^[a-f0-9]{64}$/.test(value) ||
    !timingSafeEqual(Buffer.from(value), Buffer.from(key))
  )
    return false;
  const token = randomBytes(32).toString("hex");
  await db`delete from layers.admin_sessions where expires_at<=now()`;
  await db`insert into layers.admin_sessions values(${digest(token)},now()+interval '8 hours')`;
  (await cookies()).set(name, token, { ...options, maxAge: 28800 });
  return true;
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(name)?.value;
  if (token && db)
    await db`delete from layers.admin_sessions where digest=${digest(token)}`;
  jar.set(name, "", { ...options, maxAge: 0 });
}
