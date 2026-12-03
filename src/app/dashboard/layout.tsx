import { requireProfile } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";
import { isDemoMode } from "@/lib/runtime-config";
export const dynamic = "force-dynamic";
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  return (
    <DashboardShell profile={profile} demo={isDemoMode()}>
      {children}
    </DashboardShell>
  );
}
