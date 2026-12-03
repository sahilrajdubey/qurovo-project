import { redirect } from "next/navigation";
import DashboardClient from "@/components/DashboardClient";
import { getSessionUser } from "@/lib/auth";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const currentUser = await getSessionUser();
  if (!currentUser) {
    redirect("/");
  }

  const users = await listUsers();
  return <DashboardClient currentUser={currentUser} initialUsers={users} />;
}
