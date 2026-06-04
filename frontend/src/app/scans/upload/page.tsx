"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { UploadZone } from "@/components/scans/UploadZone";
import { useUploadScan, useScanStatus } from "@/lib/api-hooks";
import { CheckCircle, Loader2 } from "lucide-react";

const schema = z.object({
  patient_id: z.string().min(1, "Patient ID required"),
  modality: z.string().min(1, "Select modality"),
  body_region: z.string().min(1, "Select body region"),
});
type FormData = z.infer<typeof schema>;

const STEPS = ["Upload File", "Scan Details", "Processing"];
const PROCESSING_STEPS = [
  "Uploading scan...",
  "Analyzing image...",
  "Detecting regions...",
  "Generating report...",
];

function ProcessingScreen({ scanId }: { scanId: string }) {
  const router = useRouter();
  const { data } = useScanStatus(scanId, true);

  const stepIdx = data?.progress_percent
    ? Math.min(Math.floor((data.progress_percent / 100) * PROCESSING_STEPS.length), PROCESSING_STEPS.length - 1)
    : 0;

  if (data?.status === "COMPLETED") {
    router.push(`/scans/${scanId}`);
    return null;
  }

  if (data?.status === "FAILED") {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
          <span className="text-red-400 text-2xl">✗</span>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Processing Failed</h3>
        <p className="text-gray-400 text-sm">{data.error_message || "An error occurred during processing"}</p>
      </div>
    );
  }

  return (
    <div className="text-center py-12">
      <div className="w-20 h-20 rounded-full border-4 border-electric-600/30 border-t-electric-500 animate-spin mx-auto mb-6" />
      <h3 className="text-xl font-semibold text-white mb-2">Processing Your Scan</h3>
      <p className="text-electric-400 mb-8">{PROCESSING_STEPS[stepIdx]}</p>

      <div className="max-w-xs mx-auto">
        <div className="h-2 bg-navy-700 rounded-full overflow-hidden mb-2">
          <div
            className="h-full bg-electric-500 rounded-full transition-all duration-500"
            style={{ width: `${data?.progress_percent || 5}%` }}
          />
        </div>
        <p className="text-gray-500 text-xs">{data?.progress_percent || 5}%</p>
      </div>

      <div className="mt-8 space-y-2">
        {PROCESSING_STEPS.map((step, i) => (
          <div key={step} className={`flex items-center gap-2 text-sm ${i <= stepIdx ? "text-white" : "text-gray-600"}`}>
            {i < stepIdx ? (
              <CheckCircle size={16} className="text-green-400" />
            ) : i === stepIdx ? (
              <Loader2 size={16} className="animate-spin text-electric-400" />
            ) : (
              <div className="w-4 h-4 rounded-full border border-navy-600" />
            )}
            {step}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function UploadPage() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [scanId, setScanId] = useState<string | null>(null);
  const upload = useUploadScan();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { modality: "", body_region: "" },
  });

  const onNext = () => {
    if (step === 0 && !file) {
      toast.error("Please select a file first");
      return;
    }
    setStep(step + 1);
  };

  const onSubmit = async (data: FormData) => {
    if (!file) return;
    setStep(2);
    try {
      const result = await upload.mutateAsync({
        file,
        ...data,
        onProgress: setUploadProgress,
      });
      setScanId(result.scan_id);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Upload failed");
      setStep(1);
    }
  };

  return (
    <DashboardLayout title="Upload Scan">
      <div className="max-w-2xl mx-auto">
        {/* Step indicator */}
        <div className="flex items-center mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center">
              <div className={`flex items-center gap-2 ${i <= step ? "text-electric-400" : "text-gray-600"}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold border-2 ${i < step ? "bg-electric-600 border-electric-600 text-white" : i === step ? "border-electric-500 text-electric-400" : "border-navy-700 text-gray-600"}`}>
                  {i < step ? "✓" : i + 1}
                </div>
                <span className="text-sm font-medium">{s}</span>
              </div>
              {i < STEPS.length - 1 && <div className={`mx-4 h-0.5 w-12 ${i < step ? "bg-electric-500" : "bg-navy-700"}`} />}
            </div>
          ))}
        </div>

        <div className="card-dark p-8">
          {step === 0 && (
            <div>
              <h2 className="text-lg font-semibold text-white mb-6">Select Scan File</h2>
              <UploadZone file={file} onFile={setFile} onClear={() => setFile(null)} />
              <button onClick={onNext} className="mt-6 w-full bg-electric-600 hover:bg-electric-500 text-white py-3 rounded-xl font-semibold transition-colors">
                Continue
              </button>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={handleSubmit(onSubmit)}>
              <h2 className="text-lg font-semibold text-white mb-6">Scan Details</h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Patient ID (anonymized)</label>
                  <input {...register("patient_id")} placeholder="e.g. PT-2025-001"
                    className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
                  {errors.patient_id && <p className="text-red-400 text-xs mt-1">{errors.patient_id.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Modality</label>
                  <select {...register("modality")}
                    className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500">
                    <option value="">Select modality</option>
                    {["MRI", "CT", "XRAY", "ULTRASOUND"].map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  {errors.modality && <p className="text-red-400 text-xs mt-1">{errors.modality.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Body Region</label>
                  <select {...register("body_region")}
                    className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500">
                    <option value="">Select region</option>
                    {["BRAIN", "LUNG", "LIVER", "KIDNEY", "PROSTATE", "BREAST", "SPINE", "PELVIS", "ABDOMEN", "OTHER"].map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  {errors.body_region && <p className="text-red-400 text-xs mt-1">{errors.body_region.message}</p>}
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => setStep(0)}
                  className="flex-1 border border-navy-600 text-gray-300 py-3 rounded-xl font-medium hover:border-navy-500 transition-colors">
                  Back
                </button>
                <button type="submit"
                  className="flex-1 bg-electric-600 hover:bg-electric-500 text-white py-3 rounded-xl font-semibold transition-colors">
                  Upload & Analyze
                </button>
              </div>
            </form>
          )}

          {step === 2 && scanId && <ProcessingScreen scanId={scanId} />}
          {step === 2 && !scanId && (
            <div className="text-center py-12">
              <div className="w-20 h-20 rounded-full border-4 border-electric-600/30 border-t-electric-500 animate-spin mx-auto mb-4" />
              <p className="text-gray-400">Uploading... {uploadProgress}%</p>
              <div className="h-2 bg-navy-700 rounded-full overflow-hidden mt-4 max-w-xs mx-auto">
                <div className="h-full bg-electric-500 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
