"use client";
import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Brain } from "lucide-react";
import api from "@/lib/api";
import toast from "react-hot-toast";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords don't match");
      return;
    }
    setLoading(true);
    try {
      await api.post("/api/v1/auth/reset-password", { token, new_password: password });
      toast.success("Password reset successfully");
      router.push("/login");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-electric-600 flex items-center justify-center">
            <Brain size={22} className="text-white" />
          </div>
          <span className="text-2xl font-bold text-white">MediSeg AI</span>
        </div>
        <div className="card-dark p-8">
          <h1 className="text-2xl font-bold text-white mb-2">Reset password</h1>
          <p className="text-gray-400 mb-8 text-sm">Enter your new password below.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">New Password</label>
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required
                placeholder="••••••••"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Confirm Password</label>
              <input value={confirm} onChange={(e) => setConfirm(e.target.value)} type="password" required
                placeholder="••••••••"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-electric-600 hover:bg-electric-500 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 flex items-center justify-center">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Reset Password"}
            </button>
          </form>
          <Link href="/login" className="block text-center text-electric-400 hover:text-electric-300 text-sm mt-4">Back to login</Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-navy-950 flex items-center justify-center"><div className="w-8 h-8 border-2 border-electric-500 border-t-transparent rounded-full animate-spin" /></div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
