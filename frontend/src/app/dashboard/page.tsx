"use client";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useScans, useClinicStats } from "@/lib/api-hooks";
import { useAuthStore } from "@/stores/auth";
import { ScanStatusBadge } from "@/components/scans/ScanStatusBadge";
import Link from "next/link";
import { Upload, TrendingUp, Clock, Search } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { format } from "date-fns";

const FINDING_COLORS = {
  tumor: "#FF4444",
  lesion: "#FF8800",
  organ: "#44BB44",
  fracture: "#4488FF",
};

function StatCard({ label, value, sub, icon: Icon, color = "electric" }: {
  label: string; value: string; sub?: string; icon: React.FC<any>; color?: string
}) {
  return (
    <div className="card-dark p-6">
      <div className="flex items-start justify-between mb-4">
        <p className="text-gray-400 text-sm">{label}</p>
        <div className="w-9 h-9 rounded-lg bg-electric-600/10 flex items-center justify-center">
          <Icon size={18} className="text-electric-400" />
        </div>
      </div>
      <p className="text-3xl font-bold text-white">{value}</p>
      {sub && <p className="text-gray-500 text-xs mt-1">{sub}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: scansData } = useScans({ per_page: 5 });
  const { data: stats } = useClinicStats();

  const findingsData = stats ? Object.entries(stats.findings_breakdown).map(([name, value]) => ({
    name,
    value,
    color: FINDING_COLORS[name as keyof typeof FINDING_COLORS] || "#888",
  })) : [];

  const monthlyData = [
    { month: "Jan", scans: 18 },
    { month: "Feb", scans: 25 },
    { month: "Mar", scans: 31 },
    { month: "Apr", scans: 22 },
    { month: "May", scans: 38 },
    { month: "Jun", scans: stats?.scans_this_month || 0 },
  ];

  return (
    <DashboardLayout title="Dashboard" subtitle={`Welcome back, ${user?.full_name?.split(" ")[0]}`}>
      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Scans This Month"
          value={`${stats?.scans_this_month || 0}/${user?.scans_limit || 100}`}
          sub="Monthly quota"
          icon={Upload}
        />
        <StatCard
          label="Avg Processing Time"
          value={stats ? `${stats.avg_processing_time_seconds.toFixed(1)}s` : "--"}
          sub="Per scan"
          icon={Clock}
        />
        <StatCard
          label="Regions Detected"
          value={stats ? String(Object.values(stats.findings_breakdown).reduce((a, b) => a + b, 0)) : "--"}
          sub="Total findings"
          icon={Search}
        />
        <StatCard
          label="Accuracy Rate"
          value={stats ? `${stats.accuracy_rate}%` : "--"}
          sub="Model confidence"
          icon={TrendingUp}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        {/* Quick upload */}
        <div className="card-dark p-6">
          <h2 className="text-sm font-semibold text-gray-400 mb-4">Quick Upload</h2>
          <div className="border-2 border-dashed border-navy-700 rounded-xl p-8 text-center hover:border-electric-500/50 transition-colors">
            <Upload size={32} className="mx-auto text-gray-600 mb-3" />
            <p className="text-sm text-gray-400 mb-3">Drop a scan or click to browse</p>
            <Link href="/scans/upload"
              className="bg-electric-600 hover:bg-electric-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors inline-block">
              Upload Scan
            </Link>
          </div>
        </div>

        {/* Findings donut */}
        <div className="card-dark p-6">
          <h2 className="text-sm font-semibold text-gray-400 mb-4">Findings Breakdown</h2>
          {findingsData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={120} height={120}>
                <PieChart>
                  <Pie data={findingsData} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={55}>
                    {findingsData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {findingsData.map((f) => (
                  <div key={f.name} className="flex items-center gap-2 text-xs">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: f.color }} />
                    <span className="text-gray-400 capitalize">{f.name}</span>
                    <span className="text-white font-medium">{f.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-gray-600 text-sm text-center py-8">No data yet</p>
          )}
        </div>

        {/* Monthly volume */}
        <div className="card-dark p-6">
          <h2 className="text-sm font-semibold text-gray-400 mb-4">Monthly Volume</h2>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={monthlyData} barSize={16}>
              <XAxis dataKey="month" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "#082040", border: "1px solid #1A4280", borderRadius: 8 }}
                labelStyle={{ color: "#fff" }}
                itemStyle={{ color: "#4DA6FF" }}
              />
              <Bar dataKey="scans" fill="#1A7FFF" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent scans */}
      <div className="card-dark">
        <div className="flex items-center justify-between p-6 border-b border-navy-800">
          <h2 className="text-sm font-semibold text-white">Recent Scans</h2>
          <Link href="/scans" className="text-electric-400 hover:text-electric-300 text-sm">View all</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy-800">
                {["Patient ID", "Modality", "Region", "Status", "Findings", "Date", "Actions"].map((h) => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {scansData?.scans.map((scan) => (
                <tr key={scan.id} className="hover:bg-navy-800/50 transition-colors">
                  <td className="px-6 py-4 text-sm text-white font-mono">{scan.patient_id}</td>
                  <td className="px-6 py-4">
                    <span className="text-xs bg-navy-700 text-gray-300 px-2 py-1 rounded">{scan.modality}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">{scan.body_region}</td>
                  <td className="px-6 py-4"><ScanStatusBadge status={scan.status} /></td>
                  <td className="px-6 py-4 text-sm text-gray-400">
                    {scan.total_regions_found != null ? scan.total_regions_found : "--"}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {format(new Date(scan.created_at), "MMM d, yyyy")}
                  </td>
                  <td className="px-6 py-4">
                    <Link href={`/scans/${scan.id}`} className="text-electric-400 hover:text-electric-300 text-sm">View</Link>
                  </td>
                </tr>
              ))}
              {(!scansData?.scans || scansData.scans.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-600">
                    No scans yet. <Link href="/scans/upload" className="text-electric-400 hover:underline">Upload your first scan</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
