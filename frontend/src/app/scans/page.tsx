"use client";
import { useState } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ScanStatusBadge } from "@/components/scans/ScanStatusBadge";
import { useScans, useDeleteScan } from "@/lib/api-hooks";
import { Upload, Trash2, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";

export default function ScansPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [modality, setModality] = useState("");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useScans({
    page,
    per_page: 20,
    status: status || undefined,
    modality: modality || undefined,
    search: search || undefined,
  });

  const deleteScan = useDeleteScan();

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm("Delete this scan? This cannot be undone.")) return;
    try {
      await deleteScan.mutateAsync(id);
      toast.success("Scan deleted");
    } catch {
      toast.error("Failed to delete scan");
    }
  };

  return (
    <DashboardLayout title="All Scans">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by patient ID..."
          className="bg-navy-900 border border-navy-700 text-white rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600 w-48"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="bg-navy-900 border border-navy-700 text-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-electric-500">
          <option value="">All statuses</option>
          {["UPLOADED", "PROCESSING", "COMPLETED", "FAILED"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={modality} onChange={(e) => setModality(e.target.value)}
          className="bg-navy-900 border border-navy-700 text-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-electric-500">
          <option value="">All modalities</option>
          {["MRI", "CT", "XRAY", "ULTRASOUND"].map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <div className="ml-auto">
          <Link href="/scans/upload"
            className="flex items-center gap-2 bg-electric-600 hover:bg-electric-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Upload size={16} /> Upload Scan
          </Link>
        </div>
      </div>

      <div className="card-dark overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-navy-800">
                {["Patient ID", "Modality", "Body Region", "Status", "Findings", "Confidence", "Date", "Time", "Actions"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {isLoading && Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {Array.from({ length: 9 }).map((_, j) => (
                    <td key={j} className="px-5 py-4">
                      <div className="h-4 bg-navy-800 rounded w-full" />
                    </td>
                  ))}
                </tr>
              ))}
              {data?.scans.map((scan) => (
                <tr key={scan.id} className="hover:bg-navy-800/40 transition-colors">
                  <td className="px-5 py-4 text-sm text-white font-mono">{scan.patient_id}</td>
                  <td className="px-5 py-4">
                    <span className="text-xs bg-navy-700 text-gray-300 px-2 py-1 rounded">{scan.modality}</span>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-400">{scan.body_region}</td>
                  <td className="px-5 py-4"><ScanStatusBadge status={scan.status} /></td>
                  <td className="px-5 py-4 text-sm text-gray-400">{scan.total_regions_found ?? "--"}</td>
                  <td className="px-5 py-4 text-sm text-gray-400">
                    {scan.confidence_score != null ? `${(scan.confidence_score * 100).toFixed(1)}%` : "--"}
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-500">{format(new Date(scan.created_at), "MMM d, yyyy")}</td>
                  <td className="px-5 py-4 text-sm text-gray-500">
                    {scan.processing_duration_seconds ? `${scan.processing_duration_seconds.toFixed(1)}s` : "--"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Link href={`/scans/${scan.id}`} className="text-electric-400 hover:text-electric-300">
                        <Eye size={16} />
                      </Link>
                      <button onClick={(e) => handleDelete(scan.id, e)} className="text-gray-600 hover:text-red-400 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && (!data?.scans || data.scans.length === 0) && (
                <tr>
                  <td colSpan={9} className="px-5 py-16 text-center text-gray-600">
                    <Upload size={32} className="mx-auto mb-3 text-gray-700" />
                    <p>No scans found.</p>
                    <Link href="/scans/upload" className="text-electric-400 hover:underline text-sm mt-1 inline-block">Upload your first scan</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {data && data.total_pages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-navy-800">
            <p className="text-xs text-gray-500">
              Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, data.total)} of {data.total}
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage(page - 1)} disabled={page <= 1}
                className="w-8 h-8 rounded-lg border border-navy-700 flex items-center justify-center text-gray-400 hover:text-white disabled:opacity-40 transition-colors">
                <ChevronLeft size={16} />
              </button>
              <span className="text-sm text-gray-400">{page} / {data.total_pages}</span>
              <button onClick={() => setPage(page + 1)} disabled={page >= data.total_pages}
                className="w-8 h-8 rounded-lg border border-navy-700 flex items-center justify-center text-gray-400 hover:text-white disabled:opacity-40 transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
