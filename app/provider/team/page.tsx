'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getCurrentBusinessId } from '@/lib/business'

type Worker = {
  id: string;
  name: string;
  phone: string;
  role: string;
  status: string;
  user_id?: string | null;
  invite_code?: string | null;
};

export default function ProviderTeamPage() {
  const supabase = createClient();
  const activeId = getCurrentBusinessId();

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [maxWorkersLimit, setMaxWorkersLimit] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [assignWorker, setAssignWorker] = useState<Worker | null>(null);
  const applySchedulePreset = (type: string) => {
    const dt = new Date();
    let label = "";
    if (type === "1h") { dt.setHours(dt.getHours() + 1); label = "1 Ghante Me"; }
    else if (type === "2h") { dt.setHours(dt.getHours() + 2); label = "2 Ghante Me"; }
    else if (type === "same") { label = "Same Day"; }
    else if (type === "next") { dt.setDate(dt.getDate() + 1); label = "Next Day"; }
    const d = dt.toISOString().split("T")[0];
    const t = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
    setTaskForm(prev => ({ ...prev, booking_date: d, booking_time: label ? `${t} (${label})` : t }));
  };
  const [taskForm, setTaskForm] = useState({ customer_name: "", customer_phone: "", customer_address: "", service_name: "", total_amount: "", notes: "", booking_date: new Date().toISOString().split("T")[0], booking_time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) });
  const [assigning, setAssigning] = useState(false);
  const [newWorker, setNewWorker] = useState({ name: '', phone: '', role: 'Technician' });

  const fetchWorkers = async () => {
    if (!activeId) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from('provider_workers')
      .select('*')
      .eq('business_id', activeId)
      .order('created_at', { ascending: false });
    if (!error && data) setWorkers(data as any);
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("plan_code, status")
      .eq("business_id", activeId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    let activeCode = sub?.plan_code;
    if (!activeCode) {
      const { data: basePlan } = await supabase
        .from("subscription_plans")
        .select("plan_code")
        .eq("role_type", "owner")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .limit(1)
        .maybeSingle();
      activeCode = basePlan?.plan_code;
    }
    if (activeCode) {
      const { data: planInfo } = await supabase
        .from("subscription_plans")
        .select("max_workers")
        .eq("plan_code", activeCode)
        .maybeSingle();
      setMaxWorkersLimit(Number(planInfo?.max_workers || 0));
    }
    setLoading(false);
  };

  useEffect(() => { fetchWorkers(); }, [activeId]);

  const handleAddWorker = async () => {
    if (!newWorker.name || !newWorker.phone) return alert("Name & Phone required");
    if (!activeId) return alert("Business ID missing");
    if (maxWorkersLimit > 0 && workers.length >= maxWorkersLimit) {
      return alert(`Aapke current plan me maximum ${maxWorkersLimit} workers hi add ho sakte hain. Aur workers add karne ke liye plan upgrade karein.`);
    }
    const code = 'WRK-' + Math.random().toString(36).substring(2, 8).toUpperCase();

    const { error } = await supabase.from('provider_workers').insert([{
      business_id: activeId,
      name: newWorker.name.trim(),
      phone: newWorker.phone.trim(),
      role: newWorker.role,
      invite_code: code,
      status: 'active'
    }]);

    if (!error) {
      setIsModalOpen(false);
      setNewWorker({ name: '', phone: '', role: 'Technician' });
      fetchWorkers();
    } else alert("Error adding worker: " + error.message);
  };

  const handleDeleteWorker = async (worker: Worker) => {
    if (!confirm(`Kya aap ${worker.name} ko team se permanently hatana chahte hain?`)) return;
    const { error } = await supabase
      .from("provider_workers")
      .delete()
      .eq("id", worker.id)
      .eq("business_id", activeId);
    if (!error) {
      setWorkers(workers.filter(w => w.id !== worker.id));
    } else {
      alert("Worker hatane me dikkat aayi: " + error.message);
    }
  };

  const handleAssignTask = async () => {
    if (!assignWorker || !activeId) return;
    if (!taskForm.customer_name.trim() || !taskForm.service_name.trim()) {
      return alert("Customer ka naam aur kaam (Service) bharna zaroori hai!");
    }
    setAssigning(true);
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    const { error } = await supabase.from("service_bookings").insert([{
      business_id: activeId,
      provider_business_id: activeId,
      assigned_worker_id: assignWorker.id,
      customer_name: taskForm.customer_name.trim(),
      customer_phone: taskForm.customer_phone.trim(),
      customer_address: taskForm.customer_address.trim(),
      service_name: taskForm.service_name.trim(),
      total_amount: Number(taskForm.total_amount) || 0,
      notes: taskForm.notes.trim(),
      booking_date: taskForm.booking_date ? new Date(taskForm.booking_date).toISOString() : new Date().toISOString(),
      booking_time: taskForm.booking_time || new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }),
      status: "assigned",
      payment_status: "unpaid",
      completion_otp: otp
    }]);
    setAssigning(false);
    if (!error) {
      alert(`Kaam successfully ${assignWorker.name} ko assign ho gaya! (OTP: ${otp})`);
      setAssignWorker(null);
      const cur = { date: new Date().toISOString().split("T")[0], time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) };
      setTaskForm({ customer_name: "", customer_phone: "", customer_address: "", service_name: "", total_amount: "", notes: "", booking_date: cur.date, booking_time: cur.time });
    } else {
      alert("Kaam assign karne me dikkat aayi: " + error.message);
    }
  };

  const toggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    const { error } = await supabase.from('provider_workers').update({ status: newStatus }).eq('id', id);
    if (!error) setWorkers(workers.map(w => w.id === id ? { ...w, status: newStatus } : w));
  };

  const getInviteUrl = (w: Worker) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://vyapaarsetu.online';
    return `${origin}/worker?invite=${w.invite_code || w.id}`;
  };

  const copyInvite = (w: Worker) => {
    const url = getInviteUrl(w);
    navigator.clipboard?.writeText(url);
    alert(`Invite link copy ho gaya!\n${w.name} ko bhej dein:\n${url}`);
  };

  const shareWhatsApp = (w: Worker) => {
    const url = getInviteUrl(w);
    const cleanPhone = (w.phone || '').replace(/\D/g, '');
    const phoneWithCode = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const msg = encodeURIComponent(`Namaste ${w.name}, VyapaarSetu par hamari team join karne ke liye is link par click karke login/signup karein:\n${url}`);
    window.open(`https://wa.me/${phoneWithCode}?text=${msg}`, '_blank');
  };

  if (loading) return <div className="text-center py-20 font-bold text-blue-600">Loading Team...</div>;

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-5 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Team Management ({workers.length})</h1>
          <p className="text-sm text-gray-500">Apne ladko ko add karein aur invite link bhej kar kaam assign karein</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="w-full md:w-auto bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md">
          + Add Worker
        </button>
      </div>

      {workers.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
          <p className="text-gray-800 font-bold text-lg">Aapne abhi tak koi worker add nahi kiya hai.</p>
          <p className="text-gray-500 text-sm mt-1">Kisi ko bhi add karne ke liye upar button dabayein.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.map((worker) => (
            <div key={worker.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-lg">
                    {worker.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-gray-800">{worker.name}</h3>
                    <span className="text-xs text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded-full">{worker.role}</span>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${worker.user_id ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {worker.user_id ? '✓ Linked' : '⏳ Pending Login'}
                </span>
              </div>

              <div className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-xl flex justify-between items-center">
                <span>📞 {worker.phone}</span>
                <span className="font-mono text-[10px] text-slate-400">{worker.invite_code || ''}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="col-span-2 flex flex-wrap gap-1.5 mb-1">
                <button type="button" onClick={() => applySchedulePreset("1h")} className="text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg">1 Ghante Me</button>
                <button type="button" onClick={() => applySchedulePreset("2h")} className="text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-lg">2 Ghante Me</button>
                <button type="button" onClick={() => applySchedulePreset("same")} className="text-[11px] font-bold bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-lg">Same Day</button>
                <button type="button" onClick={() => applySchedulePreset("next")} className="text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 px-2.5 py-1 rounded-lg">Next Day</button>
              </div>
              <label className="text-xs font-bold text-gray-700">Date</label>
                <input type="date" value={taskForm.booking_date} onChange={(e) => setTaskForm({ ...taskForm, booking_date: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700">Time</label>
                <input type="text" value={taskForm.booking_time} onChange={(e) => setTaskForm({ ...taskForm, booking_time: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <button onClick={() => copyInvite(worker)} className="py-2 px-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold">
                  📋 Copy Link
                </button>
                <button onClick={() => shareWhatsApp(worker)} className="py-2 px-2 bg-emerald-600 text-white rounded-xl text-xs font-bold">
                  💬 WhatsApp Invite
                </button>
              </div>

              <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
                <span className="text-xs text-gray-500 font-medium">Status: {worker.status}</span>
                <div className="flex items-center gap-2 flex-wrap">
                    <button onClick={() => { const cur = { date: new Date().toISOString().split("T")[0], time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }) }; setTaskForm(prev => ({ ...prev, booking_date: cur.date, booking_time: cur.time })); setAssignWorker(worker); }} className="text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 px-3 py-1 rounded-lg hover:bg-blue-100">
                      + Assign Kaam
                    </button>
                    <button onClick={() => toggleStatus(worker.id, worker.status)} className="text-xs font-bold text-gray-600 border border-gray-200 px-3 py-1 rounded-lg">
                      {worker.status === 'active' ? 'Mark Inactive' : 'Mark Active'}
                    </button>
                    <button onClick={() => handleDeleteWorker(worker)} className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-3 py-1 rounded-lg hover:bg-red-100">
                      Remove
                    </button>
                  </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {assignWorker && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-3 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-gray-800">Assign Offline Kaam ({assignWorker.name})</h2>
            <div>
              <label className="text-xs font-bold text-gray-700">Customer Name *</label>
              <input type="text" placeholder="e.g. Rahul Verma" value={taskForm.customer_name} onChange={(e) => setTaskForm({ ...taskForm, customer_name: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700">Customer Mobile</label>
              <input type="tel" placeholder="e.g. 9876543210" value={taskForm.customer_phone} onChange={(e) => setTaskForm({ ...taskForm, customer_phone: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700">Address / Location</label>
              <input type="text" placeholder="e.g. Civil Lines, Bareilly" value={taskForm.customer_address} onChange={(e) => setTaskForm({ ...taskForm, customer_address: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-700">Kaam / Service Details *</label>
              <input type="text" placeholder="e.g. AC Gas Refill & Service" value={taskForm.service_name} onChange={(e) => setTaskForm({ ...taskForm, service_name: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-gray-700">Charge (₹)</label>
                <input type="number" placeholder="e.g. 1200" value={taskForm.total_amount} onChange={(e) => setTaskForm({ ...taskForm, total_amount: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-700">Extra Notes</label>
                <input type="text" placeholder="Urgent / Evening" value={taskForm.notes} onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })} className="w-full p-2.5 border border-gray-300 rounded-xl mt-1 text-sm" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setAssignWorker(null)} className="flex-1 bg-gray-100 py-2.5 rounded-xl font-bold text-gray-700 text-sm">Cancel</button>
              <button onClick={handleAssignTask} disabled={assigning} className="flex-1 bg-blue-600 py-2.5 rounded-xl font-bold text-white text-sm">
                {assigning ? "Assigning..." : "Assign Karein"}
              </button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h2 className="text-xl font-bold text-gray-800">Add New Worker</h2>
            <div>
              <label className="text-sm font-bold text-gray-700">Worker Name *</label>
              <input type="text" placeholder="e.g. Ramesh" value={newWorker.name} onChange={(e) => setNewWorker({ ...newWorker, name: e.target.value })} className="w-full p-3 border border-gray-300 rounded-xl mt-1" />
            </div>
            <div>
              <label className="text-sm font-bold text-gray-700">Phone Number *</label>
              <input type="tel" placeholder="e.g. 9876543210" value={newWorker.phone} onChange={(e) => setNewWorker({ ...newWorker, phone: e.target.value })} className="w-full p-3 border border-gray-300 rounded-xl mt-1" />
            </div>
            <div>
              <label className="text-sm font-bold text-gray-700">Role / Skill *</label>
              <select value={newWorker.role} onChange={(e) => setNewWorker({ ...newWorker, role: e.target.value })} className="w-full p-3 border border-gray-300 rounded-xl mt-1 bg-white">
                <option value="Technician">Technician (AC, Fridge, etc.)</option>
                <option value="Plumber">Plumber</option>
                <option value="Electrician">Electrician</option>
                <option value="Helper">Helper</option>
                <option value="Manager">Manager</option>
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 py-3 rounded-xl font-bold text-gray-700">Cancel</button>
              <button onClick={handleAddWorker} className="flex-1 bg-blue-600 py-3 rounded-xl font-bold text-white">Save Worker</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
