"use client";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useClinicStats } from "@/lib/api-hooks";
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  PieChart, Pie, Cell, XAxis, YAxis, ResponsiveContainer, Tooltip, Legend
} from "recharts";
import { TrendingUp, TrendingDown } from "lucide-react";

const DUMMY_MONTHLY = [
  { month: "Jul", scans: 14 },
  { month: "Aug", scans: 19 },
  { month: "Sep", scans: 28 },
  { month: "Oct", scans: 22 },
  { month: "Nov", scans: 35 },
  { month: "Dec", scans: 41 },
  { month: "Jan", scans: 18 },
  { month: "Feb", scans: 25 },
  { month: "Mar", scans: 31 },
  { month: "Apr", scans: 22 },
  { month: "May", scans: 38 },
  { month: "Jun", scans: 29 },
];

const MODALITY_DATA = [
  { name: "MRI", count: 52, color: "#7C3AED" },
  { name: "CT", count: 38, color: "#0891B2" },
  { name: "XRAY", count: 21, color: "#374151" },
  { name: "Ultrasound", count: 15, color: "#047857" },
];

const REGION_DATA = [
  { name: "Brain", value: 35 },
  { name: "Lung", value: 28 },
  { name: "Liver", value: 18 },
  { name: "Kidney", value: 12 },
  { name: "Other", value: 7 },
];

const STATUS_DATA = [
  { name: "Completed", value: 112, color: "#00C853" },
  { name: "Processing", value: 4, color: "#1A7FFF" },
  { name: "Failed", value: 8, color: "#FF3B3B" },
];

const TOOLTIP_STYLE = {
  contentStyle: { background: "#082040", border: "1px solid #1A4280", borderRadius: 8, fontSize: 12 },
  labelStyle: { color: "#fff" },
  itemStyle: { color: "#4DA6FF" },
};

function StatCard({ label, value, trend }: { label: string; value: string; trend?: number }) {
  return (
    <div className="card-dark p-5">
      <p className="text-gray-500 text-xs mb-2">{label}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
      {trend != null && (
        <div className={`flex items-center gap-1 text-xs mt-1 ${trend >= 0 ? "text-green-400" : "text-red-400"}`}>
          {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {Math.abs(trend)}% vs last month
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: stats } = useClinicStats();

  return (
    <DashboardLayout title="Analytics">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Scans" value={String(stats?.total_scans || 126)} trend={12} />
        <StatCard label="This Month" value={String(stats?.scans_this_month || 29)} trend={-8} />
        <StatCard label="Most Common Finding" value="Tumor" />
        <StatCard label="Fastest Processing" value="34s" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Monthly trend */}
        <div className="card-dark p-6">
          <h3 className="text-sm font-semibold text-white mb-4">Monthly Scan Volume (12 months)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={DUMMY_MONTHLY}>
              <XAxis dataKey="month" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip {...TOOLTIP_STYLE} />
              <Line type="monotone" dataKey="scans" stroke="#1A7FFF" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Processing time */}
        <div className="card-dark p-6">
          <h3 className="text-sm font-semibold text-white mb-4">Avg Processing Time Trend</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={DUMMY_MONTHLY.map((m, i) => ({ ...m, time: 120 - i * 3 }))}>
              <XAxis dataKey="month" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} unit="s" />
              <Tooltip {...TOOLTIP_STYLE} />
              <Area type="monotone" dataKey="time" stroke="#4DA6FF" fill="#1A7FFF20" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Modality distribution */}
        <div className="card-dark p-6">
          <h3 className="text-sm font-semibold text-white mb-4">Modality Distribution</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={MODALITY_DATA} barSize={28}>
              <XAxis dataKey="name" tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip {...TOOLTIP_STYLE} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {MODALITY_DATA.map((entry, index) => (
                  <Cell key={index} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status breakdown */}
        <div className="card-dark p-6">
          <h3 className="text-sm font-semibold text-white mb-4">Scan Status Breakdown</h3>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width={120} height={120}>
              <PieChart>
                <Pie data={STATUS_DATA} dataKey="value" cx="50%" cy="50%" innerRadius={35} outerRadius={55}>
                  {STATUS_DATA.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {STATUS_DATA.map((s) => (
                <div key={s.name} className="flex items-center gap-2 text-xs">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-gray-400">{s.name}</span>
                  <span className="text-white font-medium">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Body region */}
        <div className="card-dark p-6">
          <h3 className="text-sm font-semibold text-white mb-4">Body Region Distribution</h3>
          <div className="space-y-3">
            {REGION_DATA.map((r) => (
              <div key={r.name}>
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>{r.name}</span>
                  <span className="text-gray-300">{r.value}</span>
                </div>
                <div className="h-1.5 bg-navy-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-electric-500 rounded-full"
                    style={{ width: `${(r.value / REGION_DATA[0].value) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
