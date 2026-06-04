"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Brain, Zap, Shield, FileText, Activity, Users, ChevronRight, Check } from "lucide-react";

const STATS = [
  { label: "Scans Processed", value: "12,847" },
  { label: "Clinics Worldwide", value: "89" },
  { label: "Accuracy Rate", value: "94.7%" },
  { label: "Avg Processing Time", value: "1.8 min" },
];

const FEATURES = [
  { icon: Brain, title: "Multi-Modality AI", desc: "Supports MRI, CT, X-Ray, and Ultrasound scans with specialised models for each." },
  { icon: Activity, title: "Organ Contact Detection", desc: "Identifies which organs a detected mass is in contact with for surgical planning." },
  { icon: Shield, title: "HIPAA Compliant", desc: "Full audit logging, anonymised patient data, encrypted storage. Built for clinical use." },
  { icon: FileText, title: "Exportable Reports", desc: "Clinically formatted PDF reports with overlay images, measurements, and AI summary." },
  { icon: Zap, title: "Real-time Processing", desc: "AI segmentation completes in under 2 minutes, dramatically faster than manual contouring." },
  { icon: Users, title: "Team Collaboration", desc: "Role-based access for radiologists, clinicians, and billing staff in one platform." },
];

const PLANS = [
  {
    name: "Standard", price: "$500", period: "/month",
    scans: "100 scans/month",
    features: ["Brain & Lung segmentation", "PDF reports", "Email support", "2 team members"],
    highlighted: false,
  },
  {
    name: "Professional", price: "$1,500", period: "/month",
    scans: "500 scans/month",
    features: ["All modalities", "PACS integration", "Priority support", "Training", "10 team members"],
    highlighted: true,
  },
  {
    name: "Enterprise", price: "Custom", period: "",
    scans: "Unlimited scans",
    features: ["Everything in Pro", "API access", "Dedicated manager", "Custom SLA", "Unlimited team"],
    highlighted: false,
  },
];

