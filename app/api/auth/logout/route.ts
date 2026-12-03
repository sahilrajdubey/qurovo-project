import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  invalidateSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      await invalidateSessionByToken(token);
    }
    await clearSessionCookie();
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Logout error:", error);
    await clearSessionCookie().catch(() => undefined);
    return NextResponse.json(
      { error: "Failed to sign out cleanly." },
      { status: 500 },
    );
  }
}
