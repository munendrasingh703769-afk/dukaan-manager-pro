'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { getSubscriptionDetails, SubscriptionDetails } from '@/lib/planLimits';

type Plan = { id: string; plan_code: string; plan_name: string; plan_tier: string; duration_days: number; price: number; display_order: number; description?: string };

export default function PricingPage() {
  const supabase = createClient();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'customer' | 'business'>('customer');
  const [bizTier, setBizTier] = useState<'basic' | 'standard' | 'premium' | 'enterprise'>('basic');
  const [custSub, setCustSub] = useState<SubscriptionDetails | null>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('subscription_plans').select('*').eq('is_active', true).order('display_order');
      setPlans((data ?? []) as Plan[]);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setCustSub(await getSubscriptionDetails(supabase, user.id, 'customer'));
      setLoading(false);
    }
    load();
  }, []);
  if (loading) return <main className="p-6 text-center font-bold text-blue-600">Loading Plans...</main>;

  const customerPlans = plans.filter((p) => p.plan_tier === 'customer');
  const businessPlans = plans.filter((p) => p.plan_tier === bizTier);

  return (
    <main className="min-h-screen bg-[#F1F3F6] p-4 pb-24">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-4">
          <Link href="/customer" className="text-xs font-bold text-blue-700 bg-white px-3 py-1.5 rounded-xl shadow-sm">← Back</Link>
          <div className="bg-white p-1 rounded-xl shadow-sm flex gap-1">
            <button onClick={() => setMode('customer')} className={`px-3 py-1 rounded-lg text-xs font-black ${mode === 'customer' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Customer Plans</button>
            <button onClick={() => setMode('business')} className={`px-3 py-1 rounded-lg text-xs font-black ${mode === 'business' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Business Plans</button>
          </div>
        </div>

        {mode === 'customer' ? (
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-slate-900 to-blue-900 text-white rounded-2xl p-4 shadow">
              <h1 className="text-lg font-black">VyapaarSetu Customer Plus Plans</h1>
              <p className="text-[11px] text-blue-200 mt-1">Free Shopping और Free Digital Udhaar Khata हमेशा मुफ्त रहेंगे। VIP फायदे पाने के लिए प्लान चुनें:</p>
              {custSub?.status === 'Active' && (
                <div className="mt-2.5 bg-white/10 rounded-xl p-2.5 text-[11px]">
                  Active: <b>{custSub.planName}</b> • Expires: <b>{custSub.expiryDateFormatted}</b> ({custSub.remainingDays} days left)
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {customerPlans.map((plan) => {
                const months = Math.max(1, Math.round(plan.duration_days / 30));
                const perMonth = Math.round(plan.price / months);
                const isPopular = plan.plan_code === 'CUST_6M';
                const isBest = plan.plan_code === 'CUST_12M';
                const perks = (plan.description || 'Priority Service • Zero Fee • Express Delivery').split('•').map((x) => x.trim()).filter(Boolean);
                return (
                  <div key={plan.id} className={`relative bg-white rounded-2xl p-4 shadow-sm border-2 flex flex-col justify-between ${isBest ? 'border-amber-400' : isPopular ? 'border-blue-600' : 'border-slate-100'}`}>
                    {(isBest || isPopular) && (
                      <span className={`absolute -top-3 right-3 text-[10px] font-black px-2.5 py-0.5 rounded-full shadow ${isBest ? 'bg-amber-400 text-slate-950' : 'bg-blue-600 text-white'}`}>
                        {isBest ? '👑 BEST VALUE' : '🔥 POPULAR'}
                      </span>
                    )}
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <h2 className="text-base font-black text-slate-900">{plan.plan_name}</h2>
                          <p className="text-xs font-bold text-slate-500">{months} {months === 1 ? 'Month' : 'Months'} ({plan.duration_days} Days)</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-black text-blue-700">₹{plan.price}</p>
                          <p className="text-[10px] font-bold text-emerald-700">₹{perMonth}/month</p>
                        </div>
                      </div>
                      <ul className="mt-3 space-y-1.5 border-t pt-2.5">
                        {perks.map((perk, idx) => (
                          <li key={idx} className="text-xs text-slate-700 flex items-center gap-1.5">
                            <span className="text-emerald-600 font-bold">✓</span><span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Link href={`/pay/${plan.plan_code}`} className={`mt-4 block w-full text-center py-2.5 rounded-xl text-xs font-black shadow-sm ${isBest ? 'bg-amber-400 text-slate-950' : 'bg-blue-600 text-white'}`}>
                      {custSub?.status === 'Active' ? 'Renew & Extend Validity ›' : `Activate ₹${plan.price} Plan ›`}
                    </Link>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-slate-200 text-[11px] text-slate-600 space-y-1">
              <p className="font-black text-slate-800">📋 महत्वपूर्ण नियम व शर्तें (Terms & Renewal Policy):</p>
              <p>• <b>Free Benefits Safe:</b> सामान्य शॉपिंग और डिजिटल उधार खाता सभी ग्राहकों के लिए आजीवन मुफ्त हैं।</p>
              <p>• <b>No Loss on Renewal:</b> प्लान रिन्यू करने पर आपके पहले से बचे हुए दिन (Remaining Days) नए प्लान की वैधता में अपने-आप जुड़ जाएंगे।</p>
              <p>• <b>Verified Activation:</b> पेमेंट वेरिफिकेशन सफल होने के तुरंत बाद ही प्लान एक्टिवेट होगा; पेमेंट फेल होने पर प्लान चालू नहीं होगा।</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-2">
              {(['basic', 'standard', 'premium', 'enterprise'] as const).map((t) => (
                <button key={t} onClick={() => setBizTier(t)} className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize ${bizTier === t ? 'bg-blue-600 text-white' : 'bg-white border'}`}>{t}</button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {businessPlans.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl p-4 border shadow-sm">
                  <h3 className="font-black text-sm">{p.plan_name}</h3>
                  <p className="text-2xl font-black text-blue-700 mt-1">₹{p.price}</p>
                  <p className="text-xs text-slate-500">{p.duration_days} Days</p>
                  <Link href={`/pay/${p.plan_code}`} className="mt-3 block w-full bg-blue-600 text-white text-center py-2 rounded-xl text-xs font-bold">Select Plan</Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
