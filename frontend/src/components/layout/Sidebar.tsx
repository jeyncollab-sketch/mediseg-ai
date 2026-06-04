"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Brain, LayoutDashboard, Upload, Grid, BarChart2, Users, Settings, CreditCard, LogOut } from "lucide-react";
import { useLogout } from "@/lib/api-hooks";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { clsx } from "clsx";

const NAV = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/scans/upload", icon: Upload, label: "Upload Scan" },
  { href: "/scans", icon: Grid, label: "All Scans" },
  { href: "/analytics", icon: BarChart2, label: "Analytics" },
  { href: "/team", icon: Users, label: "Team" },
  { href: "/settings", icon: Settings, label: "Settings" },
  { href: "/billing", icon: CreditCard, label: "Billing" },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();

  const handleLogout = async () => {
    await logout.mutateAsync();
    toast.success("Logged out");
    router.push("/login");
  };

  return (
    <aside className="w-60 flex-shrink-0 bg-navy-900 border-r border-navy-800 flex flex-col h-screen sticky top-0">
      <div className="flex items-center gap-2 px-6 py-5 border-b border-navy-800">
        <div className="w-8 h-8 rounded-lg bg-electric-600 flex items-center justify-center">
          <Brain size={18} className="text-white" />
        </div>
        <span className="text-lg font-bold text-white">MediSeg AI</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link key={href} href={href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                active
                  ? "bg-electric-600/10 text-electric-400 border border-electric-500/20"
                  : "text-gray-400 hover:text-white hover:bg-navy-800"
              )}>
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-navy-800">
        <button onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors w-full">
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
