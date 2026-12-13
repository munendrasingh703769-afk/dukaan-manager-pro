'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

const UPI_ID = '9808651905@ybl';

export default function PayPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const planCodeParam = String(params.plan || '').toUpperCase();

  const [plans, setPlans] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('subscription_plans').select('*').eq('is_active', true).order('display_order');
      const all = data || [];
      setPlans(all);
      const found = all.find((p: any) => p.plan_code.toUpperCase() === planCodeParam) || all.find((p: any) => p.plan_tier === 'customer') || all[0];
      setSelected(found || null);
      setLoading(false);
    }
    load();
  }, [planCodeParam]);
  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (utr.trim().length < 8) return alert('❌ Valid 12-digit UPI UTR / Reference ID dalein. Bina payment verification ke plan activate nahi hoga.');
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !selected) { setSubmitting(false); return alert('Please login first.'); }

    const { data: existingSubs } = await supabase.from('subscriptions').select('*').eq('owner_id', user.id).eq('status', 'active').order('current_period_end', { ascending: false });
    const activeCustSub = (existingSubs || []).find((s: any) => String(s.plan_code || '').toUpperCase().startsWith('CUST_'));

    const DAY_MS = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const baseTime = activeCustSub?.current_period_end && new Date(activeCustSub.current_period_end).getTime() > now
      ? new Date(activeCustSub.current_period_end).getTime()
      : now;
    const newExpiry = new Date(baseTime + Number(selected.duration_days || 30) * DAY_MS).toISOString();

    if (activeCustSub) {
      await supabase.from('subscriptions').update({ status: 'renewed' }).eq('id', activeCustSub.id);
    }

    const { error } = await supabase.from('subscriptions').insert([{
      owner_id: user.id,
      plan_code: selected.plan_code,
      status: 'pending',
      amount_paid: selected.price,
      payment_method: `upi_verified_${utr.trim()}`,
      current_period_start: new Date(now).toISOString(),
      current_period_end: newExpiry
    }]);

    setSubmitting(false);
    if (error) return alert('❌ Payment Verification Failed: ' + error.message);
    alert('✅ Payment Request Admin ko bhej di gayi hai! UTR verify hote hi aapka plan activate ho jayega.');
    router.push('/customer');
  };

  if (loading) return <main className="p-6 text-center font-bold text-blue-600">Loading Payment...</main>;
  if (!selected) return <main className="p-6 text-center text-red-600 font-bold">Plan not found</main>;

  const isCustomerPlan = selected.plan_tier === 'customer' || String(selected.plan_code).startsWith('CUST_');
  const displayPlans = isCustomerPlan ? plans.filter((p) => p.plan_tier === 'customer') : plans.filter((p) => p.plan_tier !== 'customer');
  const upiLink = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent('VyapaarSetu')}&am=${selected.price}&cu=INR&tn=${encodeURIComponent(selected.plan_name)}`;
    const qrUrl = "https://quickchart.io" + "/qr?size=240&text=" + encodeURIComponent(upiLink);

  return (
    <main className="min-h-screen bg-[#F1F3F6] p-4 pb-24">
      <div className="max-w-md mx-auto space-y-4">
        <Link href="/pricing" className="inline-block text-xs font-bold text-blue-700 bg-white px-3 py-1.5 rounded-xl shadow-sm">← Back to Plans</Link>

        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-black text-slate-700 mb-2">Select Validity Plan:</p>
          <div className="grid grid-cols-2 gap-2">
            {displayPlans.map((p) => (
              <button key={p.id} type="button" onClick={() => router.replace(`/pay/${p.plan_code}`)} className={`p-2.5 rounded-xl border text-left ${selected.id === p.id ? 'border-blue-600 bg-blue-50' : 'border-slate-200'}`}>
                <p className="text-xs font-black text-slate-900">{p.plan_name}</p>
                <p className="text-sm font-black text-blue-700">₹{p.price} <span className="text-[10px] font-normal text-slate-500">/ {p.duration_days}d</span></p>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm text-center space-y-3">
          <h1 className="text-lg font-black text-slate-900">{selected.plan_name} — ₹{selected.price}</h1>
          <p className="text-xs text-slate-500">Validity: {selected.duration_days} Days • Renewal par bache hue din jud jayenge</p>
          <img src={qrUrl} alt="UPI QR" className="mx-auto w-48 h-48 rounded-xl border p-1.5 bg-white" />
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 flex items-center justify-center gap-2 text-xs">
              <span className="font-bold text-slate-700">UPI ID: <strong className="text-blue-700">{UPI_ID}</strong></span>
              <button type="button" onClick={() => { navigator.clipboard.writeText(UPI_ID); alert("✅ UPI ID Copied!"); }} className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-black text-[10px]">Copy</button>
            </div>
          <a href={upiLink} className="block w-full bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-black">Pay ₹{selected.price} via UPI App</a>
        </div>

        <form onSubmit={handleVerifyPayment} className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
          <p className="text-xs font-black text-slate-800">Payment Verification (UTR Number):</p>
          <input type="text" required placeholder="Enter 12-digit UPI UTR / Ref Number" value={utr} onChange={(e) => setUtr(e.target.value)} className="w-full border p-2.5 rounded-xl text-xs font-semibold" />
          <button disabled={submitting} className="w-full bg-blue-600 text-white py-3 rounded-xl text-xs font-black">
            {submitting ? 'Verifying Payment...' : '✅ Verify Payment & Activate Plan'}
          </button>
        </form>
      </div>
    </main>
  );
}
