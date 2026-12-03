import { NextResponse } from "next/server";
import { recordUser, isEmailDeleted } from "@/lib/adminStore";

export async function POST(request) {
  try {
    const { users } = await request.json();
    const deleted = [];

    if (Array.isArray(users)) {
      for (const u of users) {
        if (!u?.email) continue;
        if (isEmailDeleted(u.email)) {
          deleted.push(u.email.trim().toLowerCase());
        } else {
          recordUser({
            id: u.id || `local_${u.email.trim().toLowerCase()}`,
            email: u.email,
            source: String(u.id || "").startsWith("local_") ? "local" : "supabase",
          });
        }
      }
    }

    return NextResponse.json({ synced: true, deleted });
  } catch {
    return NextResponse.json({ error: "Failed to sync users" }, { status: 400 });
  }
}
