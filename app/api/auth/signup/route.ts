import { NextResponse } from "next/server";
import { parseJsonBody, validationErrorResponse } from "@/lib/api-utils";
import { createSession, setSessionCookie } from "@/lib/auth";
import { createUser, DuplicateEmailError } from "@/lib/users";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await parseJsonBody(request);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const user = await createUser(parsed.data.email, parsed.data.password);
    const session = await createSession(user.id);
    await setSessionCookie(session.token, session.expiresAt);

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof DuplicateEmailError) {
      return NextResponse.json(
        {
          error: "An account with this email address already exists.",
          fieldErrors: { email: "This email address is already registered." },
        },
        { status: 409 },
      );
    }

    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 },
    );
  }
}
