import { cookies } from "next/headers";
import crypto from "crypto";

export function getAdminSecret() {
  return process.env.ADMIN_SECRET || "admin123";
}

export function makeAdminToken() {
  return crypto.createHash("sha256").update(`comichwa:${getAdminSecret()}`).digest("hex");
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  const token = cookieStore.get("comichwa_admin_token")?.value;
  return Boolean(token && token === makeAdminToken());
}
