"use client";
import { useDropzone } from "react-dropzone";
import { Upload, FileImage, X } from "lucide-react";
import { clsx } from "clsx";

const ACCEPTED = {
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "application/dicom": [".dcm", ".dicom"],
  "application/octet-stream": [".nii", ".gz"],
};

interface UploadZoneProps {
  onFile: (file: File) => void;
  file: File | null;
  onClear: () => void;
  maxSizeMb?: number;
}

export function UploadZone({ onFile, file, onClear, maxSizeMb = 100 }: UploadZoneProps) {
  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    accept: ACCEPTED,
    maxSize: maxSizeMb * 1024 * 1024,
    maxFiles: 1,
    onDropAccepted: ([f]) => onFile(f),
  });

  if (file) {
    return (
      <div className="border-2 border-electric-500/40 rounded-xl p-8 bg-electric-600/5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-electric-600/20 flex items-center justify-center">
            <FileImage size={24} className="text-electric-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-medium truncate">{file.name}</p>
            <p className="text-gray-500 text-sm">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
          </div>
          <button onClick={onClear} className="text-gray-500 hover:text-red-400 transition-colors">
            <X size={20} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        {...getRootProps()}
        className={clsx(
          "border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors",
          isDragActive
            ? "border-electric-500 bg-electric-600/10"
            : "border-navy-600 hover:border-electric-500/60 hover:bg-navy-800/50"
        )}
      >
        <input {...getInputProps()} />
        <Upload size={40} className="mx-auto mb-4 text-gray-500" />
        <p className="text-white font-semibold mb-2">
          {isDragActive ? "Drop your scan here" : "Drag & drop your scan"}
        </p>
        <p className="text-gray-500 text-sm mb-4">or click to browse files</p>
        <p className="text-xs text-gray-600">Supports: DICOM (.dcm), PNG, JPEG, NIfTI (.nii, .nii.gz) — Max {maxSizeMb}MB</p>
      </div>
      {fileRejections.length > 0 && (
        <p className="text-red-400 text-sm mt-2">
          {fileRejections[0].errors[0].message}
        </p>
      )}
    </div>
  );
}
