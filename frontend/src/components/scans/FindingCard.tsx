import type { Finding } from "@/types";
import { clsx } from "clsx";

const SEVERITY_COLORS = {
  high: "text-red-400 bg-red-500/10 border-red-500/30",
  medium: "text-orange-400 bg-orange-500/10 border-orange-500/30",
  low: "text-green-400 bg-green-500/10 border-green-500/30",
};

export function FindingCard({ finding }: { finding: Finding }) {
  return (
    <div className="bg-navy-800 border border-navy-700 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: finding.color_hex }} />
          <span className="text-sm font-semibold text-white">{finding.name}</span>
        </div>
        <span className={clsx("text-xs px-2 py-0.5 rounded-full border capitalize", SEVERITY_COLORS[finding.severity])}>
          {finding.severity}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-gray-400 mb-3">
        <div>
          <span className="text-gray-500">Label</span>
          <p className="text-gray-300 capitalize">{finding.label}</p>
        </div>
        {finding.area_mm2 && (
          <div>
            <span className="text-gray-500">Area</span>
            <p className="text-gray-300">{finding.area_mm2} mm²</p>
          </div>
        )}
        {finding.volume_mm3 && (
          <div>
            <span className="text-gray-500">Volume</span>
            <p className="text-gray-300">{finding.volume_mm3} mm³</p>
          </div>
        )}
      </div>
      <div className="mb-2">
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>Confidence</span>
          <span className="text-gray-300">{(finding.confidence * 100).toFixed(1)}%</span>
        </div>
        <div className="h-1.5 bg-navy-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-electric-500 transition-all"
            style={{ width: `${finding.confidence * 100}%` }}
          />
        </div>
      </div>
      {finding.organ_contacts.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {finding.organ_contacts.map((o) => (
            <span key={o} className="text-xs bg-navy-700 text-gray-400 px-2 py-0.5 rounded-full">{o}</span>
          ))}
        </div>
      )}
    </div>
  );
}
