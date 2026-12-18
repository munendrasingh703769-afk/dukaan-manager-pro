'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ProviderSupportPage() {
  const supabase = createClient();
  const [tickets, setTickets] = useState<any[]>([]);
  const [myCareTickets, setMyCareTickets] = useState<any[]>([]);
  const [myBizIds, setMyBizIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [isCareModalOpen, setIsCareModalOpen] = useState(false);
  const [careForm, setCareForm] = useState({ subject: '', description: '' });
  const [sendingCare, setSendingCare] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: bizList } = await supabase.from('businesses').select('id').eq('owner_id', user.id);
    const ids = (bizList || []).map((b: any) => b.id);
    setMyBizIds(ids);

    if (ids.length > 0) {
      const { data: custTickets } = await supabase
        .from('support_tickets')
        .select('*')
        .in('business_id', ids)
        .eq('target_type', 'business')
        .order('created_at', { ascending: false });
      if (custTickets) {
        const uIds = Array.from(new Set(custTickets.map((t: any) => t.sender_id || t.customer_id).filter(Boolean)));
        const { data: pList } = uIds.length ? await supabase.from("profiles").select("id, full_name, phone").in("id", uIds) : { data: [] };
        const pMap = Object.fromEntries((pList || []).map((p: any) => [p.id, p]));
        setTickets(custTickets.map((t: any) => ({ ...t, profiles: pMap[t.sender_id || t.customer_id] || null })));
      }
    }

    const { data: ownCare } = await supabase
      .from('support_tickets')
      .select('*')
      .eq('sender_id', user.id)
      .eq('target_type', 'customer_care')
      .order('created_at', { ascending: false });
    if (ownCare) setMyCareTickets(ownCare);

    setLoading(false);
  };

  useEffect(() => { fetchTickets(); }, [supabase]);

  const handleReply = async () => {
    if (!replyText.trim()) return alert("Reply likhein");
    const { error } = await supabase.from('support_tickets').update({ reply: replyText.trim(), status: 'resolved' }).eq('id', selectedTicket.id);
    if (!error) {
      alert("Reply bhej diya gaya!");
      setIsModalOpen(false);
      setReplyText('');
      fetchTickets();
    } else alert("Error: " + error.message);
  };

  const handleSendCare = async () => {
    if (!careForm.subject.trim() || !careForm.description.trim()) return alert("Subject aur problem likhein");
    setSendingCare(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('support_tickets').insert([{
      sender_id: user?.id || null,
      business_id: myBizIds[0] || null,
      target_type: 'customer_care',
      subject: careForm.subject.trim(),
      description: careForm.description.trim(),
      status: 'open'
    }]);
    if (!error) {
      alert("VyapaarSetu Customer Care ko aapka message bhej diya gaya!");
      setIsCareModalOpen(false);
      setCareForm({ subject: '', description: '' });
      fetchTickets();
    } else alert("Error: " + error.message);
    setSendingCare(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4 pb-24">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Support & Customer Care</h1>
          <p className="text-sm text-gray-500">Customer complaints & VyapaarSetu Care</p>
        </div>
        <button onClick={() => setIsCareModalOpen(true)} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow">
          + Contact VyapaarSetu Customer Care
        </button>
      </div>

      <h2 className="text-base font-bold text-gray-800">Customer Complaints for Your Shop ({tickets.length})</h2>
      {loading ? <p className="text-center font-bold text-blue-600 py-6">Loading...</p> : tickets.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-gray-300">
          <p className="text-gray-600 font-bold text-sm">Aapke khilaaf koi customer complaint nahi hai.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tickets.map((t) => (
            <div key={t.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold text-indigo-700">Customer: {t.profiles?.full_name || 'Customer'} ({t.profiles?.phone || 'N/A'})</p>
                  <h3 className="font-bold text-gray-800 mt-1">{t.subject}</h3>
                </div>
                <span className={`px-3 py-1 text-[10px] font-bold rounded-full uppercase ${t.status === 'open' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{t.status}</span>
              </div>
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{t.description}</p>
              {t.reply && <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm text-blue-900"><b>Your Reply:</b> {t.reply}</div>}
              {t.status === 'open' && (
                <button onClick={() => { setSelectedTicket(t); setReplyText(''); setIsModalOpen(true); }} className="w-full mt-2 bg-indigo-600 text-white py-2 rounded-lg font-bold text-sm">Reply to Customer</button>
              )}
            </div>
          ))}
        </div>
      )}

      {myCareTickets.length > 0 && (
        <div className="space-y-3 pt-4">
          <h2 className="text-base font-bold text-gray-800">Your Requests to VyapaarSetu Customer Care ({myCareTickets.length})</h2>
          {myCareTickets.map((c) => (
            <div key={c.id} className="bg-white p-4 rounded-2xl border border-gray-100 space-y-2">
              <div className="flex justify-between">
                <h3 className="font-bold text-gray-800 text-sm">{c.subject}</h3>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100">{c.status}</span>
              </div>
              <p className="text-xs text-gray-600">{c.description}</p>
              {c.reply && <div className="bg-emerald-50 p-2.5 rounded-lg text-xs text-emerald-900"><b>Customer Care Reply:</b> {c.reply}</div>}
            </div>
          ))}
        </div>
      )}

      {isModalOpen && selectedTicket && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-bold">Reply to Customer</h2>
            <textarea placeholder="Write your solution..." value={replyText} onChange={(e) => setReplyText(e.target.value)} className="w-full p-3 border rounded-xl" rows={4} />
            <div className="flex gap-3">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 py-2.5 rounded-xl font-bold">Cancel</button>
              <button onClick={handleReply} className="flex-1 bg-indigo-600 py-2.5 rounded-xl font-bold text-white">Send Reply</button>
            </div>
          </div>
        </div>
      )}

      {isCareModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-bold">Contact VyapaarSetu Customer Care</h2>
            <input type="text" placeholder="Subject" value={careForm.subject} onChange={(e) => setCareForm({ ...careForm, subject: e.target.value })} className="w-full p-3 border rounded-xl" />
            <textarea placeholder="Apni samasya likhein..." value={careForm.description} onChange={(e) => setCareForm({ ...careForm, description: e.target.value })} className="w-full p-3 border rounded-xl" rows={4} />
            <div className="flex gap-3">
              <button onClick={() => setIsCareModalOpen(false)} className="flex-1 bg-gray-100 py-2.5 rounded-xl font-bold">Cancel</button>
              <button onClick={handleSendCare} disabled={sendingCare} className="flex-1 bg-indigo-600 py-2.5 rounded-xl font-bold text-white">{sendingCare ? 'Sending...' : 'Send'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
