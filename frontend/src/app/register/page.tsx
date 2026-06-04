"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Brain } from "lucide-react";
import { useRegister } from "@/lib/api-hooks";

const schema = z.object({
  full_name: z.string().min(2, "Name required"),
  email: z.string().email("Invalid email"),
  password: z.string()
    .min(8, "Min 8 characters")
    .regex(/[A-Z]/, "Must contain uppercase")
    .regex(/\d/, "Must contain a number"),
  confirm_password: z.string(),
  clinic_name: z.string().min(2, "Clinic name required"),
  terms: z.boolean().refine((v) => v === true, "You must accept the terms"),
}).refine((d) => d.password === d.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
});

type FormData = z.infer<typeof schema>;

function PasswordStrength({ password }: { password: string }) {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /\d/.test(password),
    password.length >= 12,
  ];
  const score = checks.filter(Boolean).length;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-500"];

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i <= score ? colors[score] : "bg-navy-700"}`} />
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-1">{labels[score]}</p>
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const register_ = useRegister();

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const password = watch("password", "");

  const onSubmit = async (data: FormData) => {
    try {
      await register_.mutateAsync({
        email: data.email,
        password: data.password,
        full_name: data.full_name,
        clinic_name: data.clinic_name,
      });
      toast.success("Welcome to MediSeg AI!");
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="w-10 h-10 rounded-xl bg-electric-600 flex items-center justify-center">
            <Brain size={22} className="text-white" />
          </div>
          <span className="text-2xl font-bold text-white">MediSeg AI</span>
        </div>

        <div className="card-dark p-8">
          <h1 className="text-2xl font-bold text-white mb-2">Create account</h1>
          <p className="text-gray-400 mb-8 text-sm">Start your 30-day free trial. No credit card required.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
              <input {...register("full_name")} placeholder="Dr. Jane Smith"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
              {errors.full_name && <p className="text-red-400 text-xs mt-1">{errors.full_name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Clinic Name</label>
              <input {...register("clinic_name")} placeholder="City Oncology Centre"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
              {errors.clinic_name && <p className="text-red-400 text-xs mt-1">{errors.clinic_name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
              <input {...register("email")} type="email" placeholder="doctor@clinic.com"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
              <input {...register("password")} type="password" placeholder="••••••••"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
              <PasswordStrength password={password} />
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Confirm Password</label>
              <input {...register("confirm_password")} type="password" placeholder="••••••••"
                className="w-full bg-navy-800 border border-navy-600 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-electric-500 placeholder-gray-600" />
              {errors.confirm_password && <p className="text-red-400 text-xs mt-1">{errors.confirm_password.message}</p>}
            </div>

            <label className="flex items-start gap-3 text-sm text-gray-400 cursor-pointer">
              <input {...register("terms")} type="checkbox" className="rounded mt-0.5 flex-shrink-0" />
              <span>I agree to the <Link href="#" className="text-electric-400 hover:underline">Terms of Service</Link> and <Link href="#" className="text-electric-400 hover:underline">Privacy Policy</Link>. I understand MediSeg AI is a clinical decision-support tool only.</span>
            </label>
            {errors.terms && <p className="text-red-400 text-xs">{errors.terms.message}</p>}

            <button type="submit" disabled={isSubmitting}
              className="w-full bg-electric-600 hover:bg-electric-500 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2">
              {isSubmitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Create Account"}
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-electric-400 hover:text-electric-300">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
