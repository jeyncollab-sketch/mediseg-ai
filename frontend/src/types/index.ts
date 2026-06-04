export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "radiologist" | "clinician" | "billing";
  subscription_tier: "standard" | "professional" | "enterprise";
  scans_used_this_month: number;
  scans_limit: number;
  clinic_id: string | null;
  is_verified: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface Finding {
  region_id: string;
  label: string;
  name: string;
  confidence: number;
  color_hex: string;
  area_mm2: number | null;
  volume_mm3: number | null;
  bounding_box: { x: number; y: number; w: number; h: number };
  organ_contacts: string[];
  severity: "low" | "medium" | "high";
}

export interface SegmentationResult {
  id: string;
  scan_id: string;
  model_version: string;
  confidence_score: number;
  findings: Finding[];
  total_regions_found: number;
  total_tumor_volume_mm3: number | null;
  ai_summary: string;
  overlay_image_url: string | null;
  heatmap_image_url: string | null;
  report_download_url: string | null;
  created_at: string;
}

export interface Scan {
  id: string;
  patient_id: string;
  modality: "MRI" | "CT" | "XRAY" | "ULTRASOUND";
  body_region: string;
  status: "UPLOADED" | "PROCESSING" | "COMPLETED" | "FAILED";
  total_regions_found: number | null;
  confidence_score: number | null;
  created_at: string;
  processing_duration_seconds: number | null;
}

export interface ScanStatus {
  scan_id: string;
  status: "UPLOADED" | "PROCESSING" | "COMPLETED" | "FAILED";
  progress_percent: number;
  processing_duration_seconds: number | null;
  error_message: string | null;
  result: SegmentationResult | null;
}

export interface Clinic {
  id: string;
  name: string;
  subscription_tier: string;
  members: User[];
  is_active: boolean;
  created_at: string;
}

export interface ClinicStats {
  total_scans: number;
  scans_this_month: number;
  scans_this_week: number;
  avg_processing_time_seconds: number;
  accuracy_rate: number;
  most_common_modality: string;
  most_common_region: string;
  findings_breakdown: Record<string, number>;
  monthly_scan_trend: { month: string; count: number }[];
}
