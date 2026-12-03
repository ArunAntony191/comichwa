import { NextResponse } from "next/server";
import { getAdminSecret, makeAdminToken, isAdminAuthenticated } from "@/lib/adminAuth";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(request) {
  try {
    const { passcode } = await request.json();
    if (!passcode || passcode !== getAdminSecret()) {
      return NextResponse.json({ error: "Invalid admin passcode." }, { status: 401 });
    }

    const res = NextResponse.json({ authenticated: true });
    res.cookies.set("comichwa_admin_token", makeAdminToken(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete("comichwa_admin_token");
  return res;
}
