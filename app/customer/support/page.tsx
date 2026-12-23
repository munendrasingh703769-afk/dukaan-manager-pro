'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function CustomerSupportPage() {
  const supabase = createClient();
  const [tickets, setTickets] = useState<any[]>([]);
  const [purchasedTargets, setPurchasedTargets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newTicket, setNewTicket] = useState({ targetValue: 'customer_care', subject: '', description: '' });
  const [chatText, setChatText] = useState<Record<string, string>>({});

  const fetchData = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: ticketData } = await supabase
      .from('support_tickets')
      .select('*')
      .or(`customer_id.eq.${user.id},sender_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (ticketData) {
      const bIds = Array.from(new Set(ticketData.map((t: any) => t.business_id).filter(Boolean)));
      const { data: bList } = bIds.length ? await supabase.from('businesses').select('id, name').in('id', bIds) : { data: [] };
      const bMap = Object.fromEntries((bList || []).map((b: any) => [b.id, b]));
      setTickets(ticketData.map((t: any) => ({ ...t, businesses: bMap[t.business_id] || null })));
    }

    const [{ data: orders }, { data: bookings }] = await Promise.all([
      supabase.from('orders').select('id, business_id, businesses(id, name)').eq('customer_id', user.id),
      supabase.from('service_bookings').select('id, business_id, provider_business_id').eq('customer_id', user.id)
    ]);

    const targetsMap = new Map<string, any>();
    (orders || []).forEach((o: any) => {
      if (o.business_id && o.businesses?.name) {
        targetsMap.set(`biz_${o.business_id}`, {
          value: `biz|${o.business_id}|Order #${String(o.id).slice(0, 6)}`,
          label: `${o.businesses.name} (Shop Order)`
        });
      }
    });

    const bookingBizIds = Array.from(new Set((bookings || []).map((b: any) => b.provider_business_id || b.business_id).filter(Boolean)));
    if (bookingBizIds.length > 0) {
      const { data: bizList } = await supabase.from('businesses').select('id, name').in('id', bookingBizIds);
      (bizList || []).forEach((b: any) => {
        if (!targetsMap.has(`biz_${b.id}`)) {
          targetsMap.set(`biz_${b.id}`, { value: `biz|${b.id}|Service Booking`, label: `${b.name} (Service Provider)` });
        }
      });
    }
    setPurchasedTargets(Array.from(targetsMap.values()));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [supabase]);

  const handleSubmitTicket = async () => {
    if (!newTicket.subject.trim() || !newTicket.description.trim()) return alert("Subject aur problem likhein");
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    const isCare = newTicket.targetValue === 'customer_care';
    const parts = !isCare ? newTicket.targetValue.split('|') : [];
    const firstMsg = [{ sender: 'Customer', text: newTicket.description.trim(), at: new Date().toISOString() }];

    const { error } = await supabase.from('support_tickets').insert([{
      customer_id: user?.id || null,
      sender_id: user?.id || null,
      business_id: parts[1] || null,
      target_type: isCare ? 'customer_care' : 'business',
      order_or_booking_ref: parts[2] || null,
      subject: newTicket.subject.trim(),
      description: newTicket.description.trim(),
      messages: firstMsg,
      status: 'open'
    }]);

    if (!error) {
      setIsModalOpen(false);
      setNewTicket({ targetValue: 'customer_care', subject: '', description: '' });
      fetchData();
    } else alert("Error: " + error.message);
    setSubmitting(false);
  };

  const handleSendMessage = async (t: any) => {
    const txt = (chatText[t.id] || '').trim();
    if (!txt) return;
    const prevMsgs = Array.isArray(t.messages) && t.messages.length > 0
      ? t.messages
      : [
          { sender: 'Customer', text: t.description, at: t.created_at },
          ...(t.reply ? [{ sender: t.businesses?.name || 'Customer Care', text: t.reply, at: t.created_at }] : [])
        ];
    const updated = [...prevMsgs, { sender: 'Customer', text: txt, at: new Date().toISOString() }];
    await supabase.from('support_tickets').update({ messages: updated, status: 'open' }).eq('id', t.id);
    setChatText((p) => ({ ...p, [t.id]: '' }));
    fetchData();
  };

  const handleMarkResolved = async (id: string) => {
    if (!confirm("Kya aapki samasya hal ho gayi hai?")) return;
    await supabase.from('support_tickets').update({ status: 'resolved' }).eq('id', id);
    fetchData();
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 sticky top-0 z-20 shadow-lg rounded-b-2xl flex justify-between items-center">
        <h1 className="text-lg font-extrabold text-amber-400">Help & Support</h1>
        <Link href="/customer/profile" className="text-sm font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg">← Profile</Link>
      </div>
      <div className="p-4 max-w-2xl mx-auto space-y-4 mt-2">
        <button onClick={() => setIsModalOpen(true)} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold text-lg shadow-md">+ Raise a New Ticket</button>
        <h2 className="text-lg font-bold text-gray-800 mt-6 mb-2">Your Previous Tickets</h2>
        {loading ? <p className="text-center font-bold text-indigo-600 py-10">Loading...</p> : tickets.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300"><p className="text-gray-800 font-bold">Koi ticket nahi hai.</p></div>
        ) : tickets.map((t) => {
          const msgs = Array.isArray(t.messages) && t.messages.length > 0
            ? t.messages
            : [
                { sender: 'Customer', text: t.description, at: t.created_at },
                ...(t.reply ? [{ sender: t.businesses?.name || 'Customer Care', text: t.reply, at: t.created_at }] : [])
              ];
          return (
            <div key={t.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 mb-1">
                    {t.business_id && t.businesses?.name ? `To: ${t.businesses.name}` : 'To: VyapaarSetu Customer Care'}
                  </span>
                  <h3 className="font-bold text-gray-800">{t.subject}</h3>
                </div>
                <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase ${t.status === 'open' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{t.status}</span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto bg-gray-50 p-3 rounded-xl">
                {msgs.map((m: any, idx: number) => (
                  <div key={idx} className={`p-2.5 rounded-xl text-xs ${m.sender === 'Customer' ? 'bg-indigo-600 text-white ml-6' : 'bg-white border text-gray-800 mr-6'}`}>
                    <p className={`text-[9px] font-bold uppercase mb-0.5 ${m.sender === 'Customer' ? 'text-indigo-200' : 'text-indigo-600'}`}>{m.sender}</p>
                    <p>{m.text}</p>
                  </div>
                ))}
              </div>

              {t.status !== 'resolved' ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Reply likhein..."
                      value={chatText[t.id] || ''}
                      onChange={(e) => setChatText((p) => ({ ...p, [t.id]: e.target.value }))}
                      className="flex-1 px-3 py-2 border rounded-xl text-xs"
                    />
                    <button onClick={() => handleSendMessage(t)} className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs">Send</button>
                  </div>
                  <button onClick={() => handleMarkResolved(t.id)} className="w-full py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold">
                    ✓ Mark as Resolved
                  </button>
                </div>
              ) : (
                <button onClick={() => handleSendMessage({ ...t, messages: msgs })} className="text-[11px] font-bold text-indigo-600">
                  Issue abhi bhi hai? Dobara message bhejne ke liye upar likhein ya open karein
                </button>
              )}
            </div>
          );
        })}
      </div>
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-amber-400">Raise Support Ticket</h2>
            <div>
              <label className="text-sm font-bold text-gray-700">Kisko shikayat bhejni hai? *</label>
              <select value={newTicket.targetValue} onChange={(e) => setNewTicket({ ...newTicket, targetValue: e.target.value })} className="w-full p-3 border rounded-xl mt-1 bg-white text-sm font-medium">
                <option value="customer_care">VyapaarSetu Customer Care</option>
                {purchasedTargets.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-bold text-gray-700">Subject *</label>
              <input type="text" placeholder="e.g. Product / Order issue" value={newTicket.subject} onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })} className="w-full p-3 border rounded-xl mt-1" />
            </div>
            <div>
              <label className="text-sm font-bold text-gray-700">Problem Detail *</label>
              <textarea placeholder="Explain in detail..." value={newTicket.description} onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })} className="w-full p-3 border rounded-xl mt-1" rows={3} />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 py-3 rounded-xl font-bold">Cancel</button>
              <button onClick={handleSubmitTicket} disabled={submitting} className="flex-1 bg-indigo-600 py-3 rounded-xl font-bold text-white">{submitting ? 'Sending...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
