import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function PortalPage() {
  const user = await getCurrentUser();
  if (!user || user.role === "user") redirect("/portal/login");
  redirect(`/portal/${user.role}`);
}
