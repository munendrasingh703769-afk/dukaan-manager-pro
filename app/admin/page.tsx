'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

const ADMIN_EMAIL = 'munendrasingh703769@gmail.com';

export default function AdminDashboardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [authStatus, setAuthStatus] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [activeTab, setActiveTab] = useState<'subscriptions' | 'categories' | 'deleted'>('subscriptions');

  const [businesses, setBusinesses] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [deletedAccounts, setDeletedAccounts] = useState<any[]>([]);

  const [selectedBusiness, setSelectedBusiness] = useState('');
  const [planMonths, setPlanMonths] = useState('1');
  const [planAmount, setPlanAmount] = useState('299');
  const [activating, setActivating] = useState(false);

  const [newCatName, setNewCatName] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [selectedParentCat, setSelectedParentCat] = useState('');
  const [newSubName, setNewSubName] = useState('');

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      const email = (data?.user?.email || '').toLowerCase();
      if (email === ADMIN_EMAIL) {
        setAuthStatus('allowed');
      } else {
        setAuthStatus('denied');
        router.replace('/login');
      }
    });
    return () => {
      mounted = false;
    };
  }, [router]);

  const loadTabData = async () => {
    try {
      if (activeTab === 'subscriptions') {
        const [bizRes, subRes] = await Promise.all([
          supabase.from('businesses').select('id, business_name, owner_name, phone, subscription_status').order('created_at', { ascending: false }).limit(50),
          supabase.from('subscriptions').select('*').order('created_at', { ascending: false }).limit(50),
        ]);
        if (bizRes.data) setBusinesses(bizRes.data);
        if (subRes.data) setSubscriptions(subRes.data);
      } else if (activeTab === 'categories') {
        const [catRes, subCatRes] = await Promise.all([
          supabase.from('service_categories').select('id, name, image_url, is_active').order('name').limit(80),
          supabase.from('service_subcategories').select('id, name, category_id').order('name').limit(150),
        ]);
        if (catRes.data) setCategories(catRes.data);
        if (subCatRes.data) setSubcategories(subCatRes.data);
      } else if (activeTab === 'deleted') {
        const delRes = await supabase.from('deleted_accounts').select('*').order('deleted_at', { ascending: false }).limit(40);
        if (delRes.data) setDeletedAccounts(delRes.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (authStatus === 'allowed') loadTabData();
  }, [authStatus, activeTab]);

  const handleManualActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBusiness) return alert('Pehle Business chunein');
    setActivating(true);
    try {
      const months = Math.max(1, parseInt(planMonths) || 1);
      const endDate = new Date(Date.now() + months * 30 * 86400000).toISOString();
      await supabase.from('businesses').update({ subscription_status: 'active', subscription_end_date: endDate }).eq('id', selectedBusiness);
      await supabase.from('subscriptions').insert([{ business_id: selectedBusiness, plan_name: `${months} Month Manual Plan`, amount: parseFloat(planAmount) || 0, status: 'active', current_period_end: endDate }]);
      alert('Plan successfully activate ho gaya!');
      setSelectedBusiness('');
      loadTabData();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setActivating(false);
    }
  };

  const handleApprovePending = async (sub: any) => {
    try {
      const endDate = new Date(Date.now() + 30 * 86400000).toISOString();
      await supabase.from('subscriptions').update({ status: 'active', current_period_end: endDate }).eq('id', sub.id);
      if (sub.business_id) {
        await supabase.from('businesses').update({ subscription_status: 'active', subscription_end_date: endDate }).eq('id', sub.business_id);
      }
      alert('Request Approved!');
      loadTabData();
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
  };

  const handlePhotoUpload = async (file: File | undefined, catId?: string) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return alert('Kripya 3MB se chhoti photo upload karein.');
    setUploadingId(catId || 'new');
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `categories/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('product-images').upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(path);
      if (urlData?.publicUrl) {
        if (catId) {
          await supabase.from('service_categories').update({ image_url: urlData.publicUrl }).eq('id', catId);
          loadTabData();
        } else {
          setNewCatImage(urlData.publicUrl);
        }
      }
    } catch (err: any) {
      alert('Upload Error: ' + err.message);
    } finally {
      setUploadingId(null);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await supabase.from('service_categories').insert([{ name: newCatName.trim(), image_url: newCatImage || null, is_active: true }]);
    setNewCatName('');
    setNewCatImage('');
    loadTabData();
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentCat || !newSubName.trim()) return alert('Main Category aur Subcategory naam zaroori hai');
    await supabase.from('service_subcategories').insert([{ category_id: selectedParentCat, name: newSubName.trim() }]);
    setNewSubName('');
    loadTabData();
  };

  if (authStatus === 'checking') {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-bold text-slate-600">Loading Admin Panel...</div>;
  }
  if (authStatus === 'denied') return null;

  const pendingSubs = subscriptions.filter((s) => s.status === 'pending');
  const activeSubs = subscriptions.filter((s) => s.status === 'active');

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-base font-black">Admin Master Panel</h1>
          <p className="text-[11px] text-slate-400">Active Users: {businesses.length} • Active Subs: {activeSubs.length}</p>
        </div>
        <Link href="/owner" className="px-3 py-1.5 bg-slate-800 rounded-xl text-xs font-bold">Owner Panel</Link>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl border shadow-sm">
          <button type="button" onClick={() => setActiveTab('subscriptions')} className={`py-2 rounded-xl text-xs font-extrabold ${activeTab === 'subscriptions' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Users &amp; Plans</button>
          <button type="button" onClick={() => setActiveTab('categories')} className={`py-2 rounded-xl text-xs font-extrabold ${activeTab === 'categories' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Categories &amp; Photos</button>
          <button type="button" onClick={() => setActiveTab('deleted')} className={`py-2 rounded-xl text-xs font-extrabold ${activeTab === 'deleted' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Deleted Accounts</button>
        </div>

        {activeTab === 'subscriptions' && (
          <div className="space-y-4">
            <form onSubmit={handleManualActivate} className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
              <h2 className="text-sm font-black text-slate-900">Manual Business Plan Activation</h2>
              <select value={selectedBusiness} onChange={(e) => setSelectedBusiness(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                <option value="">-- Select Business / User ({businesses.length}) --</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>{b.business_name || 'Unnamed'} ({b.phone || b.owner_name || 'User'})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={planMonths} onChange={(e) => setPlanMonths(e.target.value)} placeholder="Months (1)" className="p-2.5 border rounded-xl text-xs font-bold" />
                <input type="number" value={planAmount} onChange={(e) => setPlanAmount(e.target.value)} placeholder="Amount (₹)" className="p-2.5 border rounded-xl text-xs font-bold" />
              </div>
              <button type="submit" disabled={activating} className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-extrabold">{activating ? 'Activating...' : 'Activate Plan Now'}</button>
            </form>

            {pendingSubs.length > 0 && (
              <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
                <h2 className="text-sm font-black text-amber-700">Pending Plan Requests ({pendingSubs.length})</h2>
                {pendingSubs.map((s) => (
                  <div key={s.id} className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">{s.plan_name || 'Plan Request'}</p>
                      <p className="text-[11px] text-slate-600">₹{s.amount || 0}</p>
                    </div>
                    <button type="button" onClick={() => handleApprovePending(s)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-extrabold">Approve</button>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
              <h2 className="text-sm font-black text-slate-900">Active User &amp; Business Details ({businesses.length})</h2>
              <div className="space-y-2">
                {businesses.map((b) => (
                  <div key={b.id} className="p-3 bg-slate-50 rounded-xl border flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{b.business_name || 'Business'}</p>
                      <p className="text-[11px] text-slate-500">{b.owner_name || ''} • {b.phone || 'No Phone'}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${b.subscription_status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{b.subscription_status || 'trial'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="space-y-4">
            <form onSubmit={handleAddCategory} className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
              <h2 className="text-sm font-black text-slate-900">Add Main Category &amp; Photo</h2>
              <input required value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="Main Category Name (e.g. Plumber)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
              <div className="flex items-center gap-2">
                <label className="px-3.5 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-extrabold cursor-pointer">
                  {uploadingId === 'new' ? 'Uploading...' : 'Choose Category Photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.item(0) || undefined)} />
                </label>
                {newCatImage && <span className="text-xs font-bold text-emerald-600">Photo Ready ✓</span>}
              </div>
              <button type="submit" className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-xs font-extrabold">Save Category</button>
            </form>

            <form onSubmit={handleAddSubcategory} className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
              <h2 className="text-sm font-black text-slate-900">Add Subcategory</h2>
              <select value={selectedParentCat} onChange={(e) => setSelectedParentCat(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                <option value="">-- Select Main Category --</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input required value={newSubName} onChange={(e) => setNewSubName(e.target.value)} placeholder="Subcategory Name (e.g. Tap Repair)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
              <button type="submit" className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-extrabold">Save Subcategory ({subcategories.length})</button>
            </form>

            <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
              <h2 className="text-sm font-black text-slate-900">All Categories &amp; Photo Upload ({categories.length})</h2>
              {categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-xl border">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {c.image_url ? (
                      <img src={c.image_url} alt={c.name} loading="lazy" decoding="async" className="w-10 h-10 rounded-xl object-cover border bg-white shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 shrink-0">NoImg</div>
                    )}
                    <span className="text-xs font-extrabold text-slate-800 truncate">{c.name}</span>
                  </div>
                  <label className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0">
                    {uploadingId === c.id ? 'Uploading...' : c.image_url ? 'Change Photo' : 'Upload Photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.item(0) || undefined, c.id)} />
                  </label>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'deleted' && (
          <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
            <h2 className="text-sm font-black text-slate-900">Deleted Accounts History ({deletedAccounts.length})</h2>
            {deletedAccounts.length === 0 ? (
              <p className="text-xs text-slate-500">Koi deleted account record nahi hai.</p>
            ) : (
              deletedAccounts.map((d) => (
                <div key={d.id} className="p-3 bg-slate-50 rounded-xl border text-xs">
                  <p className="font-extrabold text-slate-900">{d.full_name || d.email || 'Deleted User'}</p>
                  <p className="text-[11px] text-slate-500">{d.reason || 'User deleted account'}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
