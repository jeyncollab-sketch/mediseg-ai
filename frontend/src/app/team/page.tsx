"use client";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useClinicMembers, useInviteMember } from "@/lib/api-hooks";
import { useAuthStore } from "@/stores/auth";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import toast from "react-hot-toast";
import { format } from "date-fns";

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-purple-500/20 text-purple-400",
  radiologist: "bg-blue-500/20 text-blue-400",
  clinician: "bg-green-500/20 text-green-400",
  billing: "bg-yellow-500/20 text-yellow-400",
};

export default function TeamPage() {
  const { user } = useAuthStore();
  const { data: members, isLoading } = useClinicMembers();
  const inviteMember = useInviteMember();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("clinician");

  const handleInvite = async () => {
    if (!email) return;
    try {
      await inviteMember.mutateAsync({ email, role });
      toast.success(`Invite sent to ${email}`);
      setEmail("");
    } catch {
      toast.error("Failed to send invite");
    }
  };

  const isAdmin = user?.role === "admin";

  return (
    <DashboardLayout title="Team">
      {isAdmin && (
        <div className="card-dark p-6 mb-6">
          <h2 className="text-sm font-semibold text-white mb-4">Invite Team Member</h2>
          <div className="flex flex-wrap gap-3">
            <input value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@clinic.com" type="email"
              className="bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600 flex-1 min-w-48" />
            <select value={role} onChange={(e) => setRole(e.target.value)}
              className="bg-navy-800 border border-navy-600 text-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-electric-500">
              {["clinician", "radiologist", "admin", "billing"].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <button onClick={handleInvite} disabled={inviteMember.isPending}
              className="flex items-center gap-2 bg-electric-600 hover:bg-electric-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
              <UserPlus size={16} />
              {inviteMember.isPending ? "Sending..." : "Send Invite"}
            </button>
          </div>
        </div>
      )}

      <div className="card-dark overflow-hidden">
        <div className="px-6 py-4 border-b border-navy-800">
          <h2 className="text-sm font-semibold text-white">Team Members ({members?.length || 0})</h2>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-navy-800">
              {["Member", "Email", "Role", "Scans This Month", "Joined"].map((h) => (
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-800">
            {isLoading && Array.from({ length: 3 }).map((_, i) => (
              <tr key={i} className="animate-pulse">
                {Array.from({ length: 5 }).map((_, j) => (
                  <td key={j} className="px-6 py-4"><div className="h-4 bg-navy-800 rounded" /></td>
                ))}
              </tr>
            ))}
            {members?.map((m) => (
              <tr key={m.id} className="hover:bg-navy-800/40 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-electric-600 flex items-center justify-center text-white text-sm font-bold">
                      {m.full_name?.[0]?.toUpperCase()}
                    </div>
                    <span className="text-sm text-white font-medium">{m.full_name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">{m.email}</td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2.5 py-1 rounded-full capitalize font-medium ${ROLE_COLORS[m.role] || "bg-gray-500/20 text-gray-400"}`}>
                    {m.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">{m.scans_used_this_month}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{format(new Date(m.created_at), "MMM d, yyyy")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
