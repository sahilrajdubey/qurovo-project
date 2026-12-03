import { redirect } from "next/navigation";
import AuthPortal from "@/components/AuthPortal";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ notice?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const initialNotice =
    params.notice === "account-deleted"
      ? "Your account has been permanently deleted."
      : params.notice === "signed-out"
        ? "You have been signed out."
        : null;

  return <AuthPortal initialNotice={initialNotice} />;
}
