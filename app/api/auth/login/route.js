import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { recordUser, isEmailDeleted } from "@/lib/adminStore";

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function POST(request) {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured on the server." }, { status: 500 });
  }

  try {
    const { email, password } = await request.json();
    if (isEmailDeleted(email)) {
      return NextResponse.json(
        { error: "This account has been removed by an administrator." },
        { status: 403 }
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      const msg = error.message && error.message !== "{}" ? error.message : "Invalid email or password.";
      return NextResponse.json({ error: msg }, { status: error.status || 400 });
    }

    if (data?.user) {
      recordUser({ id: data.user.id, email: data.user.email, source: "supabase" });
    }

    return NextResponse.json({ user: data.user, session: data.session });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message && err.message !== "{}" ? err.message : "Login failed." },
      { status: 500 }
    );
  }
}

