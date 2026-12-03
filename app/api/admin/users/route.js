import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { readStore, deleteUserFromStore } from "@/lib/adminStore";

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey);
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = readStore();
  const userMap = new Map();

  for (const u of store.users) {
    userMap.set(u.id, u);
  }

  // If service role key is configured, merge live Supabase Auth users
  const adminSupabase = getAdminSupabase();
  if (adminSupabase) {
    try {
      const { data } = await adminSupabase.auth.admin.listUsers({ perPage: 200 });
      for (const su of data?.users || []) {
        const existing = userMap.get(su.id);
        userMap.set(su.id, {
          id: su.id,
          email: su.email || existing?.email || "Unknown",
          source: "supabase",
          createdAt: su.created_at || existing?.createdAt,
          lastLoginAt: su.last_sign_in_at || existing?.lastLoginAt || su.created_at,
        });
      }
    } catch {
      // Fall back to local store users
    }
  }

  const users = Array.from(userMap.values()).sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  return NextResponse.json({ users });
}

export async function DELETE(request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { userId } = await request.json();
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const adminSupabase = getAdminSupabase();
    if (adminSupabase && !userId.startsWith("local_")) {
      try {
        await adminSupabase.auth.admin.deleteUser(userId);
      } catch {
        // Continue deleting from local store
      }
    }

    deleteUserFromStore(userId);
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }
}
