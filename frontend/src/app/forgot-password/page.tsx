"use client";
import { useState } from "react";
import Link from "next/link";
import { Brain } from "lucide-react";
import api from "@/lib/api";
import toast from "react-hot-toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/api/v1/auth/forgot-password", { email });
      setSent(true);
    } catch {
      toast.error("Failed to send reset link");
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
          {sent ? (
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
                <span className="text-green-400 text-2xl">✓</span>
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Check your email</h2>
              <p className="text-gray-400 text-sm">If an account exists for {email}, you'll receive a reset link shortly.</p>
              <Link href="/login" className="text-electric-400 hover:text-electric-300 text-sm mt-4 inline-block">Back to login</Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-white mb-2">Forgot password?</h1>
              <p className="text-gray-400 mb-8 text-sm">Enter your email and we'll send you a reset link.</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required
                    placeholder="doctor@clinic.com"
                    className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full bg-electric-600 hover:bg-electric-500 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 flex items-center justify-center">
                  {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Send Reset Link"}
                </button>
              </form>
              <Link href="/login" className="block text-center text-electric-400 hover:text-electric-300 text-sm mt-4">Back to login</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
