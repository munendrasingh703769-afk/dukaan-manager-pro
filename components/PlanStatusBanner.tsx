'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { getSubscriptionDetails, SubscriptionDetails } from '@/lib/planLimits';

export default function PlanStatusBanner({ roleType, upgradeHref }: { roleType: 'provider' | 'customer'; upgradeHref: string }) {
  const [sub, setSub] = useState<SubscriptionDetails | null>(null);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setSub(await getSubscriptionDetails(supabase, user.id, roleType));
    };
    load();
  }, [roleType]);

  if (!sub) return null;
  const isRedAlert = sub.status === 'Active' && sub.remainingDays > 0 && sub.remainingDays <= 5;
  const isActive = sub.status === 'Active' && !sub.isExpired;

  return (
    <div className={`rounded-2xl p-3.5 shadow-sm border ${
      isRedAlert ? 'bg-red-50 border-red-400 text-red-950' :
      isActive ? 'bg-emerald-50 border-emerald-200 text-emerald-950' :
      'bg-slate-900 border-indigo-500/30 text-white'
    }`}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-xs font-black">{sub.planName}</h3>
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
              isRedAlert ? 'bg-red-600 text-white' : isActive ? 'bg-emerald-600 text-white' : 'bg-amber-400 text-slate-950'
            }`}>{sub.status}</span>
          </div>
          {isActive ? (
            <p className="text-[10px] opacity-85 mt-1">
              Purchased: <b>{sub.startDateFormatted}</b> • Expires: <b>{sub.expiryDateFormatted}</b> • <b>{sub.remainingDays} Days Left</b>
            </p>
          ) : (
            <p className="text-[10px] opacity-80 mt-0.5">Free Shopping & Udhaar Khata Active • Upgrade for VIP Benefits</p>
          )}
        </div>
        <Link href={upgradeHref} className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-black shrink-0">
          {isActive ? 'Renew ›' : 'Plans ›'}
        </Link>
      </div>
      {isRedAlert && (
        <p className="mt-2 text-[11px] font-black text-red-600 bg-red-100 px-2.5 py-1 rounded-lg">
          ⚠️ Red Alert: Sirf {sub.remainingDays} din bache hain! Renew karein (bache hue din jud jayenge).
        </p>
      )}
    </div>
  );
}
