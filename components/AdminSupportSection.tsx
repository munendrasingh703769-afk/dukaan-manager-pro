'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AdminSupportSection() {
  const supabase = createClient();
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'business' | 'customer_care'>('all');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);

  const fetchAllTickets = async () => {
    setLoading(true);
    const { data: rawTickets } = await supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
    if (rawTickets && rawTickets.length > 0) {
      const userIds = Array.from(new Set(rawTickets.flatMap((t: any) => [t.sender_id, t.customer_id]).filter(Boolean)));
      const bizIds = Array.from(new Set(rawTickets.map((t: any) => t.business_id).filter(Boolean)));
      const [{ data: profiles }, { data: businesses }] = await Promise.all([
        userIds.length ? supabase.from('profiles').select('id, full_name, phone, email, role').in('id', userIds) : Promise.resolve({ data: [] }),
        bizIds.length ? supabase.from('businesses').select('id, name, owner_name, phone, business_type').in('id', bizIds) : Promise.resolve({ data: [] })
      ]);
      const pMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p]));
      const bMap = Object.fromEntries((businesses || []).map((b: any) => [b.id, b]));
      setTickets(rawTickets.map((t: any) => ({ ...t, sender: pMap[t.sender_id] || pMap[t.customer_id] || null, businesses: bMap[t.business_id] || null })));
    } else setTickets([]);
    setLoading(false);
  };

  useEffect(() => { fetchAllTickets(); }, [supabase]);

  const handleCareReply = async (t: any, closeTicket = false) => {
    const text = (replyMap[t.id] || '').trim();
    if (!text && !closeTicket) return alert("Kripya reply likhein");
    setSendingId(t.id);
    const prevMsgs = Array.isArray(t.messages) && t.messages.length > 0
      ? t.messages : [{ sender: t.sender?.full_name || 'User', text: t.description, at: t.created_at }, ...(t.reply ? [{ sender: t.businesses?.name || 'Customer Care', text: t.reply, at: t.created_at }] : [])];
    const updatedMsgs = text ? [...prevMsgs, { sender: 'VyapaarSetu Customer Care', text, at: new Date().toISOString() }] : prevMsgs;
    const payload: any = { messages: updatedMsgs };
    if (text) payload.reply = text;
    if (closeTicket) payload.status = 'resolved';
    const { error } = await supabase.from('support_tickets').update(payload).eq('id', t.id);
    if (!error) { setReplyMap((prev) => ({ ...prev, [t.id]: '' })); fetchAllTickets(); } else alert("Error: " + error.message);
    setSendingId(null);
  };

  const filtered = tickets.filter((t) => {
    if (filter === 'all') return true;
    if (filter === 'business') return t.target_type === 'business' || Boolean(t.business_id);
    return t.target_type === 'customer_care' && !t.business_id;
  });

  return (
    <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-3 mt-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div>
          <h2 className="text-sm font-black text-slate-900">Support & VyapaarSetu Customer Care ({filtered.length})</h2>
          <p className="text-[11px] text-slate-500">Customer ↔ Provider full chat & Customer Care complaints</p>
        </div>
        <button onClick={fetchAllTickets} className="px-3 py-1 bg-slate-100 rounded-lg text-[11px] font-bold">Refresh</button>
      </div>
      <div className="flex gap-1.5 overflow-x-auto">
        {[{ id: 'all', label: `All (${tickets.length})` }, { id: 'business', label: 'Customer → Provider/Shop' }, { id: 'customer_care', label: 'To Customer Care' }].map((tab) => (
          <button key={tab.id} onClick={() => setFilter(tab.id as any)} className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 ${filter === tab.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{tab.label}</button>
        ))}
      </div>
      {loading ? <p className="text-xs font-bold text-indigo-600 py-4 text-center">Loading...</p> : filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center">Koi complaint ya ticket nahi hai.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const complainant = t.sender || {};
            const targetBiz = t.businesses;
            const msgs = Array.isArray(t.messages) && t.messages.length > 0
              ? t.messages : [{ sender: complainant.full_name || 'User', text: t.description, at: t.created_at }, ...(t.reply ? [{ sender: targetBiz?.name || 'Customer Care', text: t.reply, at: t.created_at }] : [])];
            return (
              <div key={t.id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-extrabold text-slate-900 text-sm">{t.subject}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${t.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{t.status}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-white p-2.5 rounded-lg border">
                  <div>
                    <p className="text-[10px] font-bold text-indigo-600 uppercase">Complaint By (Sender):</p>
                    <p className="font-bold text-slate-800">{complainant.full_name || 'Unknown'} <span className="uppercase text-[10px] text-slate-500">({complainant.role || 'user'})</span></p>
                    <p className="text-[11px] text-slate-600">📞 {complainant.phone || complainant.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-rose-600 uppercase">Complaint Against / To:</p>
                    {targetBiz ? (
                      <>
                        <p className="font-bold text-slate-800">{targetBiz.name} <span className="uppercase text-[10px] text-slate-500">({targetBiz.business_type || 'shop'})</span></p>
                        <p className="text-[11px] text-slate-600">Owner: {targetBiz.owner_name || 'N/A'} | 📞 {targetBiz.phone || 'N/A'}</p>
                      </>
                    ) : <p className="font-bold text-emerald-700">VyapaarSetu Customer Care</p>}
                  </div>
                </div>
                <div className="bg-white p-2.5 rounded-lg border space-y-1.5 max-h-52 overflow-y-auto">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Full Conversation ({msgs.length}):</p>
                  {msgs.map((m: any, idx: number) => (
                    <div key={idx} className="p-2 rounded bg-slate-50 border border-slate-100">
                      <p className="text-[10px] font-bold text-indigo-700">{m.sender}</p>
                      <p className="text-slate-800">{m.text}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <input type="text" placeholder="Customer Care reply..." value={replyMap[t.id] || ''} onChange={(e) => setReplyMap((prev) => ({ ...prev, [t.id]: e.target.value }))} className="flex-1 min-w-[150px] px-3 py-1.5 bg-white border rounded-lg text-xs" />
                  <button onClick={() => handleCareReply(t, false)} disabled={sendingId === t.id} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-xs">Send Reply</button>
                  {t.status !== 'resolved' && <button onClick={() => handleCareReply(t, true)} disabled={sendingId === t.id} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-bold text-xs">Resolve</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
