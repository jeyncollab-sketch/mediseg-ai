import { clsx } from "clsx";

const CONFIG: Record<string, { label: string; classes: string }> = {
  UPLOADED: { label: "Uploaded", classes: "bg-gray-500/20 text-gray-400 border-gray-600" },
  PROCESSING: { label: "Processing", classes: "bg-blue-500/20 text-blue-400 border-blue-500/40 animate-pulse" },
  COMPLETED: { label: "Completed", classes: "bg-green-500/20 text-green-400 border-green-500/40" },
  FAILED: { label: "Failed", classes: "bg-red-500/20 text-red-400 border-red-500/40" },
};

export function ScanStatusBadge({ status }: { status: string }) {
  const cfg = CONFIG[status] || CONFIG.UPLOADED;
  return (
    <span className={clsx("inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border", cfg.classes)}>
      {cfg.label}
    </span>
  );
}
