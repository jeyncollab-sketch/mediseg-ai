"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "./api";
import { useAuthStore } from "@/stores/auth";
import type { User, TokenResponse, Scan, ScanStatus, Clinic, ClinicStats } from "@/types";

// Auth hooks
export function useCurrentUser() {
  const { isAuthenticated } = useAuthStore();
  return useQuery<User>({
    queryKey: ["me"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/auth/me");
      return data;
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLogin() {
  const { setAuth } = useAuthStore();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const { data } = await api.post<TokenResponse>("/api/v1/auth/login", credentials);
      return data;
    },
    onSuccess: async (data) => {
      const { data: user } = await api.get<User>("/api/v1/auth/me", {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      setAuth(user, data.access_token, data.refresh_token);
      qc.setQueryData(["me"], user);
    },
  });
}

export function useRegister() {
  const { setAuth } = useAuthStore();
  return useMutation({
    mutationFn: async (body: { email: string; password: string; full_name: string; clinic_name: string }) => {
      const { data } = await api.post<TokenResponse>("/api/v1/auth/register", body);
      return data;
    },
    onSuccess: async (data) => {
      const { data: user } = await api.get<User>("/api/v1/auth/me", {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      setAuth(user, data.access_token, data.refresh_token);
    },
  });
}

export function useLogout() {
  const { clearAuth } = useAuthStore();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await api.post("/api/v1/auth/logout");
    },
    onSettled: () => {
      clearAuth();
      qc.clear();
    },
  });
}

// Scan hooks
export function useScans(filters?: Record<string, string | number | undefined>) {
  return useQuery<{ scans: Scan[]; total: number; page: number; per_page: number; total_pages: number }>({
    queryKey: ["scans", filters],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/scans/", { params: filters });
      return data;
    },
  });
}

export function useScan(id: string) {
  return useQuery<ScanStatus>({
    queryKey: ["scan", id],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/scans/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useScanStatus(id: string, enabled: boolean) {
  return useQuery<ScanStatus>({
    queryKey: ["scan-status", id],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/scans/${id}/status`);
      return data;
    },
    enabled: enabled && !!id,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.status === "COMPLETED" || data.status === "FAILED") return false;
      return 2000;
    },
  });
}

export function useUploadScan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      file,
      patient_id,
      modality,
      body_region,
      onProgress,
    }: {
      file: File;
      patient_id: string;
      modality: string;
      body_region: string;
      onProgress?: (percent: number) => void;
    }) => {
      const form = new FormData();
      form.append("file", file);
      form.append("patient_id", patient_id);
      form.append("modality", modality);
      form.append("body_region", body_region);

      const { data } = await api.post("/api/v1/scans/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) => {
          if (e.total && onProgress) {
            onProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["scans"] });
    },
  });
}

export function useDeleteScan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/v1/scans/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["scans"] });
    },
  });
}

export function useReprocessScan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/api/v1/scans/${id}/reprocess`);
      return data;
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["scan", id] });
    },
  });
}

export function useDownloadReport() {
  return useMutation({
    mutationFn: async (scanId: string) => {
      const { data } = await api.get(`/api/v1/scans/${scanId}/report`);
      window.open(data.report_url, "_blank");
      return data;
    },
  });
}

// Clinic hooks
export function useClinic() {
  return useQuery<Clinic>({
    queryKey: ["clinic"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/clinic/");
      return data;
    },
  });
}

export function useClinicStats() {
  return useQuery<ClinicStats>({
    queryKey: ["clinic-stats"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/clinic/stats");
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useClinicMembers() {
  return useQuery({
    queryKey: ["clinic-members"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/clinic/members");
      return data as User[];
    },
  });
}

export function useInviteMember() {
  return useMutation({
    mutationFn: async (body: { email: string; role: string }) => {
      const { data } = await api.post("/api/v1/clinic/invite", body);
      return data;
    },
  });
}

// Billing hooks
export function usePlans() {
  return useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/billing/plans");
      return data.plans;
    },
  });
}

export function useSubscription() {
  return useQuery({
    queryKey: ["subscription"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/billing/subscription");
      return data;
    },
  });
}

export function useCreateCheckout() {
  return useMutation({
    mutationFn: async (plan: string) => {
      const { data } = await api.post("/api/v1/billing/checkout", { plan });
      return data;
    },
    onSuccess: (data) => {
      if (data.checkout_url) window.location.href = data.checkout_url;
    },
  });
}

export function useBillingPortal() {
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/billing/portal");
      return data;
    },
    onSuccess: (data) => {
      if (data.portal_url) window.location.href = data.portal_url;
    },
  });
}
