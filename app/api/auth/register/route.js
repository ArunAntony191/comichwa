import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { recordUser } from "@/lib/adminStore";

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

    // If service role key is configured, create user with email already confirmed (avoids email rate limits)
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (serviceRoleKey) {
      const adminClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey);
      const { data: adminData, error: adminError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (!adminError && adminData?.user) {
        recordUser({ id: adminData.user.id, email: adminData.user.email, source: "supabase" });
        const { data: signInData } = await supabase.auth.signInWithPassword({ email, password });
        return NextResponse.json({ user: signInData?.user || adminData.user, session: signInData?.session || null });
      }
    }

    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      const msg =
        error.message && error.message !== "{}"
          ? error.message
          : "Could not register account. Please check your email and password.";
      const isRateLimit = msg.toLowerCase().includes("rate limit");
      if (isRateLimit) {
        recordUser({ id: `local_${email.trim().toLowerCase()}`, email, source: "local" });
      }
      return NextResponse.json(
        { error: msg, code: isRateLimit ? "email_rate_limit" : "auth_error" },
        { status: error.status || 400 }
      );
    }

    if (data?.user) {
      recordUser({ id: data.user.id, email: data.user.email, source: "supabase" });
    }

    return NextResponse.json({ user: data.user, session: data.session });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message && err.message !== "{}" ? err.message : "Registration failed." },
      { status: 500 }
    );
  }
}

