import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getCurrentAccount } from "@/lib/auth";
import AdminDashboard from "./AdminDashboard";

export default async function AdminPage() {
  const account = await getCurrentAccount();

  if (
    !account.isLoggedIn ||
    account.accountType !== "USER" ||
    account.user.role !== "ADMIN"
  ) {
    redirect("/login");
  }

  const season = await prisma.season.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      seasonNumber: true,
      year: true,
    },
  });

  if (!season) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white bg-[#071A2E]">
        No active season found
      </div>
    );
  }

  return (
    <AdminDashboard
      seasonId={season.id}
      seasonLabel={`Season ${season.seasonNumber} ${season.year}`}
    />
  );
}
