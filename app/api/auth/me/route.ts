import { connection, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await connection();
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    console.error("Session check error:", error);
    return NextResponse.json({ error: "Unable to verify session." }, { status: 500 });
  }
}
