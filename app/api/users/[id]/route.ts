import { NextResponse } from "next/server";
import { getSessionContext, invalidateUserSessions } from "@/lib/auth";
import { deleteUserById } from "@/lib/users";
import { deleteUserSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getSessionContext();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const parsed = deleteUserSchema.safeParse({ id });
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    // Protect the currently authenticated user's account from self-deletion.
    if (parsed.data.id === session.user.id) {
      return NextResponse.json(
        { error: "You cannot delete the account you are currently logged in with." },
        { status: 403 },
      );
    }

    const result = await deleteUserById(parsed.data.id);
    if (!result.deleted) {
      return NextResponse.json(
        { error: "User not found or already deleted." },
        { status: 404 },
      );
    }

    // Invalidate only the deleted user's sessions while preserving the caller's session.
    await invalidateUserSessions(parsed.data.id, session.sessionId);

    return NextResponse.json(
      {
        deleted: true,
        user: result.user,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Delete user error:", error);
    return NextResponse.json(
      { error: "Unable to delete user right now." },
      { status: 500 },
    );
  }
}
