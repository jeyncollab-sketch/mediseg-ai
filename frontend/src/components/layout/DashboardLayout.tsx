"use client";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/lib/api-hooks";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}

export function DashboardLayout({ children, title, subtitle }: DashboardLayoutProps) {
  const { isAuthenticated, setAuth, user } = useAuthStore();
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();

  useEffect(() => {
    if (!isAuthenticated && !localStorage.getItem("access_token")) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (currentUser && !user) {
      // hydrate user from API
    }
  }, [currentUser, user]);

  if (!isAuthenticated && typeof window !== "undefined" && !localStorage.getItem("access_token")) {
    return null;
  }

  return (
    <div className="flex h-screen bg-navy-950 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar title={title} subtitle={subtitle} />
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
