import { connection, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listUsers } from "@/lib/users";

export async function GET() {
  await connection();
  try {
    const currentUser = await getSessionUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const users = await listUsers();
    return NextResponse.json(
      {
        users,
        currentUser,
        currentUserId: currentUser.id,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("List users error:", error);
    return NextResponse.json(
      { error: "Unable to load users right now." },
      { status: 500 },
    );
  }
}
