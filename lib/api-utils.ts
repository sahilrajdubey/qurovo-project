import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export async function parseJsonBody(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function validationErrorResponse(error: ZodError) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  const firstMessage = error.issues[0]?.message ?? "Invalid input provided.";
  return NextResponse.json(
    {
      error: firstMessage,
      fieldErrors,
    },
    { status: 400 },
  );
}
