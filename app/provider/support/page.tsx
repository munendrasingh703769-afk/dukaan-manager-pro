'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ProviderSupportPage() {
  const supabase = createClient();
  const [tickets, setTickets] = useState<any[]>([]);
  const [myCareTickets, setMyCareTickets] = useState<any[]>([]);
  const [myBiz, setMyBiz] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chatText, setChatText] = useState<Record<string, string>>({});
  const [isCareModalOpen, setIsCareModalOpen] = useState(false);
  const [careForm, setCareForm] = useState({ subject: '', description: '' });
  const [sendingCare, setSendingCare] = useState(false);

  const fetchTickets = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: bizList } = await supabase.from('businesses').select('id, name').eq('owner_id', user.id);
    const ids = (bizList || []).map((b: any) => b.id);
    setMyBiz(bizList?.[0] || null);

    if (ids.length > 0) {
      const { data: custTickets } = await supabase.from('support_tickets').select('*').in('business_id', ids).eq('target_type', 'business').order('created_at', { ascending: false });
      if (custTickets) {
        const uIds = Array.from(new Set(custTickets.map((t: any) => t.sender_id || t.customer_id).filter(Boolean)));
        const { data: pList } = uIds.length ? await supabase.from('profiles').select('id, full_name, phone').in('id', uIds) : { data: [] };
        const pMap = Object.fromEntries((pList || []).map((p: any) => [p.id, p]));
        setTickets(custTickets.map((t: any) => ({ ...t, profiles: pMap[t.sender_id || t.customer_id] || null })));
      }
    }
    const { data: ownCare } = await supabase.from('support_tickets').select('*').eq('sender_id', user.id).eq('target_type', 'customer_care').order('created_at', { ascending: false });
    if (ownCare) setMyCareTickets(ownCare);
    setLoading(false);
  };

  useEffect(() => { fetchTickets(); }, [supabase]);

  const handleSendReply = async (t: any, senderLabel: string) => {
    const txt = (chatText[t.id] || '').trim();
    if (!txt) return alert("Reply likhein");
    const prevMsgs = Array.isArray(t.messages) && t.messages.length > 0
      ? t.messages
      : [{ sender: 'Customer', text: t.description, at: t.created_at }, ...(t.reply ? [{ sender: senderLabel, text: t.reply, at: t.created_at }] : [])];
    const updated = [...prevMsgs, { sender: senderLabel, text: txt, at: new Date().toISOString() }];
    const { error } = await supabase.from('support_tickets').update({ reply: txt, messages: updated }).eq('id', t.id);
    if (!error) { setChatText((p) => ({ ...p, [t.id]: '' })); fetchTickets(); } else alert("Error: " + error.message);
  };

  const handleSendCare = async () => {
    if (!careForm.subject.trim() || !careForm.description.trim()) return alert("Subject aur problem likhein");
    setSendingCare(true);
    const { data: { user } } = await supabase.auth.getUser();
    const senderName = myBiz?.name || 'Provider';
    const firstMsg = [{ sender: senderName, text: careForm.description.trim(), at: new Date().toISOString() }];
    const { error } = await supabase.from('support_tickets').insert([{
      sender_id: user?.id || null, business_id: myBiz?.id || null, target_type: 'customer_care',
      subject: careForm.subject.trim(), description: careForm.description.trim(), messages: firstMsg, status: 'open'
    }]);
    if (!error) { setIsCareModalOpen(false); setCareForm({ subject: '', description: '' }); fetchTickets(); } else alert("Error: " + error.message);
    setSendingCare(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-4 pb-24">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
        <div><h1 className="text-xl font-bold text-gray-800">Support & Customer Care</h1><p className="text-sm text-gray-500">Customer chat & VyapaarSetu Care</p></div>
        <button onClick={() => setIsCareModalOpen(true)} className="bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold text-xs shadow">+ Contact VyapaarSetu Customer Care</button>
      </div>
      <h2 className="text-base font-bold text-gray-800">Customer Complaints ({tickets.length})</h2>
      {loading ? <p className="text-center font-bold text-blue-600 py-6">Loading...</p> : tickets.length === 0 ? (
        <div className="text-center py-10 bg-white rounded-2xl border border-dashed"><p className="text-gray-600 font-bold text-sm">Koi customer complaint nahi hai.</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tickets.map((t) => {
            const shopLabel = myBiz?.name || 'Provider';
            const msgs = Array.isArray(t.messages) && t.messages.length > 0
              ? t.messages : [{ sender: 'Customer', text: t.description, at: t.created_at }, ...(t.reply ? [{ sender: shopLabel, text: t.reply, at: t.created_at }] : [])];
            return (
              <div key={t.id} className="bg-white p-4 rounded-2xl shadow-sm border space-y-3">
                <div className="flex justify-between items-start">
                  <div><p className="text-xs font-bold text-indigo-700">Customer: {t.profiles?.full_name || 'Customer'} ({t.profiles?.phone || 'N/A'})</p><h3 className="font-bold text-gray-800 mt-1">{t.subject}</h3></div>
                  <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase ${t.status === 'open' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>{t.status}</span>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto bg-gray-50 p-3 rounded-xl">
                  {msgs.map((m: any, idx: number) => (
                    <div key={idx} className={`p-2 rounded-xl text-xs ${m.sender !== 'Customer' ? 'bg-indigo-600 text-white ml-5' : 'bg-white border text-gray-800 mr-5'}`}>
                      <p className={`text-[9px] font-bold uppercase mb-0.5 ${m.sender !== 'Customer' ? 'text-indigo-200' : 'text-indigo-600'}`}>{m.sender}</p><p>{m.text}</p>
                    </div>
                  ))}
                </div>
                {t.status !== 'resolved' ? (
                  <div className="flex gap-2">
                    <input type="text" placeholder="Reply likhein..." value={chatText[t.id] || ''} onChange={(e) => setChatText((p) => ({ ...p, [t.id]: e.target.value }))} className="flex-1 px-3 py-2 border rounded-xl text-xs" />
                    <button onClick={() => handleSendReply(t, shopLabel)} className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs">Send</button>
                  </div>
                ) : <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 p-2 rounded-lg text-center">✓ Customer ne Resolved kar diya</p>}
              </div>
            );
          })}
        </div>
      )}
      {myCareTickets.length > 0 && (
        <div className="space-y-3 pt-4">
          <h2 className="text-base font-bold text-gray-800">Your Requests to Customer Care ({myCareTickets.length})</h2>
          {myCareTickets.map((c) => {
            const msgs = Array.isArray(c.messages) && c.messages.length > 0 ? c.messages : [{ sender: myBiz?.name || 'Provider', text: c.description, at: c.created_at }, ...(c.reply ? [{ sender: 'Customer Care', text: c.reply, at: c.created_at }] : [])];
            return (
              <div key={c.id} className="bg-white p-4 rounded-2xl border space-y-2">
                <div className="flex justify-between"><h3 className="font-bold text-sm">{c.subject}</h3><span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100">{c.status}</span></div>
                <div className="space-y-1.5 bg-gray-50 p-2.5 rounded-xl">{msgs.map((m: any, idx: number) => <div key={idx} className="text-xs"><b>{m.sender}:</b> {m.text}</div>)}</div>
                {c.status !== 'resolved' && (
                  <div className="flex gap-2">
                    <input type="text" placeholder="Message..." value={chatText[c.id] || ''} onChange={(e) => setChatText((p) => ({ ...p, [c.id]: e.target.value }))} className="flex-1 px-3 py-1.5 border rounded-lg text-xs" />
                    <button onClick={() => handleSendReply(c, myBiz?.name || 'Provider')} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold">Send</button>
                  </div>
                )}
              </div>
            );
          })}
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
