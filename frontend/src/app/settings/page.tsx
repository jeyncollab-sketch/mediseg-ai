"use client";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuthStore } from "@/stores/auth";
import { useCurrentUser } from "@/lib/api-hooks";
import { useState } from "react";
import api from "@/lib/api";
import toast from "react-hot-toast";

type Tab = "profile" | "clinic" | "notifications" | "api";

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [tab, setTab] = useState<Tab>("profile");
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [saving, setSaving] = useState(false);

  const tabs: { id: Tab; label: string }[] = [
    { id: "profile", label: "Profile" },
    { id: "clinic", label: "Clinic" },
    { id: "notifications", label: "Notifications" },
    { id: "api", label: "API Access" },
  ];

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await api.put("/api/v1/auth/me", { full_name: fullName });
      toast.success("Profile updated");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Settings">
      <div className="max-w-2xl">
        {/* Tab bar */}
        <div className="flex border-b border-navy-800 mb-6">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-5 py-3 text-sm font-medium transition-colors ${tab === t.id ? "text-electric-400 border-b-2 border-electric-500" : "text-gray-500 hover:text-gray-300"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === "profile" && (
          <div className="card-dark p-6 space-y-5">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-electric-600 flex items-center justify-center text-white text-2xl font-bold">
                {user?.full_name?.[0]?.toUpperCase() || "U"}
              </div>
              <div>
                <p className="text-white font-medium">{user?.full_name}</p>
                <p className="text-gray-500 text-sm capitalize">{user?.role}</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
              <input value={user?.email || ""} readOnly
                className="w-full bg-navy-800/50 border border-navy-700 text-gray-500 rounded-lg px-4 py-3 text-sm cursor-not-allowed" />
            </div>
            <button onClick={handleSaveProfile} disabled={saving}
              className="bg-electric-600 hover:bg-electric-500 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        )}

        {tab === "clinic" && (
          <div className="card-dark p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Clinic Name</label>
              <input placeholder="Your Clinic Name"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Address</label>
              <input placeholder="123 Medical St, City"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
              <input placeholder="+1 234 567 8900"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500" />
            </div>
            <div className="border-t border-navy-800 pt-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm text-white font-medium">PACS Integration</p>
                  <p className="text-xs text-gray-500">Connect to your PACS system (Professional & Enterprise)</p>
                </div>
                <div className="w-10 h-5 rounded-full bg-navy-700 border border-navy-600 cursor-pointer" />
              </div>
            </div>
            <button className="bg-electric-600 hover:bg-electric-500 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors">
              Save Changes
            </button>
          </div>
        )}

        {tab === "notifications" && (
          <div className="card-dark p-6 space-y-4">
            {[
              { label: "Email on scan complete", desc: "Notify when segmentation finishes" },
              { label: "Email on scan failed", desc: "Notify when processing encounters an error" },
              { label: "Weekly usage report", desc: "Summary of scans and quota usage" },
            ].map((n) => (
              <div key={n.label} className="flex items-center justify-between py-3 border-b border-navy-800 last:border-0">
                <div>
                  <p className="text-sm text-white">{n.label}</p>
                  <p className="text-xs text-gray-500">{n.desc}</p>
                </div>
                <div className="w-10 h-5 rounded-full bg-electric-600 border border-electric-500 cursor-pointer" />
              </div>
            ))}
          </div>
        )}

        {tab === "api" && (
          <div className="card-dark p-6">
            {user?.subscription_tier === "enterprise" ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-400">Generate an API key to access MediSeg AI programmatically.</p>
                <div className="bg-navy-800 border border-navy-700 rounded-lg px-4 py-3 font-mono text-sm text-gray-400">
                  ms_sk_••••••••••••••••••••••••
                </div>
                <div className="flex gap-3">
                  <button className="bg-electric-600 hover:bg-electric-500 text-white px-4 py-2 rounded-lg text-sm font-medium">
                    Generate New Key
                  </button>
                  <button className="border border-navy-600 text-gray-300 px-4 py-2 rounded-lg text-sm font-medium hover:border-navy-500">
                    Copy Key
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-400 mb-4">API access is available on the Enterprise plan.</p>
                <a href="/billing" className="text-electric-400 hover:underline text-sm">Upgrade to Enterprise →</a>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
