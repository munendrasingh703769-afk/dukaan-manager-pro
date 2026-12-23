'use client';
import { generateAutoCategoryImageUrl } from '@/lib/autoCategoryVisual';
import AdminSupportSection from '@/components/AdminSupportSection';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const ADMIN_EMAIL = 'munendrasingh703769@gmail.com';

export default function AdminDashboardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [authStatus, setAuthStatus] = useState<'checking' | 'allowed' | 'denied'>('checking');
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'categories' | 'items' | 'marketplace' | 'deleted' | 'plans'>('overview');
  const [allBizProducts, setAllBizProducts] = useState<any[]>([]);
  const [allBizServices, setAllBizServices] = useState<any[]>([]);
  const [itemRoleFilter, setItemRoleFilter] = useState<'all' | 'service_provider' | 'owner' | 'manufacturer'>('all');
  const [itemSearch, setItemSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'customer' | 'service_provider' | 'owner' | 'manufacturer'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [upgradeModalUser, setUpgradeModalUser] = useState<any | null>(null);
  const [allPlans, setAllPlans] = useState<any[]>([]);
  const [pendingPosts, setPendingPosts] = useState<any[]>([]);
  const [allMpPosts, setAllMpPosts] = useState<any[]>([]);
  const [txFilter, setTxFilter] = useState<'all' | 'active' | 'pending' | 'revenue'>('all');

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
  const [newCatNameHi, setNewCatNameHi] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatType, setNewCatType] = useState('service');
  const [newCatImage, setNewCatImage] = useState('');
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [selectedParentCat, setSelectedParentCat] = useState('');
  const [selectedParentSub, setSelectedParentSub] = useState('');
  const [newSubName, setNewSubName] = useState('');
  const [newSubNameHi, setNewSubNameHi] = useState('');
  const [newSubDesc, setNewSubDesc] = useState('');
  const [masterServices, setMasterServices] = useState<any[]>([]);
  const [serviceRequests, setServiceRequests] = useState<any[]>([]);
  const [newSrvCatId, setNewSrvCatId] = useState('');
  const [newSrvSubId, setNewSrvSubId] = useState('');
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvNameHi, setNewSrvNameHi] = useState('');
  const [newSrvPrice, setNewSrvPrice] = useState('');
  const [newSrvDesc, setNewSrvDesc] = useState('');
  const [catSubTab, setCatSubTab] = useState<'manage' | 'services' | 'merge' | 'requests'>('manage');
  const [catSearch, setCatSearch] = useState('');
  const [editingCat, setEditingCat] = useState<any | null>(null);
  const [editingSub, setEditingSub] = useState<any | null>(null);
  const [editingSrv, setEditingSrv] = useState<any | null>(null);
  const [transferModal, setTransferModal] = useState<{ type: 'sub' | 'srv'; item: any } | null>(null);
  const [transferTargetCat, setTransferTargetCat] = useState('');
  const [transferTargetSub, setTransferTargetSub] = useState('');
  const [mergeSourceSrv, setMergeSourceSrv] = useState('');
  const [mergeTargetSrv, setMergeTargetSrv] = useState('');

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
      const { data: spData } = await supabase.from('subscription_plans').select('*').eq('is_active', true).order('display_order', { ascending: true });
      if (spData) setAllPlans(spData);
      const { data: mpAll } = await supabase.from("marketplace_listings").select("*").order("created_at", { ascending: false });
      setAllMpPosts(mpAll || []);
      setPendingPosts((mpAll || []).filter((x: any) => x.status === "pending_approval"));
      if (bizRes.data) setBusinesses(bizRes.data);
      if (subRes.data) setSubscriptions(subRes.data);
    } catch (e) { console.error(e); }
  };

  const loadSecondaryData = async () => {
    try {
      if (activeTab === 'categories') {
        const [catRes, subCatRes, srvRes, reqRes] = await Promise.all([
          supabase.from('service_categories').select('*').order('display_order', { ascending: true }).order('name', { ascending: true }),
          supabase.from('service_subcategories').select('*').order('display_order', { ascending: true }).order('name', { ascending: true }),
          supabase.from('master_services').select('*').order('display_order', { ascending: true }).order('name', { ascending: true }),
          supabase.from('custom_service_requests').select('*').order('created_at', { ascending: false }),
        ]);
        if (catRes.data) setCategories(catRes.data);
        if (subCatRes.data) setSubcategories(subCatRes.data);
        if (srvRes.data) setMasterServices(srvRes.data);
        if (reqRes.data) setServiceRequests(reqRes.data);
      } else if (activeTab === 'items') {
        const [prodRes, srvRes] = await Promise.all([
          supabase.from('products').select('*, businesses(id, name, business_type, owner_id)').order('created_at', { ascending: false }),
          supabase.from('services').select('*, businesses(id, name, business_type, owner_id)').order('created_at', { ascending: false }),
        ]);
        if (prodRes.data) setAllBizProducts(prodRes.data);
        if (srvRes.data) setAllBizServices(srvRes.data);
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

  const handlePhotoUpload = async (file: File | undefined, targetId?: string, targetType: "cat" | "sub" | "srv" = "cat") => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return alert("3MB se chhoti photo upload karein.");
    setUploadingId(targetId || "new");
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = "categories/" + Date.now() + "." + ext;
      const { error: upErr } = await supabase.storage.from("product-images").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(path);
      if (urlData?.publicUrl) {
        if (targetId && targetType === "cat") {
          await supabase.from("service_categories").update({ image_url: urlData.publicUrl }).eq("id", targetId);
          loadSecondaryData();
        } else if (targetId && targetType === "sub") {
          await supabase.from("service_subcategories").update({ image_url: urlData.publicUrl }).eq("id", targetId);
          loadSecondaryData();
        } else if (targetId && targetType === "srv") {
          await supabase.from("master_services").update({ image_url: urlData.publicUrl }).eq("id", targetId);
          loadSecondaryData();
        } else {
          setNewCatImage(urlData.publicUrl);
        }
      }
    } catch (err: any) { alert("Upload Error: " + err.message); }
    finally { setUploadingId(null); }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const isDup = categories.some((c) => c.name.toLowerCase() === newCatName.trim().toLowerCase());
    if (isDup && !confirm("Ye category pehle se maujood hai. Phir bhi add karein?")) return;
    const { error } = await supabase.from("service_categories").insert([{
      name: newCatName.trim(),
      name_hi: newCatNameHi.trim(),
      description: newCatDesc.trim(),
      marketplace_type: newCatType,
      image_url: newCatImage || generateAutoCategoryImageUrl(newCatName.trim()),
      is_active: true,
      display_order: categories.length + 1,
    }]);
    if (error) return alert("Error: " + error.message);
    setNewCatName(""); setNewCatNameHi(""); setNewCatDesc(""); setNewCatImage("");
    loadSecondaryData();
  };

  const handleAddSubcategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentCat || !newSubName.trim()) return alert("Main Category aur Subcategory naam zaroori hai");
    const isDup = subcategories.some((s) => s.category_id === selectedParentCat && s.name.toLowerCase() === newSubName.trim().toLowerCase());
    if (isDup && !confirm("Ye subcategory pehle se is category me hai. Phir bhi add karein?")) return;
    const { error } = await supabase.from("service_subcategories").insert([{
      category_id: selectedParentCat,
      parent_subcategory_id: selectedParentSub || null,
      name: newSubName.trim(),
      name_hi: newSubNameHi.trim(),
      description: newSubDesc.trim(),
      image_url: generateAutoCategoryImageUrl(newSubName.trim()),
      is_active: true,
      display_order: subcategories.length + 1,
    }]);
    if (error) return alert("Error: " + error.message);
    setNewSubName(""); setNewSubNameHi(""); setNewSubDesc(""); setSelectedParentSub("");
    loadSecondaryData();
  };

  const handleAddMasterService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrvCatId || !newSrvName.trim()) return alert("Parent Category aur Service naam zaroori hai");
    const isDup = masterServices.some((s) => s.name.toLowerCase() === newSrvName.trim().toLowerCase());
    if (isDup && !confirm("Ye service pehle se maujood hai. Phir bhi add karein?")) return;
    const { error } = await supabase.from("master_services").insert([{
      category_id: newSrvCatId,
      subcategory_id: newSrvSubId || null,
      name: newSrvName.trim(),
      name_hi: newSrvNameHi.trim(),
      description: newSrvDesc.trim(),
      base_price: parseFloat(newSrvPrice) || 0,
      is_active: true,
      display_order: masterServices.length + 1,
    }]);
    if (error) return alert("Error: " + error.message);
    setNewSrvName(""); setNewSrvNameHi(""); setNewSrvPrice(""); setNewSrvDesc("");
    loadSecondaryData();
  };

  const handleUpdateCategory = async () => {
    if (!editingCat?.name?.trim()) return;
    await supabase.from("service_categories").update({
      name: editingCat.name.trim(),
      name_hi: editingCat.name_hi || "",
      description: editingCat.description || "",
      marketplace_type: editingCat.marketplace_type || "service",
      display_order: Number(editingCat.display_order) || 0,
    }).eq("id", editingCat.id);
    setEditingCat(null); loadSecondaryData();
  };

  const handleUpdateSubcategory = async () => {
    if (!editingSub?.name?.trim()) return;
    await supabase.from("service_subcategories").update({
      name: editingSub.name.trim(),
      name_hi: editingSub.name_hi || "",
      description: editingSub.description || "",
      display_order: Number(editingSub.display_order) || 0,
    }).eq("id", editingSub.id);
    setEditingSub(null); loadSecondaryData();
  };

  const handleUpdateService = async () => {
    if (!editingSrv?.name?.trim()) return;
    await supabase.from("master_services").update({
      name: editingSrv.name.trim(),
      name_hi: editingSrv.name_hi || "",
      description: editingSrv.description || "",
      base_price: parseFloat(editingSrv.base_price) || 0,
      display_order: Number(editingSrv.display_order) || 0,
    }).eq("id", editingSrv.id);
    setEditingSrv(null); loadSecondaryData();
  };

  const handleToggleActive = async (table: "service_categories" | "service_subcategories" | "master_services", id: string, current: boolean) => {
    await supabase.from(table).update({ is_active: !current }).eq("id", id);
    loadSecondaryData();
  };

  const handleReorder = async (table: "service_categories" | "service_subcategories" | "master_services", id: string, order: number) => {
    await supabase.from(table).update({ display_order: order }).eq("id", id);
    loadSecondaryData();
  };

  const handleExecuteTransfer = async () => {
    if (!transferModal || !transferTargetCat) return alert("Target Parent Category chunein");
    if (transferModal.type === "sub") {
      await supabase.from("service_subcategories").update({
        category_id: transferTargetCat,
        parent_subcategory_id: transferTargetSub || null,
      }).eq("id", transferModal.item.id);
    } else {
      await supabase.from("master_services").update({
        category_id: transferTargetCat,
        subcategory_id: transferTargetSub || null,
      }).eq("id", transferModal.item.id);
    }
    setTransferModal(null); setTransferTargetCat(""); setTransferTargetSub("");
    loadSecondaryData();
  };

  const handleMergeServices = async () => {
    if (!mergeSourceSrv || !mergeTargetSrv || mergeSourceSrv === mergeTargetSrv) {
      return alert("Do alag-alag services chunein");
    }
    if (!confirm("Duplicate service disable hokar Target service me merge ho jayegi. Aage badhein?")) return;
    await supabase.from("master_services").update({ is_active: false }).eq("id", mergeSourceSrv);
    alert("Services safely merged!");
    setMergeSourceSrv(""); setMergeTargetSrv("");
    loadSecondaryData();
  };

  const handleServiceRequestAction = async (req: any, status: "approved" | "rejected") => {
    if (status === "approved" && req.category_id) {
      await supabase.from("master_services").insert([{
        category_id: req.category_id,
        subcategory_id: req.subcategory_id || null,
        name: req.service_name || req.title || "New Service",
        name_hi: req.service_name_hi || "",
        description: req.description || "",
        is_active: true,
      }]);
    }
    await supabase.from("custom_service_requests").update({ status }).eq("id", req.id);
    loadSecondaryData();
  };

  const handleToggleUserStatus = async (u: any) => {
    const nextActive = u.is_active === false ? true : false;
    setProfiles((prev: any[]) => prev.map((p: any) => (p.id === u.id ? { ...p, is_active: nextActive } : p)));
    await supabase.from('profiles').update({ is_active: nextActive }).eq('id', u.id);
    const biz = (businesses || []).find((b: any) => b.owner_id === u.id);
    if (biz?.id) await supabase.from('businesses').update({ is_active: nextActive }).eq('id', biz.id);
  };

  const handleDeleteUserSafe = async (u: any, customReason?: string) => {
    const uid = u.user_id || u.id;
    if (!confirm('Kya aap "' + (u.full_name || u.email || 'User') + '" ko hamesha ke liye (Auth + Database) delete karna chahte hain?')) return;
    try {
      const res = await fetch('/api/admin/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid, reason: customReason || 'Deleted by Admin' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      setProfiles((prev: any[]) => prev.filter((p: any) => p.id !== uid));
      alert('User puri tarah se delete ho gaya hai!');
      loadCoreData();
      loadSecondaryData();
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
  };

  const handleRolePlanUpgrade = async (userObj: any, plan: any) => {
    if (!confirm('Kya aap "' + (userObj.full_name || userObj.email || 'User') + '" ke liye "' + plan.plan_name + ' (₹' + plan.price + ')" activate karna chahte hain?')) return;
    try {
      const endDate = new Date(Date.now() + (plan.duration_days || 30) * 86400000).toISOString();
      const biz = (businesses || []).find((b: any) => b.owner_id === userObj.id);
      if (biz?.id) {
        const { error: bizErr } = await supabase.from('businesses').update({
          subscription_status: 'active',
          subscription_plan: plan.plan_code,
          trial_ends_at: endDate,
          is_active: true
        }).eq('id', biz.id);
        if (bizErr) console.warn('Biz update:', bizErr.message);
      }

      const { error: profErr } = await supabase.from('profiles').update({
        subscription_status: 'active',
        subscription_plan: plan.plan_code,
        trial_ends_at: endDate,
        is_active: true
      }).eq('id', userObj.id);

      if (profErr) {
        alert('Database Error: ' + profErr.message);
        return;
      }

      await supabase.from('subscriptions').insert([{
        owner_id: userObj.id,
        plan_code: plan.plan_code,
        plan_name: plan.plan_name,
        amount: plan.price,
        status: 'active',
        current_period_end: endDate
      }]);

      // Instant UI Update
      setProfiles((prev: any[]) => prev.map((p: any) => p.id === userObj.id ? { ...p, subscription_status: 'active', subscription_plan: plan.plan_code, trial_ends_at: endDate } : p));
      if (biz?.id) {
        setBusinesses((prev: any[]) => prev.map((b: any) => b.id === biz.id ? { ...b, subscription_status: 'active', subscription_plan: plan.plan_code, trial_ends_at: endDate } : b));
      }

      alert('✅ Success! "' + plan.plan_name + '" (' + (plan.duration_days || 30) + ' days) activate ho gaya hai!');
      loadAllData();
    } catch (err: any) {
      alert('Error: ' + (err?.message || 'Plan activate nahi ho paya'));
    }
  };

  const handleAdminToggleItem = async (table: 'products' | 'services', id: string, current: boolean) => {
    await supabase.from(table).update({ is_active: !current }).eq('id', id);
    loadSecondaryData();
  };

  const handleAdminDeleteItem = async (table: 'products' | 'services', id: string, name: string) => {
    if (!confirm(`Kya aap "${name}" ko permanently delete karna chahte hain?`)) return;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) {
      alert('Is item ke orders/bookings maujood hain, isliye ise Inactive kar diya gaya hai.');
      await supabase.from(table).update({ is_active: false }).eq('id', id);
    }
    loadSecondaryData();
  };

  const handleAddAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!affTitle.trim()) return;
    await supabase.from('marketplace_listings').insert([{ title: affTitle.trim(), price: parseFloat(affPrice) || 0, product_url: affLink.trim() || null, image_url: affImg.trim() || null, is_affiliate: true }]);
    setAffTitle(''); setAffPrice(''); setAffLink(''); setAffImg(''); alert('Affiliate Product add ho gaya!'); loadSecondaryData();
  };

  const handleLogout = async () => { await supabase.auth.signOut(); router.replace('/login'); };

  const handleRejectSub = async (sub: any) => {
    if (!confirm('Kya aap is subscription request ko Reject karna chahte hain?')) return;
    await supabase.from('subscriptions').update({ status: 'rejected' }).eq('id', sub.id);
    setSubscriptions((prev: any[]) => prev.map((s: any) => s.id === sub.id ? { ...s, status: 'rejected' } : s));
    alert('Request Reject kar di gayi hai.');
  };

  const handleCancelSub = async (sub: any) => {
    if (!confirm('Kya aap is Active Plan ko Cancel karna chahte hain?')) return;
    await supabase.from('subscriptions').update({ status: 'cancelled' }).eq('id', sub.id);
    if (sub.owner_id) {
      await supabase.from('businesses').update({ subscription_status: 'inactive', subscription_plan: null }).eq('owner_id', sub.owner_id);
      await supabase.from('profiles').update({ subscription_status: 'inactive', subscription_plan: null }).eq('id', sub.owner_id);
    }
    setSubscriptions((prev: any[]) => prev.map((s: any) => s.id === sub.id ? { ...s, status: 'cancelled' } : s));
    alert('Plan Cancel kar diya gaya hai.');
    loadAllData();
  };

  if (authStatus === 'checking') return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm font-bold text-slate-600">Loading Admin Master Panel...</div>;
  if (authStatus === 'denied') return null;

  const activeUsersList = profiles.filter((p) => !p.is_deleted && String(p.user_type || '').toLowerCase() !== 'admin');
  const activeSubList = subscriptions.filter((s) => String(s.status || "").toLowerCase() === "active");
  const activePlanHolders = activeUsersList.filter((u: any) => {
    const b = businesses.find((bx: any) => bx.owner_id === u.id);
    const pCode = String(b?.subscription_plan || u.subscription_plan || "").trim();
    const subSt = String(b?.subscription_status || u.subscription_status || "").toLowerCase();
    return Boolean(pCode) && subSt !== "cancelled" && subSt !== "expired";
  });
  const activePlansCount = activePlanHolders.length;
  const pendingCount = subscriptions.filter((s) => String(s.status || "").toLowerCase() === "pending").length;
  const subRev = activeSubList.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
  const holderRev = activePlanHolders.reduce((acc, u: any) => {
    const b = businesses.find((bx: any) => bx.owner_id === u.id);
    const code = String(b?.subscription_plan || u.subscription_plan || "").toUpperCase();
    const matchedPlan = (Array.isArray(allPlans) ? allPlans : []).find((pl: any) => String(pl.plan_code || "").toUpperCase() === code);
    return acc + (Number(matchedPlan?.price) || 0);
  }, 0);
  const totalRevenue = subRev > 0 ? subRev : holderRev;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-indigo-50/40 to-slate-100 pb-14">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-4 py-4 flex items-center justify-between sticky top-0 z-20 shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <h1 className="text-base font-black tracking-tight">VyapaarSetu Admin</h1>
          </div>
          <p className="text-[11px] text-indigo-200 mt-0.5">Subscriptions, 4 Roles Users, Categories & Revenue</p>
        </div>
        <button type="button" onClick={handleLogout} className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold shadow-sm">
          Logout
        </button>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* 4 Clickable Gradient Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => { setActiveTab('overview'); setTxFilter('all'); }}
            className={`text-left p-3.5 rounded-2xl shadow-sm border transition-all ${txFilter === 'all' && activeTab === 'overview' ? 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-blue-500 ring-2 ring-blue-300' : 'bg-gradient-to-br from-blue-50 to-indigo-50 text-slate-900 border-blue-200'}`}
          >
            <p className={`text-[11px] font-bold ${txFilter === 'all' && activeTab === 'overview' ? 'text-blue-100' : 'text-blue-700'}`}>Inactive Subs</p>
            <p className="text-2xl font-black mt-1">{subscriptions.filter((s: any) => !["active", "pending"].includes(String(s.status || "").toLowerCase())).length}</p>
            <p className={`text-[9px] mt-0.5 ${txFilter === 'all' && activeTab === 'overview' ? 'text-blue-200' : 'text-slate-500'}`}>Expired / Cancelled</p>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('overview'); setTxFilter('active'); }}
            className={`text-left p-3.5 rounded-2xl shadow-sm border transition-all ${txFilter === 'active' && activeTab === 'overview' ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-emerald-500 ring-2 ring-emerald-300' : 'bg-gradient-to-br from-emerald-50 to-teal-50 text-slate-900 border-emerald-200'}`}
          >
            <p className={`text-[11px] font-bold ${txFilter === 'active' && activeTab === 'overview' ? 'text-emerald-100' : 'text-emerald-700'}`}>Active Plans</p>
            <p className="text-2xl font-black mt-1">{activePlansCount}</p>
            <p className={`text-[9px] mt-0.5 ${txFilter === 'active' && activeTab === 'overview' ? 'text-emerald-200' : 'text-slate-500'}`}>Tap to view</p>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('overview'); setTxFilter('pending'); }}
            className={`text-left p-3.5 rounded-2xl shadow-sm border transition-all ${txFilter === 'pending' && activeTab === 'overview' ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white border-amber-400 ring-2 ring-amber-300' : 'bg-gradient-to-br from-amber-50 to-orange-50 text-slate-900 border-amber-200'}`}
          >
            <p className={`text-[11px] font-bold ${txFilter === 'pending' && activeTab === 'overview' ? 'text-amber-100' : 'text-amber-700'}`}>Pending Requests</p>
            <p className="text-2xl font-black mt-1">{pendingCount}</p>
            <p className={`text-[9px] mt-0.5 ${txFilter === 'pending' && activeTab === 'overview' ? 'text-amber-100' : 'text-slate-500'}`}>Tap to approve</p>
          </button>

          <button
            type="button"
            onClick={() => { setActiveTab('overview'); setTxFilter('revenue'); }}
            className={`text-left p-3.5 rounded-2xl shadow-sm border transition-all ${txFilter === 'revenue' && activeTab === 'overview' ? 'bg-gradient-to-br from-purple-600 to-fuchsia-700 text-white border-purple-500 ring-2 ring-purple-300' : 'bg-gradient-to-br from-purple-50 to-fuchsia-50 text-slate-900 border-purple-200'}`}
          >
            <p className={`text-[11px] font-bold ${txFilter === 'revenue' && activeTab === 'overview' ? 'text-purple-100' : 'text-purple-700'}`}>Total Revenue</p>
            <p className="text-2xl font-black mt-1">₹{totalRevenue}</p>
            <p className={`text-[9px] mt-0.5 ${txFilter === 'revenue' && activeTab === 'overview' ? 'text-purple-200' : 'text-slate-500'}`}>Tap for details</p>
          </button>
        </div>

        {/* Navigation Pill Bar */}
        <div className="flex gap-1.5 overflow-x-auto bg-white/90 backdrop-blur p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          <button type="button" onClick={() => setActiveTab('overview')} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${activeTab === 'overview' ? 'bg-slate-900 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>Overview &amp; Plans</button>
          <button type="button" onClick={() => setActiveTab('users')} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${activeTab === 'users' ? 'bg-blue-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>Active Users ({activeUsersList.length})</button>
          <button type="button" onClick={() => setActiveTab('categories')} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${activeTab === 'categories' ? 'bg-indigo-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>Categories &amp; Photos</button>
          <button type="button" onClick={() => setActiveTab('items')} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${activeTab === 'items' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>3 Roles Items</button>
          <button type="button" onClick={() => setActiveTab('marketplace')} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${activeTab === 'marketplace' ? 'bg-purple-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>Marketplace &amp; Revenue</button>
          <button type="button" onClick={() => setActiveTab('deleted')} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${activeTab === 'deleted' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 hover:bg-slate-100'}`}>Deleted</button>
            <button type="button" onClick={() => setActiveTab('plans')} className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition-all ${activeTab === 'plans' ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}>👑 Manage Plans</button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <button type="button" onClick={() => setActiveTab('marketplace')} className="bg-gradient-to-br from-sky-50 to-blue-100/70 p-3 rounded-2xl border border-blue-200 shadow-sm text-left">
                <p className="text-xs font-black text-blue-950">Affiliate Products</p>
                <p className="text-[10px] text-blue-700 mt-0.5">Amazon/Flipkart items</p>
              </button>
              <button type="button" onClick={() => setActiveTab('marketplace')} className="bg-gradient-to-br from-amber-50 to-orange-100/70 p-3 rounded-2xl border border-amber-200 shadow-sm text-left">
                <p className="text-xs font-black text-amber-950">Marketplace Orders</p>
                <p className="text-[10px] text-amber-700 mt-0.5">Verify UPI &amp; orders</p>
              </button>
              <button type="button" onClick={() => setActiveTab('marketplace')} className="bg-gradient-to-br from-emerald-50 to-teal-100/70 p-3 rounded-2xl border border-emerald-200 shadow-sm text-left">
                <p className="text-xs font-black text-emerald-950">Revenue &amp; Payouts</p>
                <p className="text-[10px] text-emerald-700 mt-0.5">Earnings &amp; commissions</p>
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

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2 className="text-sm font-black text-slate-900">
                  {txFilter === 'active' ? 'Active Plans Details' : txFilter === 'pending' ? 'Pending Requests Details' : txFilter === 'revenue' ? 'Revenue Transactions' : 'Recent Transactions'} ({subscriptions.filter((s: any) => !["active", "pending"].includes(String(s.status || "").toLowerCase())).length})
                </h2>
                {txFilter !== 'all' && (
                  <button type="button" onClick={() => setTxFilter('all')} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[10px] font-extrabold">
                    Show All
                  </button>
                )}
              </div>

              {subscriptions
                .filter((sub: any) => {
                  if (txFilter === 'active') return sub.status === 'active';
                  if (txFilter === 'pending') return sub.status === 'pending';
                  if (txFilter === 'revenue') return sub.status === 'active' && Number(sub.amount || 0) > 0;
                  return true;
                })
                .map((sub: any) => {
                  const uProfile = profiles.find((p: any) => p.id === sub.owner_id);
                  const biz = businesses.find((b: any) => b.owner_id === sub.owner_id);
                  const displayName = biz?.name || uProfile?.full_name || uProfile?.email || 'User';
                  const effectiveRole = uProfile?.user_type === 'customer' && !biz ? 'customer' : String(biz?.business_type || uProfile?.user_type || 'owner');

                  return (
                    <div key={sub.id} className="p-3.5 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 space-y-2.5">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="text-xs font-black text-slate-900">{displayName}</p>
                          <p className="text-[10px] text-slate-500">
                            {biz?.business_code || uProfile?.phone || ''} • <span className="font-bold text-indigo-700">{sub.plan_name || sub.plan_code || 'Plan'}</span>
                          </p>
                          {sub.current_period_end && (
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Valid till: {new Date(sub.current_period_end).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-black text-emerald-700">₹{sub.amount || 0}</p>
                          <span className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase ${sub.status === 'active' ? 'bg-emerald-100 text-emerald-800' : sub.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                            PLAN • {sub.status}
                          </span>
                        </div>
                      </div>

                      {sub.status === 'pending' && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button type="button" onClick={() => handleApprovePending(sub)} className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-sm">
                            ✓ Approve &amp; Activate
                          </button>
                          <button type="button" onClick={() => handleRejectSub(sub)} className="py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-extrabold shadow-sm">
                            ✕ Reject
                          </button>
                        </div>
                      )}

                      {sub.status === 'active' && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (uProfile) {
                                setUpgradeModalUser({ user: uProfile, role: effectiveRole });
                              } else {
                                alert('User profile nahi mila.');
                              }
                            }}
                            className="py-1.5 bg-indigo-600 text-white rounded-xl text-[11px] font-extrabold"
                          >
                            Change Plan
                          </button>
                          <button type="button" onClick={() => handleCancelSub(sub)} className="py-1.5 bg-rose-100 text-rose-800 border border-rose-200 rounded-xl text-[11px] font-extrabold">
                            Cancel Plan
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="text-sm font-black text-slate-900">Users Management ({activeUsersList.length})</h2>
              <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Search naam, email ya phone..." className="px-3 py-1.5 border rounded-xl text-xs" />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'all', label: 'All (' + activeUsersList.length + ')' },
                { id: 'customer', label: 'Customers' },
                { id: 'service_provider', label: 'Providers' },
                { id: 'owner', label: 'Owners' },
                { id: 'manufacturer', label: 'Factory' },
              ].map((tab) => (
                <button key={tab.id} type="button" onClick={() => setUserRoleFilter(tab.id as any)} className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 ${userRoleFilter === tab.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              {activeUsersList
                .filter((u: any) => {
                  const biz = businesses.find((b: any) => b.owner_id === u.id);
                  const uType = String(u.user_type || '').toLowerCase();
                  const bType = String(biz?.business_type || '').toLowerCase();
                  if (uType === 'admin' || bType === 'admin') return false;

                  if (userRoleFilter === 'all') return true;
                  if (userRoleFilter === 'customer') {
                    return uType === 'customer' || (!uType && !biz);
                  }
                  if (userRoleFilter === 'service_provider') {
                    return uType !== 'customer' && (uType.includes('provider') || bType.includes('provider'));
                  }
                  if (userRoleFilter === 'manufacturer') {
                    return uType.includes('manufactur') || bType.includes('manufactur');
                  }
                  if (userRoleFilter === 'owner') {
                    const isProv = uType.includes('provider') || bType.includes('provider');
                    const isMfg = uType.includes('manufactur') || bType.includes('manufactur');
                    return !isProv && !isMfg && (uType === 'owner' || Boolean(biz));
                  }
                  return true;
                })
                .filter((u: any) => {
                  if (!userSearch) return true;
                  const q = userSearch.toLowerCase();
                  return String(u.full_name || '').toLowerCase().includes(q) || String(u.email || '').toLowerCase().includes(q) || String(u.phone || '').includes(q);
                })
                .slice(0, 60)
                .map((u: any) => {
                  const biz = businesses.find((b: any) => b.owner_id === u.id);
                  const uT = String(u.user_type || '').toLowerCase();
                  const bT = String(biz?.business_type || '').toLowerCase();
                  const effectiveRole = uT === 'customer' ? 'customer' : (uT.includes('provider') || bT.includes('provider')) ? 'service_provider' : (uT.includes('manufactur') || bT.includes('manufactur')) ? 'manufacturer' : (uT === 'owner' || biz) ? 'owner' : 'customer';
                  return (
                    <div key={String(u.id)} className="p-3 border rounded-2xl flex flex-wrap justify-between items-center gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">{String(u.full_name || 'User')}</p>
                        <p className="text-[11px] text-slate-500 truncate">{String(u.email || u.phone || '')} • <span className="font-bold uppercase text-indigo-700">{effectiveRole}</span></p>
                        {(biz?.subscription_status === 'active' || u.subscription_status === 'active') && (
                          <p className="text-[10px] font-extrabold text-emerald-700 mt-0.5">
                            ✓ Plan Active: {biz?.subscription_plan || u.subscription_plan || 'ACTIVE'}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => handleToggleUserStatus(u)} className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold ${u.is_active === false ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                          {u.is_active === false ? 'Inactive' : 'Active'}
                        </button>
                        <button type="button" onClick={() => setUpgradeModalUser({ user: u, role: effectiveRole })} className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-[10px] font-extrabold">
                          Upgrade
                        </button>
                        {(biz?.subscription_status === 'active' || u.subscription_status === 'active') && (
                          <button type="button" onClick={async () => {
                            if (!confirm("Kya aap is user ka active plan cancel karna chahte hain?")) return;
                            const { error: e1 } = await supabase.from("profiles").update({ subscription_plan: null, subscription_status: "cancelled" }).eq("id", u.id);
                            if (e1) return alert("Profile error: " + e1.message);
                            if (biz?.id) {
                              const { error: e2 } = await supabase.from("businesses").update({ subscription_status: "cancelled" }).eq("id", biz.id);
                              if (e2) return alert("Business error: " + e2.message);
                            }
                            const prevPlanCode = String(biz?.subscription_plan || u.subscription_plan || "PLAN");
                          const { data: updSubs } = await supabase.from("subscriptions").update({ status: "cancelled" }).eq("owner_id", u.id).eq("status", "active").select("id");
                          if (!updSubs || updSubs.length === 0) {
                            await supabase.from("subscriptions").insert({ owner_id: u.id, plan_code: prevPlanCode, status: "cancelled", amount: 0 });
                          }
                            setProfiles((prev: any[]) => prev.map((x) => x.id === u.id ? { ...x, subscription_plan: null, subscription_status: "cancelled" } : x));
                            if (biz?.id) setBusinesses((prev: any[]) => prev.map((x) => x.id === biz.id ? { ...x, subscription_plan: null, subscription_status: "cancelled" } : x));
                            alert("✅ Plan cancel kar diya gaya hai!");
                          }} className="px-2.5 py-1 bg-amber-600 text-white rounded-lg text-[10px] font-extrabold">
                            Cancel Plan
                          </button>
                        )}
                        <button type="button" onClick={() => handleDeleteUserSafe(u)} className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-extrabold">
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
            {upgradeModalUser && (() => {
              const role = String(upgradeModalUser.role || 'owner').toLowerCase();
              const safePlans = Array.isArray(allPlans) ? allPlans : [];
              const matchingPlans = role === 'manufacturer'
                ? []
                : role === 'customer'
                ? safePlans.filter((p: any) => p.is_active !== false && String(p.plan_tier || p.role_type || '').toLowerCase() === 'customer')
                : safePlans.filter((p: any) => String(p.role_type || 'owner').toLowerCase() !== 'customer');

              return (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-2xl p-4 w-full max-w-sm space-y-2.5">
                    <div className="flex justify-between items-center border-b pb-2">
                      <h3 className="text-xs font-black">Upgrade: {String(upgradeModalUser.user?.full_name || 'User')} ({role.toUpperCase()})</h3>
                      <button type="button" onClick={() => setUpgradeModalUser(null)} className="text-slate-400 font-bold text-sm">✕</button>
                    </div>
                    {role === 'manufacturer' ? (
                      <p className="text-xs text-slate-600 py-3 text-center font-semibold">Manufacturing plans baad me add kiye jayenge.</p>
                    ) : matchingPlans.length === 0 ? (
                      <p className="text-xs text-slate-500 py-3 text-center">Is role ke liye koi active plan database me nahi mila.</p>
                    ) : (
                      matchingPlans.map((pl: any) => (
                        <button
                          key={String(pl.id)}
                          type="button"
                          onClick={() => { handleRolePlanUpgrade(upgradeModalUser.user, pl); setUpgradeModalUser(null); }}
                          className="w-full p-2.5 border rounded-xl text-left flex justify-between items-center bg-slate-50 hover:bg-blue-50 text-xs font-bold"
                        >
                          <span>{String(pl.plan_name || pl.plan_code || 'Plan')} ({pl.duration_days || 30}d)</span>
                          <span className="text-blue-700 font-black">₹{pl.price || 0}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="space-y-4">
            <div className="flex gap-1.5 overflow-x-auto bg-white p-1.5 rounded-2xl shadow-sm">
              <button onClick={() => setCatSubTab('manage')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${catSubTab === 'manage' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                Categories ({categories.length}) & Subs ({subcategories.length})
              </button>
              <button onClick={() => setCatSubTab('services')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${catSubTab === 'services' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                Services ({masterServices.length})
              </button>
              <button onClick={() => setCatSubTab('merge')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${catSubTab === 'merge' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                Duplicate & Merge
              </button>
              <button onClick={() => setCatSubTab('requests')} className={`px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${catSubTab === 'requests' ? 'bg-slate-900 text-white' : 'text-slate-600'}`}>
                Requests ({serviceRequests.filter((r) => r.status === 'pending').length})
              </button>
            </div>

            {catSubTab === 'manage' && (
              <div className="space-y-4">
                <form onSubmit={handleAddCategory} className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
                  <h2 className="text-sm font-black text-slate-900">Add Main Category & Photo</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input required value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="English Name (e.g. Repair & Maintenance)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                    <input value={newCatNameHi} onChange={(e) => setNewCatNameHi(e.target.value)} placeholder="हिन्दी नाम (जैसे: रिपेयर और मेंटेनेंस)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                  </div>
                  {newCatName.trim().length >= 3 && categories.some((c) => c.name.toLowerCase().includes(newCatName.trim().toLowerCase())) && (
                    <p className="text-[11px] font-bold text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                      ⚠️ Duplicate Alert: Milti-julti category pehle se list me hai!
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select value={newCatType} onChange={(e) => setNewCatType(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                      <option value="service">Type: On-Demand Service</option>
                      <option value="product">Type: Shopping & Products</option>
                      <option value="property">Type: Property & Real Estate</option>
                      <option value="transport">Type: Vehicles & Transport</option>
                      <option value="b2b">Type: Business & Wholesale</option>
                      <option value="agri">Type: Agriculture & Farming</option>
                      <option value="jobs">Type: Jobs & Labour</option>
                    </select>
                    <input value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} placeholder="Category Description (English / Hindi)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="px-3.5 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-extrabold cursor-pointer">
                      {uploadingId === 'new' ? 'Uploading...' : 'Choose Category Photo'}
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.[0], undefined, 'cat')} />
                    </label>
                    {newCatImage && <span className="text-xs font-bold text-emerald-600">Photo Ready ✓</span>}
                  </div>
                  <button type="submit" className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-xs font-extrabold">Save Main Category</button>
                </form>

                <form onSubmit={handleAddSubcategory} className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
                  <h2 className="text-sm font-black text-slate-900">Add Subcategory / Child Subcategory</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select required value={selectedParentCat} onChange={(e) => { setSelectedParentCat(e.target.value); setSelectedParentSub(''); }} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                      <option value="">-- 1. Select Main Category --</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name} {c.name_hi ? `(${c.name_hi})` : ''}</option>)}
                    </select>
                    <select value={selectedParentSub} onChange={(e) => setSelectedParentSub(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                      <option value="">-- 2. Parent Sub (Optional for Child Sub) --</option>
                      {subcategories.filter((s) => s.category_id === selectedParentCat && !s.parent_subcategory_id).map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input required value={newSubName} onChange={(e) => setNewSubName(e.target.value)} placeholder="Subcategory English Name" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                    <input value={newSubNameHi} onChange={(e) => setNewSubNameHi(e.target.value)} placeholder="सब-कैटेगरी हिन्दी नाम" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                  </div>
                  <input value={newSubDesc} onChange={(e) => setNewSubDesc(e.target.value)} placeholder="Subcategory Description" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                  <button type="submit" className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-extrabold">Save Subcategory</button>
                </form>
                <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <h2 className="text-sm font-black text-slate-900">All Categories & Hierarchy ({categories.length})</h2>
                    <input value={catSearch} onChange={(e) => setCatSearch(e.target.value)} placeholder="Search category/sub..." className="px-3 py-1.5 border rounded-xl text-xs" />
                  </div>

                  {categories
                    .filter((c) => !catSearch || c.name.toLowerCase().includes(catSearch.toLowerCase()) || (c.name_hi || '').includes(catSearch))
                    .map((c) => {
                      const subs = subcategories.filter((s) => s.category_id === c.id && !s.parent_subcategory_id);
                      return (
                        <div key={c.id} className="p-3 bg-slate-50 rounded-xl border space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {c.image_url ? (
                                <img src={c.image_url} alt={c.name} loading="lazy" className="w-10 h-10 rounded-xl object-cover border bg-white shrink-0" />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600 shrink-0">NoImg</div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-slate-900 truncate">
                                  {c.name} {c.name_hi && <span className="text-blue-700">({c.name_hi})</span>}
                                </p>
                                <p className="text-[10px] text-slate-500 truncate">{c.description || c.marketplace_type || 'service'}</p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <input type="number" defaultValue={c.display_order || 0} onBlur={(e) => handleReorder('service_categories', c.id, Number(e.target.value))} className="w-12 px-1.5 py-1 border rounded-lg text-[10px] font-bold bg-white" title="Order" />
                              <button onClick={() => handleToggleActive('service_categories', c.id, c.is_active)} className={`px-2 py-1 rounded-lg text-[10px] font-bold ${c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                {c.is_active ? 'Active' : 'Off'}
                              </button>
                              <button onClick={() => setEditingCat(c)} className="px-2 py-1 bg-white border rounded-lg text-[10px] font-bold">Edit</button>
                              <label className="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-[10px] font-bold cursor-pointer">
                                {uploadingId === c.id ? '...' : 'Photo'}
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.[0], c.id, 'cat')} />
                              </label>
                            </div>
                          </div>

                          {subs.length > 0 && (
                            <div className="pl-3 border-l-2 border-blue-200 space-y-1.5">
                              {subs.map((s) => {
                                const childSubs = subcategories.filter((cs) => cs.parent_subcategory_id === s.id);
                                return (
                                  <div key={s.id} className="bg-white p-2 rounded-lg border text-xs space-y-1">
                                    <div className="flex flex-wrap justify-between items-center gap-1">
                                      <span className="font-bold text-slate-800">↳ {s.name} {s.name_hi && <span className="text-slate-500">({s.name_hi})</span>}</span>
                                      <div className="flex items-center gap-1">
                                        <button onClick={() => handleToggleActive('service_subcategories', s.id, s.is_active !== false)} className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${s.is_active !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                          {s.is_active !== false ? 'On' : 'Off'}
                                        </button>
                                        <button onClick={() => setTransferModal({ type: 'sub', item: s })} className="px-1.5 py-0.5 bg-amber-50 text-amber-800 border rounded text-[10px]">Move</button>
                                        <button onClick={() => setEditingSub(s)} className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px]">Edit</button>
                                      </div>
                                    </div>
                                    {childSubs.map((cs) => (
                                      <div key={cs.id} className="ml-4 flex justify-between items-center text-[11px] bg-slate-50 px-2 py-1 rounded">
                                        <span>↳↳ {cs.name} {cs.name_hi && `(${cs.name_hi})`}</span>
                                        <div className="flex gap-1">
                                          <button onClick={() => setTransferModal({ type: 'sub', item: cs })} className="px-1.5 py-0.5 bg-white border rounded text-[10px]">Move</button>
                                          <button onClick={() => setEditingSub(cs)} className="px-1.5 py-0.5 bg-white border rounded text-[10px]">Edit</button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
            {catSubTab === 'services' && (
              <div className="space-y-4">
                <form onSubmit={handleAddMasterService} className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
                  <h2 className="text-sm font-black text-slate-900">Add New Service Under Category</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select required value={newSrvCatId} onChange={(e) => { setNewSrvCatId(e.target.value); setNewSrvSubId(''); }} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                      <option value="">-- Select Parent Category * --</option>
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select value={newSrvSubId} onChange={(e) => setNewSrvSubId(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                      <option value="">-- Select Subcategory (Optional) --</option>
                      {subcategories.filter((s) => s.category_id === newSrvCatId).map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input required value={newSrvName} onChange={(e) => setNewSrvName(e.target.value)} placeholder="Service Name (English)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                    <input value={newSrvNameHi} onChange={(e) => setNewSrvNameHi(e.target.value)} placeholder="सेवा का नाम (हिन्दी)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                    <input type="number" value={newSrvPrice} onChange={(e) => setNewSrvPrice(e.target.value)} placeholder="Base Price (₹)" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                  </div>
                  <input value={newSrvDesc} onChange={(e) => setNewSrvDesc(e.target.value)} placeholder="Service Description" className="w-full p-2.5 border rounded-xl text-xs font-semibold" />
                  <button type="submit" className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-extrabold">Add Service</button>
                </form>

                <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2">
                  <h2 className="text-sm font-black text-slate-900">All Master Services ({masterServices.length})</h2>
                  {masterServices.map((srv) => {
                    const pCat = categories.find((c) => c.id === srv.category_id);
                    const pSub = subcategories.find((s) => s.id === srv.subcategory_id);
                    return (
                      <div key={srv.id} className="p-2.5 bg-slate-50 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs">
                        <div>
                          <p className="font-extrabold text-slate-900">{srv.name} {srv.name_hi && `(${srv.name_hi})`} — ₹{srv.base_price || 0}</p>
                          <p className="text-[10px] text-slate-500">{pCat?.name || 'Category'} {pSub ? `→ ${pSub.name}` : ''}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button onClick={() => handleToggleActive('master_services', srv.id, srv.is_active)} className={`px-2 py-1 rounded text-[10px] font-bold ${srv.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                            {srv.is_active ? 'Active' : 'Off'}
                          </button>
                          <button onClick={() => setTransferModal({ type: 'srv', item: srv })} className="px-2 py-1 bg-amber-50 text-amber-800 border rounded text-[10px] font-bold">Move</button>
                          <button onClick={() => setEditingSrv(srv)} className="px-2 py-1 bg-white border rounded text-[10px] font-bold">Edit</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {catSubTab === 'merge' && (
              <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
                <h2 className="text-sm font-black text-slate-900">Merge Duplicate Services Safely</h2>
                <select value={mergeSourceSrv} onChange={(e) => setMergeSourceSrv(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                  <option value="">-- Select Duplicate Service (To Disable/Merge) --</option>
                  {masterServices.filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select value={mergeTargetSrv} onChange={(e) => setMergeTargetSrv(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs font-semibold bg-white">
                  <option value="">-- Select Target Primary Service (Keep) --</option>
                  {masterServices.filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <button onClick={handleMergeServices} className="w-full py-2.5 bg-rose-600 text-white rounded-xl text-xs font-extrabold">Merge Duplicate Safely</button>
              </div>
            )}

            {catSubTab === 'requests' && (
              <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
                <h2 className="text-sm font-black text-slate-900">Provider Service Requests</h2>
                {serviceRequests.length === 0 ? (
                  <p className="text-xs text-slate-500">Abhi koi pending request nahi hai.</p>
                ) : (
                  serviceRequests.map((req) => (
                    <div key={req.id} className="p-3 bg-slate-50 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs">
                      <div>
                        <p className="font-extrabold">{req.service_name || req.title || 'Requested Service'}</p>
                        <p className="text-[10px] text-slate-500">Status: {req.status}</p>
                      </div>
                      {req.status === 'pending' && (
                        <div className="flex gap-1.5">
                          <button onClick={() => handleServiceRequestAction(req, 'approved')} className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold">Approve</button>
                          <button onClick={() => handleServiceRequestAction(req, 'rejected')} className="px-2.5 py-1 bg-rose-100 text-rose-700 rounded-lg text-[10px] font-bold">Reject</button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
            {editingCat && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-2xl p-4 w-full max-w-md space-y-2.5">
                  <h3 className="text-sm font-black">Edit Main Category</h3>
                  <input value={editingCat.name} onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })} placeholder="English Name" className="w-full p-2 border rounded-xl text-xs" />
                  <input value={editingCat.name_hi || ""} onChange={(e) => setEditingCat({ ...editingCat, name_hi: e.target.value })} placeholder="हिन्दी नाम" className="w-full p-2 border rounded-xl text-xs" />
                  <input value={editingCat.description || ""} onChange={(e) => setEditingCat({ ...editingCat, description: e.target.value })} placeholder="Description" className="w-full p-2 border rounded-xl text-xs" />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditingCat(null)} className="px-3 py-1.5 border rounded-xl text-xs">Cancel</button>
                    <button onClick={handleUpdateCategory} className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-bold">Save</button>
                  </div>
                </div>
              </div>
            )}

            {editingSub && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-2xl p-4 w-full max-w-md space-y-2.5">
                  <h3 className="text-sm font-black">Edit Subcategory</h3>
                  <input value={editingSub.name} onChange={(e) => setEditingSub({ ...editingSub, name: e.target.value })} placeholder="English Name" className="w-full p-2 border rounded-xl text-xs" />
                  <input value={editingSub.name_hi || ''} onChange={(e) => setEditingSub({ ...editingSub, name_hi: e.target.value })} placeholder="हिन्दी नाम" className="w-full p-2 border rounded-xl text-xs" />
                  <input value={editingSub.description || ''} onChange={(e) => setEditingSub({ ...editingSub, description: e.target.value })} placeholder="Description" className="w-full p-2 border rounded-xl text-xs" />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditingSub(null)} className="px-3 py-1.5 border rounded-xl text-xs">Cancel</button>
                    <button onClick={handleUpdateSubcategory} className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-bold">Save</button>
                  </div>
                </div>
              </div>
            )}

            {editingSrv && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-2xl p-4 w-full max-w-md space-y-2.5">
                  <h3 className="text-sm font-black">Edit Service</h3>
                  <input value={editingSrv.name} onChange={(e) => setEditingSrv({ ...editingSrv, name: e.target.value })} placeholder="Service Name" className="w-full p-2 border rounded-xl text-xs" />
                  <input value={editingSrv.name_hi || ''} onChange={(e) => setEditingSrv({ ...editingSrv, name_hi: e.target.value })} placeholder="सेवा का नाम (हिन्दी)" className="w-full p-2 border rounded-xl text-xs" />
                  <input type="number" value={editingSrv.base_price || 0} onChange={(e) => setEditingSrv({ ...editingSrv, base_price: e.target.value })} placeholder="Price" className="w-full p-2 border rounded-xl text-xs" />
                  <input value={editingSrv.description || ''} onChange={(e) => setEditingSrv({ ...editingSrv, description: e.target.value })} placeholder="Description" className="w-full p-2 border rounded-xl text-xs" />
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditingSrv(null)} className="px-3 py-1.5 border rounded-xl text-xs">Cancel</button>
                    <button onClick={handleUpdateService} className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold">Save</button>
                  </div>
                </div>
              </div>
            )}

            {transferModal && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-2xl p-4 w-full max-w-md space-y-2.5">
                  <h3 className="text-sm font-black">Transfer "{transferModal.item.name}"</h3>
                  <select value={transferTargetCat} onChange={(e) => { setTransferTargetCat(e.target.value); setTransferTargetSub(''); }} className="w-full p-2 border rounded-xl text-xs bg-white">
                    <option value="">-- Select Target Main Category --</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select value={transferTargetSub} onChange={(e) => setTransferTargetSub(e.target.value)} className="w-full p-2 border rounded-xl text-xs bg-white">
                    <option value="">-- Select Target Subcategory (Optional) --</option>
                    {subcategories.filter((s) => s.category_id === transferTargetCat && s.id !== transferModal.item.id).map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setTransferModal(null)} className="px-3 py-1.5 border rounded-xl text-xs">Cancel</button>
                    <button onClick={handleExecuteTransfer} className="px-3 py-1.5 bg-amber-600 text-white rounded-xl text-xs font-bold">Confirm Transfer</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        
{activeTab === 'items' && (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2 className="text-sm font-black text-slate-900">Provider, Owner & Manufacturing Items Control</h2>
                <input value={itemSearch} onChange={(e) => setItemSearch(e.target.value)} placeholder="Search item ya business..." className="px-3 py-1.5 border rounded-xl text-xs" />
              </div>
              <div className="flex gap-1.5 overflow-x-auto">
                {[
                  { id: 'all', label: 'All (3 Roles)' },
                  { id: 'retail_provider', label: 'Service Provider' },
                  { id: 'owner', label: 'Business Owner' },
                  { id: 'manufacturer', label: 'Manufacturing Co.' },
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setItemRoleFilter(r.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 ${itemRoleFilter === r.id ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2">
              <h3 className="text-xs font-black text-slate-900">Products / Samaan ({allBizProducts.filter((p) => (itemRoleFilter === 'all' || (p.businesses?.business_type || 'owner') === itemRoleFilter) && (!itemSearch || (p.name || '').toLowerCase().includes(itemSearch.toLowerCase()) || (p.businesses?.name || '').toLowerCase().includes(itemSearch.toLowerCase()))).length})</h3>
              {allBizProducts
                .filter((p) => (itemRoleFilter === 'all' || (p.businesses?.business_type || 'owner') === itemRoleFilter))
                .filter((p) => !itemSearch || (p.name || '').toLowerCase().includes(itemSearch.toLowerCase()) || (p.businesses?.name || '').toLowerCase().includes(itemSearch.toLowerCase()))
                .map((p) => (
                  <div key={p.id} className="p-2.5 bg-slate-50 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div>
                      <p className="font-extrabold text-slate-900">{p.name} — ₹{p.selling_price || p.price || 0}</p>
                      <p className="text-[10px] text-slate-500">
                        {p.businesses?.name || 'Business'} • <span className="uppercase font-bold text-indigo-700">{p.businesses?.business_type || 'owner'}</span>
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleAdminToggleItem('products', p.id, p.is_active !== false)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${p.is_active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}
                      >
                        {p.is_active !== false ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        onClick={() => handleAdminDeleteItem('products', p.id, p.name)}
                        className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            <div className="bg-white p-4 rounded-2xl border shadow-sm space-y-2">
              <h3 className="text-xs font-black text-slate-900">Services ({allBizServices.filter((s) => (itemRoleFilter === 'all' || (s.businesses?.business_type || 'retail_provider') === itemRoleFilter) && (!itemSearch || (s.name || '').toLowerCase().includes(itemSearch.toLowerCase()) || (s.businesses?.name || '').toLowerCase().includes(itemSearch.toLowerCase()))).length})</h3>
              {allBizServices
                .filter((s) => (itemRoleFilter === 'all' || (s.businesses?.business_type || 'retail_provider') === itemRoleFilter))
                .filter((s) => !itemSearch || (s.name || '').toLowerCase().includes(itemSearch.toLowerCase()) || (s.businesses?.name || '').toLowerCase().includes(itemSearch.toLowerCase()))
                .map((s) => (
                  <div key={s.id} className="p-2.5 bg-slate-50 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div>
                      <p className="font-extrabold text-slate-900">{s.name} — ₹{s.price || 0}</p>
                      <p className="text-[10px] text-slate-500">
                        {s.businesses?.name || 'Provider'} • <span className="uppercase font-bold text-indigo-700">{s.businesses?.business_type || 'service_provider'}</span>
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => handleAdminToggleItem('services', s.id, s.is_active !== false)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${s.is_active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}
                      >
                        {s.is_active !== false ? 'Active' : 'Inactive'}
                      </button>
                      <button
                        onClick={() => handleAdminDeleteItem('services', s.id, s.name)}
                        className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {activeTab === 'marketplace' && (
          <div className="space-y-4">
            <form onSubmit={handleAddAffiliate} className="bg-white p-4 rounded-2xl border shadow-sm space-y-2.5">
              {pendingPosts.length > 0 && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
              <h3 className="text-xs font-black text-amber-900">⏳ Pending Customer Posts ({pendingPosts.length})</h3>
              {pendingPosts.map((item: any) => (
                <div key={item.id} className="bg-white p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-black text-slate-900 truncate">{item.title} — ₹{item.price}</p>
                    <p className="text-[10px] text-slate-500">{item.category_name} • {item.city || ""} • Ph: {item.contact_phone || ""}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button type="button" onClick={async () => {
                      const { error } = await supabase.from("marketplace_listings").update({ status: "active" }).eq("id", item.id);
                      if (error) return alert("Error: " + error.message);
                      setPendingPosts((prev) => prev.filter((x) => x.id !== item.id));
                      alert("✅ Post Approved & Now Public!");
                    }} className="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-black">Approve</button>
                    <button type="button" onClick={async () => {
                      const { error } = await supabase.from("marketplace_listings").update({ status: "rejected" }).eq("id", item.id);
                      if (error) return alert("Error: " + error.message);
                      setPendingPosts((prev) => prev.filter((x) => x.id !== item.id));
                      alert("❌ Post Rejected");
                    }} className="bg-red-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-black">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          {allMpPosts.length > 0 && (
            <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="text-xs font-black text-slate-900">🛍️ All Customer Marketplace Posts ({allMpPosts.length})</h3>
              {allMpPosts.map((item: any) => (
                <div key={item.id} className="bg-white p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-black text-slate-900 truncate">{item.title} — ₹{item.price}</p>
                    <p className="text-[10px] text-slate-500">{item.category_name} • Status: <span className="font-bold">{item.status}</span></p>
                  </div>
                  <button type="button" onClick={async () => {
                    if (!confirm("Kya aap is marketplace post ko PERMANENTLY delete karna chahte hain?")) return;
                    const { error } = await supabase.from("marketplace_listings").delete().eq("id", item.id);
                    if (error) return alert("Delete error: " + error.message);
                    setAllMpPosts((prev) => prev.filter((x) => x.id !== item.id));
                    setPendingPosts((prev) => prev.filter((x) => x.id !== item.id));
                    alert("🗑️ Post permanently delete ho gayi!");
                  }} className="bg-red-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-black shrink-0">🗑️ Delete</button>
                </div>
              ))}
            </div>
          )}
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

        {activeTab === 'plans' && (
        <div className="bg-white p-4 rounded-2xl shadow-sm space-y-3">
          {pendingPosts.length > 0 && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
              <h3 className="text-xs font-black text-amber-900">⏳ Pending Customer Posts ({pendingPosts.length})</h3>
              {pendingPosts.map((item: any) => (
                <div key={item.id} className="bg-white p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-black text-slate-900 truncate">{item.title} — ₹{item.price}</p>
                    <p className="text-[10px] text-slate-500">{item.category_name} • {item.city || ""} • Ph: {item.contact_phone || ""}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button type="button" onClick={async () => {
                      const { error } = await supabase.from("marketplace_listings").update({ status: "active" }).eq("id", item.id);
                      if (error) return alert("Error: " + error.message);
                      setPendingPosts((prev) => prev.filter((x) => x.id !== item.id));
                      alert("✅ Post Approved & Now Public!");
                    }} className="bg-emerald-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-black">Approve</button>
                    <button type="button" onClick={async () => {
                      const { error } = await supabase.from("marketplace_listings").update({ status: "rejected" }).eq("id", item.id);
                      if (error) return alert("Error: " + error.message);
                      setPendingPosts((prev) => prev.filter((x) => x.id !== item.id));
                      alert("❌ Post Rejected");
                    }} className="bg-red-600 text-white px-2.5 py-1 rounded-lg text-[10px] font-black">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <h2 className="text-sm font-black text-slate-900">👑 Manage Subscription Plans (Customer & Business)</h2>
          <p className="text-[11px] text-slate-500">Kisi bhi plan ki keemat (Price), avadhi (Days) aur suvidhayein (Features) badalkar Save dabayein.</p>
          <div className="space-y-3">
            {(Array.isArray(allPlans) ? allPlans : []).filter((pl: any) => pl.is_active !== false).map((pl: any) => (
              <div key={pl.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-blue-700">{pl.plan_code} ({pl.plan_tier})</span>
                  <button type="button" onClick={async () => {
                    const { error } = await supabase.from("subscription_plans").update({
                      plan_name: pl.plan_name,
                      price: Number(pl.price),
                      duration_days: Number(pl.duration_days),
                      description: pl.description || ""
                    }).eq("id", pl.id);
                    if (!error) alert("✅ Plan Updated Successfully!");
                    else alert("Error: " + error.message);
                  }} className="bg-emerald-600 text-white px-3 py-1 rounded-lg text-[11px] font-black">Save</button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input value={pl.plan_name || ""} onChange={(e) => setAllPlans((prev: any[]) => prev.map((x) => x.id === pl.id ? { ...x, plan_name: e.target.value } : x))} placeholder="Plan Name" className="border bg-white p-2 rounded-lg text-xs font-bold" />
                  <input type="number" value={pl.price || 0} onChange={(e) => setAllPlans((prev: any[]) => prev.map((x) => x.id === pl.id ? { ...x, price: e.target.value } : x))} placeholder="Price ₹" className="border bg-white p-2 rounded-lg text-xs font-bold" />
                  <input type="number" value={pl.duration_days || 30} onChange={(e) => setAllPlans((prev: any[]) => prev.map((x) => x.id === pl.id ? { ...x, duration_days: e.target.value } : x))} placeholder="Days" className="border bg-white p-2 rounded-lg text-xs font-bold" />
                </div>
                <input value={pl.description || ""} onChange={(e) => setAllPlans((prev: any[]) => prev.map((x) => x.id === pl.id ? { ...x, description: e.target.value } : x))} placeholder="Features (e.g. Priority Service • Zero Fee)" className="w-full border bg-white p-2 rounded-lg text-xs" />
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
                  {d.reason && d.reason.startsWith('PENDING APPROVAL:') && (
                    <button
                      onClick={async () => {
                        await handleDeleteUserSafe(d, d.reason.replace('PENDING APPROVAL:', 'Approved:'));
                        await supabase.from('deleted_accounts').delete().eq('id', d.id);
                        loadSecondaryData();
                      }}
                      className="mt-2 px-3 py-1.5 bg-rose-600 text-white font-bold rounded-lg text-[11px]"
                    >
                      Approve & Delete Permanently
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
          <AdminSupportSection />
    </div>
  );
}
