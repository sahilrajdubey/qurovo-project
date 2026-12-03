import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionUser,
  invalidateUserSessions,
} from "@/lib/auth";
import { deleteUserById } from "@/lib/users";
import { deleteUserSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const currentUser = await getSessionUser();
    if (!currentUser) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const parsed = deleteUserSchema.safeParse({ id });
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const result = await deleteUserById(parsed.data.id);
    if (!result.deleted) {
      return NextResponse.json(
        { error: "User not found or already deleted." },
        { status: 404 },
      );
    }

    await invalidateUserSessions(parsed.data.id);
    const deletedSelf = parsed.data.id === currentUser.id;
    if (deletedSelf) {
      await clearSessionCookie();
    }

    return NextResponse.json(
      {
        deleted: true,
        deletedSelf,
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
