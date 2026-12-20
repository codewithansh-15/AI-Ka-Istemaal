import type { Metadata } from "next";
import { AdminDashboardView } from "@/components/AdminDashboardView";

export const metadata: Metadata = {
  title: "Admin Backend — AI Ka Istemaal (AKI)",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return <AdminDashboardView />;
}