function ScanAnimation() {
  const [regions, setRegions] = useState<{ x: number; y: number; color: string; label: string }[]>([]);

  useEffect(() => {
    const demoRegions: { x: number; y: number; color: string; label: string }[] = [
      { x: 40, y: 35, color: "#FF4444", label: "Tumor" },
      { x: 65, y: 55, color: "#FF8800", label: "Lesion" },
      { x: 30, y: 60, color: "#44BB44", label: "Organ" },
    ];
    let i = 0;
    const timer = setInterval(() => {
      if (i < demoRegions.length) {
        const region = demoRegions[i];
        if (region) setRegions((prev) => [...prev, region]);
        i++;
      } else {
        setRegions([]);
        i = 0;
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-72 h-72 rounded-xl overflow-hidden border border-electric-500/30 bg-navy-900">
      {/* Simulated scan grid */}
      <div className="absolute inset-0 opacity-20">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="border-b border-electric-500/20" style={{ height: "12.5%" }} />
        ))}
      </div>
      {/* Brain silhouette mock */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-40 h-44 rounded-[50%] border-2 border-gray-600/40 opacity-30" />
        <div className="absolute w-32 h-36 rounded-[50%] border border-gray-500/30 opacity-20" />
      </div>
      {/* Animated regions */}
      {regions.map((r, i) => (
        <div
          key={i}
          className="absolute transition-all duration-500"
          style={{ left: `${r.x}%`, top: `${r.y}%`, transform: "translate(-50%,-50%)" }}
        >
          <div
            className="w-10 h-8 rounded-full animate-pulse"
            style={{ backgroundColor: r.color, opacity: 0.6 }}
          />
          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-xs font-medium whitespace-nowrap"
            style={{ color: r.color }}>
            {r.label}
          </span>
        </div>
      ))}
      {/* Scanning line */}
      <div className="absolute inset-x-0 h-0.5 bg-electric-400/50 animate-bounce" style={{ top: "50%" }} />
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-navy-950 text-white">
      {/* Nav */}
      <nav className="border-b border-navy-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-electric-600 flex items-center justify-center">
            <Brain size={18} className="text-white" />
          </div>
          <span className="text-xl font-bold">MediSeg AI</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-gray-400 hover:text-white transition-colors text-sm">Sign in</Link>
          <Link href="/register"
            className="bg-electric-600 hover:bg-electric-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            Start Free Trial
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 py-24 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-2 bg-electric-600/10 border border-electric-600/20 rounded-full px-4 py-1.5 text-electric-400 text-sm mb-6">
              <Zap size={14} /> AI-Powered Segmentation
            </div>
            <h1 className="text-5xl font-bold leading-tight mb-6">
              AI-Powered Tumor Segmentation{" "}
              <span className="text-gradient">in Under 2 Minutes</span>
            </h1>
            <p className="text-lg text-gray-400 mb-8 leading-relaxed">
              Manual tumor contouring takes 40+ minutes per scan and is prone to inter-reader variability.
              MediSeg AI delivers consistent, quantified segmentation results in under 2 minutes —
              giving radiologists more time for what matters.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/register"
                className="bg-electric-600 hover:bg-electric-500 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 transition-colors">
                Start Free Trial <ChevronRight size={18} />
              </Link>
              <button className="border border-navy-600 hover:border-electric-500 text-gray-300 hover:text-white px-6 py-3 rounded-xl font-medium transition-colors">
                Watch Demo
              </button>
            </div>
          </div>
          <div className="flex justify-center">
            <ScanAnimation />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-navy-800 py-12 bg-navy-900/50">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-center text-gray-500 text-sm mb-8">Trusted by oncology clinics in 3 continents</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <div className="text-3xl font-bold text-electric-400">{s.value}</div>
                <div className="text-gray-500 text-sm mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-16">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { step: "01", title: "Upload Scan", desc: "Drag & drop DICOM, PNG, JPEG, or NIfTI files. Supports MRI, CT, X-Ray, and Ultrasound." },
            { step: "02", title: "AI Analyzes", desc: "Our UNet model segments tumors, lesions, and organs with confidence scoring in real-time." },
            { step: "03", title: "Report Ready", desc: "Download a clinically formatted PDF report with overlays, measurements, and AI summary." },
          ].map((item) => (
            <div key={item.step} className="card-dark p-6 relative">
              <div className="text-6xl font-black text-navy-700 absolute top-4 right-4">{item.step}</div>
              <h3 className="text-xl font-semibold mb-3 text-electric-400">{item.title}</h3>
              <p className="text-gray-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 bg-navy-900/30">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16">Built for Clinical Workflows</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title} className="card-dark p-6 hover:border-electric-500/40 transition-colors">
                <f.icon size={28} className="text-electric-400 mb-4" />
                <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-24 px-6 max-w-7xl mx-auto" id="pricing">
        <h2 className="text-3xl font-bold text-center mb-4">Simple, Transparent Pricing</h2>
        <p className="text-gray-400 text-center mb-16">30-day free trial. No credit card required.</p>
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {PLANS.map((plan) => (
            <div key={plan.name}
              className={`card-dark p-8 flex flex-col ${plan.highlighted ? "border-electric-500 ring-1 ring-electric-500/50 relative" : ""}`}>
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-electric-600 text-white text-xs px-3 py-1 rounded-full font-medium">
                  Most Popular
                </div>
              )}
              <div className="mb-6">
                <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-black text-electric-400">{plan.price}</span>
                  <span className="text-gray-500 pb-1">{plan.period}</span>
                </div>
                <p className="text-gray-400 text-sm mt-2">{plan.scans}</p>
              </div>
              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-300">
                    <Check size={16} className="text-electric-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/register"
                className={`w-full py-3 rounded-xl font-semibold text-center transition-colors ${plan.highlighted
                  ? "bg-electric-600 hover:bg-electric-500 text-white"
                  : "border border-navy-600 hover:border-electric-500 text-gray-300"}`}>
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center bg-navy-900/50">
        <h2 className="text-4xl font-bold mb-6">Ready to Transform Your Workflow?</h2>
        <p className="text-gray-400 mb-10 text-lg">Join 89 clinics already using MediSeg AI to deliver faster, more accurate diagnoses.</p>
        <Link href="/register"
          className="bg-electric-600 hover:bg-electric-500 text-white px-10 py-4 rounded-xl font-bold text-lg inline-flex items-center gap-2 transition-colors">
          Start Your 30-Day Free Trial <ChevronRight size={22} />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-navy-800 py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-start justify-between gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-lg bg-electric-600 flex items-center justify-center">
                  <Brain size={15} className="text-white" />
                </div>
                <span className="font-bold">MediSeg AI</span>
              </div>
              <p className="text-gray-500 text-sm max-w-xs">
                Medical image segmentation for oncology clinics and diagnostic centres.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-8 text-sm text-gray-400">
              <div>
                <p className="text-white font-medium mb-3">Product</p>
                <div className="space-y-2">
                  <Link href="#" className="block hover:text-white">Features</Link>
                  <Link href="#pricing" className="block hover:text-white">Pricing</Link>
                  <Link href="/login" className="block hover:text-white">Sign in</Link>
                </div>
              </div>
              <div>
                <p className="text-white font-medium mb-3">Legal</p>
                <div className="space-y-2">
                  <Link href="#" className="block hover:text-white">Privacy</Link>
                  <Link href="#" className="block hover:text-white">Terms</Link>
                  <Link href="#" className="block hover:text-white">HIPAA</Link>
                </div>
              </div>
            </div>
          </div>
          <div className="border-t border-navy-800 pt-8">
            <p className="text-gray-600 text-xs leading-relaxed max-w-3xl">
              <strong className="text-gray-500">IMPORTANT DISCLAIMER:</strong> MediSeg AI is a clinical decision-support tool only.
              AI-generated segmentation results must be reviewed and validated by a qualified radiologist or physician before any clinical use.
              Results must not be used as the sole basis for diagnosis or treatment decisions.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
