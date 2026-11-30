'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const ADMIN_EMAIL = 'munendrasingh703769@gmail.com';

export default function AdminDashboardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [authStatus, setAuthStatus] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'categories' | 'marketplace' | 'deleted'>('overview');

  const [profiles, setProfiles] = useState<any[]>([]);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [affiliateList, setAffiliateList] = useState<any[]>([]);
  const [deletedAccounts, setDeletedAccounts] = useState<any[]>([]);

  const [bizCodeInput, setBizCodeInput] = useState('');
  const [selectedBusiness, setSelectedBusiness] = useState('');
  const [selectedPlan, setSelectedPlan] = useState('BASIC_1M|99|30');
  const [activating, setActivating] = useState(false);

  const [newCatName, setNewCatName] = useState('');
  const [newCatImage, setNewCatImage] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [selectedParentCat, setSelectedParentCat] = useState('');
  const [newSubName, setNewSubName] = useState('');

  const [affTitle, setAffTitle] = useState('');
  const [affPrice, setAffPrice] = useState('');
  const [affLink, setAffLink] = useState('');
  const [affImg, setAffImg] = useState('');

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      if ((data?.user?.email || '').toLowerCase() === ADMIN_EMAIL) {
        setAuthStatus('allowed');
      } else {
        setAuthStatus('denied');
        router.replace('/login');
      }
    });
    return () => { mounted = false; };
  }, [router]);

  const loadCoreData = async () => {
    try {
      const [profRes, bizRes, subRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(80),
        supabase.from('businesses').select('*').order('created_at', { ascending: false }).limit(80),
        supabase.from('subscriptions').select('*').order('created_at', { ascending: false }).limit(60),
      ]);
      if (profRes.data) setProfiles(profRes.data);
      if (bizRes.data) setBusinesses(bizRes.data);
      if (subRes.data) setSubscriptions(subRes.data);
    } catch (e) { console.error(e); }
  };

  const loadSecondaryData = async () => {
    try {
      if (activeTab === 'categories') {
        const [catRes, subCatRes] = await Promise.all([
          supabase.from('service_categories').select('id, name, image_url, is_active').order('name').limit(80),
          supabase.from('service_subcategories').select('id, name, category_id').order('name').limit(150),
        ]);
        if (catRes.data) setCategories(catRes.data);
        if (subCatRes.data) setSubcategories(subCatRes.data);
      } else if (activeTab === 'marketplace') {
        const [ordRes, affRes] = await Promise.all([
          supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(40),
          supabase.from('marketplace_listings').select('*').order('created_at', { ascending: false }).limit(40),
        ]);
        if (ordRes.data) setOrders(ordRes.data);
        if (affRes.data) setAffiliateList(affRes.data);
      } else if (activeTab === 'deleted') {
        const delRes = await supabase.from('deleted_accounts').select('*').order('deleted_at', { ascending: false }).limit(40);
        if (delRes.data) setDeletedAccounts(delRes.data);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => { if (authStatus === 'allowed') loadCoreData(); }, [authStatus]);
  useEffect(() => { if (authStatus === 'allowed') loadSecondaryData(); }, [authStatus, activeTab]);

  const activateForBusiness = async (bizId: string, planInfo: string) => {
    const parts = planInfo.split('|');
    const planCode = parts.at(0) || 'BASIC_1M';
    const amt = parseFloat(parts.at(1) || '99') || 0;
    const days = parseInt(parts.at(2) || '30') || 30;
    const endDate = new Date(Date.now() + days * 86400000).toISOString();

    await supabase.from('businesses').update({
      subscription_status: 'active',
      subscription_plan: planCode,
      subscription_end_date: endDate,
    }).eq('id', bizId);

    await supabase.from('subscriptions').insert([{
      business_id: bizId,
      plan_name: planCode,
      amount: amt,
      status: 'active',
      current_period_end: endDate,
    }]);
  };

  const handleManualActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActivating(true);
    try {
      let targetId = selectedBusiness;
      if (!targetId && bizCodeInput.trim()) {
        const code = bizCodeInput.trim().toUpperCase();
        const found = businesses.find((b) => String(b.business_code || b.referral_code || b.code || '').toUpperCase() === code);
        if (!found) { alert('Business Code nahi mila!'); setActivating(false); return; }
        targetId = found.id;
      }
      if (!targetId) { alert('Business Code dalein ya list se chunein'); setActivating(false); return; }
      await activateForBusiness(targetId, selectedPlan);
      alert('Plan successfully activate ho gaya!');
      setBizCodeInput(''); setSelectedBusiness('');
      loadCoreData();
    } catch (err: any) { alert('Error: ' + err.message); }
    finally { setActivating(false); }
  };

  const handleQuickUpgrade = async (bizId: string, label: string, planStr: string) => {
    if (!confirm(`${label} ka plan upgrade karein?`)) return;
    try {
      await activateForBusiness(bizId, planStr);
      alert(`${label} ka plan upgrade ho gaya!`);
      loadCoreData();
    } catch (err: any) { alert('Upgrade Error: ' + err.message); }
  };

  const handleApprovePending = async (sub: any) => {
    try {
      const endDate = new Date(Date.now() + 30 * 86400000).toISOString();
      await supabase.from('subscriptions').update({ status: 'active', current_period_end: endDate }).eq('id', sub.id);
      if (sub.business_id) {
        await supabase.from('businesses').update({ subscription_status: 'active', subscription_end_date: endDate }).eq('id', sub.business_id);
      }
      alert('Approved & Activated!');
      loadCoreData();
    } catch (err: any) { alert('Error: ' + err.message); }
  };

  const handlePhotoUpload = async (file: File | undefined, catId?: string) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return alert('3MB se chhoti photo upload karein.');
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
          loadSecondaryData();
        } else setNewCatImage(urlData.publicUrl);
      }
    } catch (err: any) { alert('Upload Error: ' + err.message); }
    finally { setUploadingId(null); }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await supabase.from('service_categories').insert([{ name: newCatName.trim(), image_url: newCatImage || null, is_active: true }]);
    setNewCatName(''); setNewCatImage(''); loadSecondaryData();
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentCat || !newSubName.trim()) return alert('Main Category aur Subcategory naam zaroori hai');
    await supabase.from('service_subcategories').insert([{ category_id: selectedParentCat, name: newSubName.trim() }]);
    setNewSubName(''); loadSecondaryData();
  };

  const handleAddAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!affTitle.trim()) return;
    await supabase.from('marketplace_listings').insert([{ title: affTitle.trim(), price: parseFloat(affPrice) || 0, product_url: affLink.trim() || null, image_url: affImg.trim() || null, is_affiliate: true }]);
    setAffTitle(''); setAffPrice(''); setAffLink(''); setAffImg(''); alert('Affiliate Product add ho gaya!'); loadSecondaryData();
  };

  const handleLogout = async () => { await supabase.auth.signOut(); router.replace('/login'); };

  if (authStatus === 'checking') return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-bold text-slate-600">Loading Admin Master Panel...</div>;
  if (authStatus === 'denied') return null;

  const activePlansCount = subscriptions.filter((s) => s.status === 'active').length;
  const pendingCount = subscriptions.filter((s) => s.status === 'pending').length;
  const totalRevenue = subscriptions.filter((s) => s.status === 'active').reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
  const activeUsersList = profiles.filter((p) => !p.is_deleted);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-base font-black">Admin Master Panel</h1>
          <p className="text-[11px] text-slate-400">Manage subscriptions, users, categories &amp; revenue</p>
        </div>
        <button type="button" onClick={handleLogout} className="px-3 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-extrabold">Logout</button>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white p-3 rounded-2xl border shadow-sm">
            <p className="text-[11px] font-bold text-slate-500">Total Subs</p>
            <p className="text-xl font-black text-slate-900 mt-1">{subscriptions.length}</p>
          </div>
          <div className="bg-white p-3 rounded-2xl border shadow-sm">
            <p className="text-[11px] font-bold text-slate-500">Active Plans</p>
            <p className="text-xl font-black text-emerald-600 mt-1">{activePlansCount}</p>
          </div>
          <div className="bg-amber-50/70 p-3 rounded-2xl border border-amber-200 shadow-sm">
            <p className="text-[11px] font-bold text-amber-800">Pending Requests</p>
            <p className="text-xl font-black text-amber-700 mt-1">{pendingCount}</p>
          </div>
          <div className="bg-emerald-600 text-white p-3 rounded-2xl shadow-sm">
            <p className="text-[11px] font-bold text-emerald-100">Total Revenue</p>
            <p className="text-xl font-black mt-1">₹{totalRevenue}</p>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl border shadow-sm">
          <button type="button" onClick={() => setActiveTab('overview')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${activeTab === 'overview' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Overview &amp; Plans</button>
          <button type="button" onClick={() => setActiveTab('users')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${activeTab === 'users' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Active Users ({activeUsersList.length})</button>
          <button type="button" onClick={() => setActiveTab('categories')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${activeTab === 'categories' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Categories &amp; Photos</button>
          <button type="button" onClick={() => setActiveTab('marketplace')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${activeTab === 'marketplace' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Marketplace &amp; Revenue</button>
          <button type="button" onClick={() => setActiveTab('deleted')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${activeTab === 'deleted' ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>Deleted</button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={() => setActiveTab('marketplace')} className="bg-white p-3 rounded-2xl border shadow-sm text-left">
                <p className="text-xs font-black text-slate-900">Affiliate Products</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Add Amazon/Flipkart items</p>
              </button>
              <button type="button" onClick={() => setActiveTab('marketplace')} className="bg-white p-3 rounded-2xl border shadow-sm text-left">
                <p className="text-xs font-black text-slate-900">Marketplace Orders</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Verify UPI &amp; orders</p>
              </button>
              <button type="button" onClick={() => setActiveTab('marketplace')} className="bg-white p-3 rounded-2xl border shadow-sm text-left">
                <p className="text-xs font-black text-slate-900">Revenue &amp; Commissions</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Earnings &amp; payouts</p>
              </button>
            </div>

            <form onSubmit={handleManualActivate} className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
              <h2 className="text-sm font-black text-slate-900">Manual Activate (Offline)</h2>
              <input value={bizCodeInput} onChange={(e) => setBizCodeInput(e.target.value)} placeholder="Business Code (E.G. VYAP-1234)" className="w-full p-2.5 border rounded-xl text-xs font-bold uppercase" />
              <select value={selectedBusiness} onChange={(e) => setSelectedBusiness(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                <option value="">-- Ya list se Business chunein ({businesses.length}) --</option>
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>{b.business_name || b.name || 'Business'} ({b.business_code || b.phone || 'ID'})</option>
                ))}
              </select>
              <select value={selectedPlan} onChange={(e) => setSelectedPlan(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                <option value="BASIC_1M|99|30">Basic - 1 Month - ₹99 (30 days)</option>
                <option value="PRO_3M|249|90">Pro - 3 Months - ₹249 (90 days)</option>
                <option value="PREMIUM_1Y|799|365">Premium - 1 Year - ₹799 (365 days)</option>
              </select>
              <button type="submit" disabled={activating} className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-xs font-extrabold">{activating ? 'Activating...' : 'Activate Plan'}</button>
            </form>

            <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
              <h2 className="text-sm font-black text-slate-900">Recent Transactions ({subscriptions.length})</h2>
              {subscriptions.map((s) => {
                const biz = businesses.find((b) => b.id === s.business_id);
                const label = biz?.business_name || biz?.name || s.business_name || 'Business User';
                const code = biz?.business_code || biz?.code || 'N/A';
                return (
                  <div key={s.id} className="p-3 bg-slate-50 rounded-xl border space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-black text-slate-900">{label}</p>
                        <p className="text-[10px] text-slate-500">{code}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-black text-emerald-700">₹{s.amount || 0}</p>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold ${s.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{s.plan_name || 'PLAN'} • {String(s.status || 'pending').toUpperCase()}</span>
                      </div>
                    </div>
                    {s.status === 'pending' && (
                      <button type="button" onClick={() => handleApprovePending(s)} className="w-full py-2 bg-emerald-600 text-white rounded-lg text-xs font-extrabold">✓ Approve &amp; Activate</button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
            <h2 className="text-sm font-black text-slate-900">Active Users &amp; Plan Upgrade ({activeUsersList.length})</h2>
            {activeUsersList.map((u) => {
              const biz = businesses.find((b) => b.owner_id === u.id || b.user_id === u.id);
              const displayName = biz?.business_name || biz?.name || u.full_name || u.name || 'User';
              const status = biz?.subscription_status || 'free';
              return (
                <div key={u.id} className="p-3 bg-slate-50 rounded-xl border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{displayName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{u.phone || u.email || 'No Contact'} • Role: {u.user_type || 'user'}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{status.toUpperCase()}</span>
                  </div>
                  {biz ? (
                    <div className="flex gap-1.5 pt-1">
                      <button type="button" onClick={() => handleQuickUpgrade(biz.id, displayName, 'BASIC_1M|99|30')} className="flex-1 py-1.5 bg-blue-600 text-white rounded-lg text-[11px] font-extrabold">Upgrade 1M (₹99)</button>
                      <button type="button" onClick={() => handleQuickUpgrade(biz.id, displayName, 'PREMIUM_1Y|799|365')} className="flex-1 py-1.5 bg-amber-500 text-slate-950 rounded-lg text-[11px] font-extrabold">Upgrade Pro 1Y</button>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-400">Customer Account (No Business Store)</p>
                  )}
                </div>
              );
            })}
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
              <input required value={newSubName} onChange={(e) => setNewSubName(e.target.value)} placeholder="Subcategory Name" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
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

        {activeTab === 'marketplace' && (
          <div className="space-y-4">
            <form onSubmit={handleAddAffiliate} className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
              <h2 className="text-sm font-black text-slate-900">Add Affiliate Product (Amazon/Flipkart)</h2>
              <input required value={affTitle} onChange={(e) => setAffTitle(e.target.value)} placeholder="Product Title" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="number" value={affPrice} onChange={(e) => setAffPrice(e.target.value)} placeholder="Price (₹)" className="p-2.5 border rounded-xl text-xs font-semibold" />
                <input value={affLink} onChange={(e) => setAffLink(e.target.value)} placeholder="Affiliate Link URL" className="p-2.5 border rounded-xl text-xs font-semibold" />
              </div>
              <input value={affImg} onChange={(e) => setAffImg(e.target.value)} placeholder="Product Image URL" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
              <button type="submit" className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-xs font-extrabold">+ Add Affiliate Product ({affiliateList.length})</button>
            </form>

            <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
              <h2 className="text-sm font-black text-slate-900">Marketplace Orders &amp; UPI Verification ({orders.length})</h2>
              {orders.length === 0 ? <p className="text-xs text-slate-500">Abhi koi marketplace order nahi hai.</p> : orders.map((o) => (
                <div key={o.id} className="p-3 bg-slate-50 rounded-xl border flex items-center justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">Order #{String(o.id).slice(0, 6)} • ₹{o.total_amount || o.amount || 0}</p>
                    <p className="text-[11px] text-slate-500">Status: {o.status || 'pending'}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-extrabold">{o.payment_method || 'UPI'}</span>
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
