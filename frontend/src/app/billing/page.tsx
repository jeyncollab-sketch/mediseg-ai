"use client";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useSubscription, usePlans, useCreateCheckout, useBillingPortal } from "@/lib/api-hooks";
import { useAuthStore } from "@/stores/auth";
import { Check, CreditCard } from "lucide-react";
import { clsx } from "clsx";

export default function BillingPage() {
  const { user } = useAuthStore();
  const { data: sub } = useSubscription();
  const { data: plans } = usePlans();
  const checkout = useCreateCheckout();
  const portal = useBillingPortal();

  const usagePercent = user ? (user.scans_used_this_month / user.scans_limit) * 100 : 0;

  return (
    <DashboardLayout title="Billing">
      {/* Current plan */}
      <div className="card-dark p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-400 mb-1">Current Plan</h2>
            <p className="text-2xl font-bold text-white capitalize">{user?.subscription_tier || "Standard"}</p>
          </div>
          <button onClick={() => portal.mutate()}
            className="flex items-center gap-2 border border-navy-600 hover:border-electric-500 text-gray-300 hover:text-white px-4 py-2 rounded-lg text-sm transition-colors">
            <CreditCard size={16} /> Manage Billing
          </button>
        </div>
        <div className="mb-2 flex justify-between text-sm text-gray-400">
          <span>Scans used this month</span>
          <span>{user?.scans_used_this_month} / {user?.scans_limit}</span>
        </div>
        <div className="h-2 bg-navy-700 rounded-full overflow-hidden">
          <div
            className={clsx("h-full rounded-full transition-all", usagePercent > 80 ? "bg-orange-500" : "bg-electric-500")}
            style={{ width: `${Math.min(usagePercent, 100)}%` }}
          />
        </div>
      </div>

      {/* Plans */}
      <h2 className="text-sm font-semibold text-gray-400 mb-4">Available Plans</h2>
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        {(plans || []).map((plan: any) => {
          const isCurrent = user?.subscription_tier === plan.id;
          return (
            <div key={plan.id}
              className={clsx("card-dark p-6 flex flex-col", isCurrent && "border-electric-500")}>
              {isCurrent && (
                <div className="text-xs text-electric-400 font-medium mb-2">Current plan</div>
              )}
              <h3 className="text-lg font-bold text-white mb-1">{plan.name}</h3>
              <div className="flex items-end gap-1 mb-4">
                <span className="text-3xl font-black text-electric-400">
                  {plan.price_monthly ? `$${plan.price_monthly}` : "Custom"}
                </span>
                {plan.price_monthly && <span className="text-gray-500 pb-1">/mo</span>}
              </div>
              <p className="text-gray-500 text-sm mb-4">{plan.scans_limit === -1 ? "Unlimited" : plan.scans_limit} scans/month</p>
              <ul className="space-y-2 flex-1 mb-6">
                {plan.features?.map((f: string) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-300">
                    <Check size={14} className="text-electric-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => !isCurrent && checkout.mutate(plan.id)}
                disabled={isCurrent || checkout.isPending}
                className={clsx(
                  "w-full py-2.5 rounded-xl font-medium text-sm transition-colors",
                  isCurrent
                    ? "bg-navy-800 text-gray-500 cursor-default"
                    : "bg-electric-600 hover:bg-electric-500 text-white"
                )}>
                {isCurrent ? "Current" : "Upgrade"}
              </button>
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
