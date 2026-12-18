'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

function WorkerDashboardInner() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const router = useRouter();
  const inviteCode = searchParams.get('invite');

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [workerRecord, setWorkerRecord] = useState<any>(null);
  const [businessName, setBusinessName] = useState('');
  const [jobs, setJobs] = useState<any[]>([]);
  const [manualCode, setManualCode] = useState(inviteCode || '');

  const loadWorkerAndJobs = async () => {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    setUser(authUser);

    if (!authUser) {
      setLoading(false);
      return;
    }

    // 1. Check if already linked
    let { data: wRec } = await supabase
      .from('provider_workers')
      .select('*')
      .eq('user_id', authUser.id)
      .maybeSingle();

    // 2. If invite code present and not linked yet, link now
    if (!wRec && inviteCode) {
      const { data: byInvite } = await supabase
        .from('provider_workers')
        .select('*')
        .eq('invite_code', inviteCode.trim())
        .maybeSingle();
      if (byInvite) {
        const { data: updated } = await supabase
          .from('provider_workers')
          .update({ user_id: authUser.id })
          .eq('id', byInvite.id)
          .select()
          .single();
        wRec = updated || byInvite;
      }
    }

    // 3. Fallback: match by phone in profile
    if (!wRec) {
      const { data: prof } = await supabase.from('profiles').select('phone').eq('id', authUser.id).maybeSingle();
      if (prof?.phone) {
        const clean = prof.phone.replace(/\D/g, '').slice(-10);
        const { data: allW } = await supabase.from('provider_workers').select('*').is('user_id', null);
        const matched = (allW || []).find((w: any) => (w.phone || '').replace(/\D/g, '').slice(-10) === clean);
        if (matched) {
          const { data: updated } = await supabase
            .from('provider_workers')
            .update({ user_id: authUser.id })
            .eq('id', matched.id)
            .select()
            .single();
          wRec = updated || matched;
        }
      }
    }

    setWorkerRecord(wRec || null);

    if (wRec) {
      const [{ data: biz }, { data: myJobs }] = await Promise.all([
        supabase.from('businesses').select('name').eq('id', wRec.business_id).maybeSingle(),
        supabase.from('service_bookings').select('*').eq('assigned_worker_id', wRec.id).order('booking_date', { ascending: true })
      ]);
      setBusinessName(biz?.name || 'VyapaarSetu Team');
      setJobs(myJobs || []);
    }
    setLoading(false);
  };

  useEffect(() => { loadWorkerAndJobs(); }, [inviteCode]);

  const handleManualJoin = async () => {
    if (!manualCode.trim() || !user) return alert("Invite code daalein");
    const { data: byInvite } = await supabase.from('provider_workers').select('*').eq('invite_code', manualCode.trim().toUpperCase()).maybeSingle();
    if (!byInvite) return alert("Galat invite code hai!");
    await supabase.from('provider_workers').update({ user_id: user.id }).eq('id', byInvite.id);
    loadWorkerAndJobs();
  };

  const updateJobStatus = async (jobId: string, newStatus: string) => {
    await supabase.from('service_bookings').update({ status: newStatus }).eq('id', jobId);
    loadWorkerAndJobs();
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-indigo-600">Loading Worker Dashboard...</div>;

  if (!user) {
    const nextUrl = inviteCode ? `/worker?invite=${encodeURIComponent(inviteCode)}` : '/worker';
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-md max-w-sm w-full text-center space-y-4">
          <div className="text-4xl">🛠️</div>
          <h1 className="text-xl font-black text-slate-900">VyapaarSetu Staff Login</h1>
          <p className="text-xs text-slate-500">Apne kaam aur bookings dekhne ke liye pehle login ya naya account banayein.</p>
          <button
            onClick={() => router.push(`/login?redirect=${encodeURIComponent(nextUrl)}`)}
            className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm"
          >
            Login / Signup Karein →
          </button>
        </div>
      </div>
    );
  }

  if (!workerRecord) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-md max-w-sm w-full space-y-4">
          <h1 className="text-lg font-black text-slate-900">Team Join Karein</h1>
          <p className="text-xs text-slate-500">Apne owner/provider se mila Invite Code (e.g. WRK-XXXXXX) yahan daalein:</p>
          <input type="text" placeholder="WRK-XXXXXX" value={manualCode} onChange={(e) => setManualCode(e.target.value)} className="w-full p-3 border rounded-xl text-sm uppercase font-bold" />
          <button onClick={handleManualJoin} className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm">Join Team</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <div className="bg-indigo-600 text-white p-5 rounded-b-3xl shadow-md">
        <p className="text-[11px] uppercase font-bold text-indigo-200">{businessName}</p>
        <h1 className="text-xl font-black mt-0.5">Namaste, {workerRecord.name} 👋</h1>
        <p className="text-xs text-indigo-100 mt-0.5">Role: {workerRecord.role} • Assigned Jobs: {jobs.length}</p>
      </div>

      <div className="p-4 max-w-xl mx-auto space-y-3 mt-2">
        <div className="flex justify-between items-center">
          <h2 className="text-sm font-extrabold text-slate-800">Aapko Mile Hue Kaam ({jobs.length})</h2>
          <button onClick={loadWorkerAndJobs} className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-lg">Refresh</button>
        </div>

        {jobs.length === 0 ? (
          <div className="bg-white p-10 rounded-2xl border border-dashed text-center">
            <p className="font-bold text-slate-700 text-sm">Abhi aapko koi kaam assign nahi hua hai.</p>
            <p className="text-xs text-slate-400 mt-1">Jab aapke owner kaam lagayenge toh yahan dikhega.</p>
          </div>
        ) : jobs.map((job) => (
          <div key={job.id} className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">{job.service_name}</h3>
                <p className="text-xs font-bold text-indigo-600 mt-0.5">📅 {String(job.booking_date).split('T')[0]} • 🕒 {job.booking_time}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">{job.status}</span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1">
              <p className="font-bold text-slate-800">👤 {job.customer_name}</p>
              <p className="text-slate-600">📞 <a href={`tel:${job.customer_phone}`} className="text-blue-600 underline font-bold">{job.customer_phone}</a></p>
              <p className="text-slate-600">📍 {job.customer_address || 'Address not provided'}</p>
              {job.notes && <p className="text-slate-500 italic">📝 {job.notes}</p>}
            </div>

            {job.status !== 'completed' && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button onClick={() => updateJobStatus(job.id, 'on_the_way')} className="py-2 bg-amber-500 text-white rounded-xl text-[11px] font-bold">🚗 On Way</button>
                <button onClick={() => updateJobStatus(job.id, 'in_progress')} className="py-2 bg-blue-600 text-white rounded-xl text-[11px] font-bold">🔧 Start</button>
                <button onClick={() => updateJobStatus(job.id, 'completed')} className="py-2 bg-emerald-600 text-white rounded-xl text-[11px] font-bold">✓ Complete</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WorkerPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center font-bold">Loading...</div>}>
      <WorkerDashboardInner />
    </Suspense>
  );
}
