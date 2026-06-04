"use client";
import { use } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ScanStatusBadge } from "@/components/scans/ScanStatusBadge";
import { FindingCard } from "@/components/scans/FindingCard";
import { useScan, useScanStatus, useDownloadReport, useReprocessScan, useDeleteScan } from "@/lib/api-hooks";
import { useAuthStore } from "@/stores/auth";
import { useState } from "react";
import { Download, RefreshCw, Trash2, AlertTriangle, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import Image from "next/image";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { clsx } from "clsx";

type Params = { id: string };

export default function ScanDetailPage({ params }: { params: Params | Promise<Params> }) {
  const resolvedParams = "then" in params ? use(params as Promise<Params>) : params;
  const { id } = resolvedParams;

  const { user } = useAuthStore();
  const router = useRouter();
  const [imageTab, setImageTab] = useState<"original" | "overlay" | "heatmap">("overlay");

  const { data: scan } = useScan(id);
  const { data: status } = useScanStatus(id, scan?.status === "PROCESSING" || scan?.status === "UPLOADED");

  const currentData = status || scan;

  const downloadReport = useDownloadReport();
  const reprocess = useReprocessScan();
  const deleteScan = useDeleteScan();

  const result = currentData?.result;
  const isProcessing = currentData?.status === "PROCESSING" || currentData?.status === "UPLOADED";
  const isFailed = currentData?.status === "FAILED";
  const isCompleted = currentData?.status === "COMPLETED";

  const getImageUrl = () => {
    if (!result) return null;
    if (imageTab === "overlay") return result.overlay_image_url;
    if (imageTab === "heatmap") return result.heatmap_image_url;
    return null;
  };

  const handleDelete = async () => {
    if (!confirm("Delete this scan permanently?")) return;
    try {
      await deleteScan.mutateAsync(id);
      toast.success("Scan deleted");
      router.push("/scans");
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <DashboardLayout title="Scan Results">
      <div className="grid lg:grid-cols-5 gap-6">
        {/* Image viewer */}
        <div className="lg:col-span-3 card-dark flex flex-col">
          <div className="border-b border-navy-800 flex">
            {(["original", "overlay", "heatmap"] as const).map((tab) => (
              <button key={tab} onClick={() => setImageTab(tab)}
                className={clsx(
                  "px-5 py-3 text-sm font-medium capitalize transition-colors",
                  imageTab === tab ? "text-electric-400 border-b-2 border-electric-500" : "text-gray-500 hover:text-gray-300"
                )}>
                {tab}
              </button>
            ))}
          </div>

          <div className="flex-1 bg-black flex items-center justify-center min-h-80 relative p-4">
            {isProcessing ? (
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-electric-600/30 border-t-electric-500 animate-spin rounded-full mx-auto mb-4" />
                <p className="text-gray-400">Processing... {currentData?.progress_percent || 0}%</p>
                <div className="h-1.5 bg-navy-800 rounded-full mt-3 w-48 mx-auto overflow-hidden">
                  <div className="h-full bg-electric-500 transition-all" style={{ width: `${currentData?.progress_percent || 0}%` }} />
                </div>
              </div>
            ) : isFailed ? (
              <div className="text-center">
                <AlertTriangle size={40} className="text-red-400 mx-auto mb-3" />
                <p className="text-red-400 font-medium">Processing Failed</p>
                <p className="text-gray-500 text-sm mt-1">{currentData?.error_message}</p>
              </div>
            ) : getImageUrl() ? (
              <img
                src={getImageUrl()!}
                alt={imageTab}
                className="max-h-full max-w-full object-contain rounded"
              />
            ) : (
              <div className="text-center text-gray-600">
                <p>{imageTab === "heatmap" ? "Heatmap not available" : "Image not available"}</p>
              </div>
            )}
          </div>
        </div>

        {/* Results panel */}
        <div className="lg:col-span-2 space-y-4">
          {/* Scan metadata */}
          <div className="card-dark p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Scan Info</h3>
              <ScanStatusBadge status={currentData?.status || "UPLOADED"} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                ["Patient ID", scan ? (scan as any).patient_id : "--"],
                ["Modality", scan ? (scan as any).modality : "--"],
                ["Body Region", scan ? (scan as any).body_region : "--"],
                ["Processing Time", currentData?.processing_duration_seconds ? `${currentData.processing_duration_seconds.toFixed(1)}s` : "--"],
                ["Model Version", result?.model_version || "--"],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-gray-500 mb-0.5">{label}</p>
                  <p className="text-gray-200">{value}</p>
                </div>
              ))}
            </div>
            {result && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Confidence Score</span>
                  <span className="text-gray-300">{(result.confidence_score * 100).toFixed(1)}%</span>
                </div>
                <div className="h-1.5 bg-navy-700 rounded-full overflow-hidden">
                  <div className="h-full bg-electric-500 rounded-full" style={{ width: `${result.confidence_score * 100}%` }} />
                </div>
              </div>
            )}
          </div>

          {/* AI Summary */}
          {result?.ai_summary && (
            <div className="card-dark p-5 border-electric-500/20 bg-electric-600/5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-electric-500" />
                <h3 className="text-sm font-semibold text-electric-400">AI Summary</h3>
              </div>
              <p className="text-gray-300 text-sm leading-relaxed">{result.ai_summary}</p>
            </div>
          )}

          {/* Findings */}
          {isCompleted && result && (
            <div className="card-dark p-5">
              <h3 className="text-sm font-semibold text-white mb-4">
                Findings ({result.total_regions_found})
              </h3>
              {result.findings.length === 0 ? (
                <div className="text-center py-6 bg-green-500/5 border border-green-500/20 rounded-lg">
                  <CheckCircle size={24} className="text-green-400 mx-auto mb-2" />
                  <p className="text-green-400 text-sm font-medium">No significant findings</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {result.findings.map((f) => (
                    <FindingCard key={f.region_id} finding={f} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="card-dark p-5 space-y-3">
            {isCompleted && (
              <button
                onClick={() => downloadReport.mutate(id)}
                disabled={downloadReport.isPending}
                className="w-full flex items-center justify-center gap-2 bg-electric-600 hover:bg-electric-500 text-white py-2.5 rounded-xl font-medium text-sm transition-colors disabled:opacity-50">
                <Download size={16} />
                {downloadReport.isPending ? "Generating..." : "Download PDF Report"}
              </button>
            )}
            {user?.role === "admin" && (
              <button
                onClick={() => reprocess.mutate(id)}
                disabled={reprocess.isPending}
                className="w-full flex items-center justify-center gap-2 border border-navy-600 hover:border-electric-500 text-gray-300 hover:text-white py-2.5 rounded-xl font-medium text-sm transition-colors">
                <RefreshCw size={16} />
                Re-process Scan
              </button>
            )}
            <button onClick={handleDelete}
              className="w-full flex items-center justify-center gap-2 border border-navy-700 hover:border-red-500 text-gray-500 hover:text-red-400 py-2.5 rounded-xl font-medium text-sm transition-colors">
              <Trash2 size={16} />
              Delete Scan
            </button>
          </div>

          {/* Disclaimer */}
          <div className="text-xs text-gray-600 leading-relaxed p-3 border border-navy-800 rounded-lg">
            ⚠️ AI-generated results are for decision support only. Must be reviewed by a qualified radiologist before clinical use.
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
