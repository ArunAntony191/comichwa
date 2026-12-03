import { NextResponse } from "next/server";
import { addReport } from "@/lib/adminStore";

export async function POST(request) {
  try {
    const { userId, userEmail, categories, message, pageUrl } = await request.json();

    if (!message || !String(message).trim()) {
      return NextResponse.json({ error: "Please enter a message describing the issue." }, { status: 400 });
    }

    if (!Array.isArray(categories) || categories.length === 0) {
      return NextResponse.json({ error: "Please select at least one issue category." }, { status: 400 });
    }

    const report = addReport({ userId, userEmail, categories, message, pageUrl });
    return NextResponse.json({ report }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit report." }, { status: 500 });
  }
}
