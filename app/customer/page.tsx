'use client'
import { getSmartCategoryVisual } from '@/lib/autoCategoryVisual';
import PlanStatusBanner from '@/components/PlanStatusBanner';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function CustomerSuperAppHome() {
  const router = useRouter();
  const supabase = createClient();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [serviceCats, setServiceCats] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [showLocModal, setShowLocModal] = useState(false);
  const [custColony, setCustColony] = useState('');
  const [custArea, setCustArea] = useState('');
  const [custCity, setCustCity] = useState('');
  const [custPincode, setCustPincode] = useState('');
  const [savingLoc, setSavingLoc] = useState(false);
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomData, setZoomData] = useState<any>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [activeCat, setActiveCat] = useState('For You');
  const [activeTab, setActiveTab] = useState<'supermart' | 'services' | 'rides' | 'loans'>('supermart');
  const [bannerIdx, setBannerIdx] = useState(0);
  const [slides, setSlides] = useState<Record<string, number>>({});
  const playNotificationSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {}
  };

  const triggerDeviceAlert = (title: string, body: string) => {
    playNotificationSound();
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body }); } catch {}
    }
  };

  const promoBanners = [
    { title: "Mega Super Sale", sub: "Up to 50% OFF on Electronics, Fashion & Daily Essentials", tag: "SUPER DEAL", bg: "from-indigo-600 via-blue-600 to-cyan-500", emoji: "🛍️", href: "/customer/shop" },
    { title: "Expert Home Services", sub: "Electrician, Plumber, AC Repair & Cleaning at Doorstep", tag: "INSTANT BOOKING", bg: "from-emerald-600 via-teal-600 to-green-500", emoji: "🛠️", href: "/customer/explore" },
    { title: "Quick Business & Personal Loan", sub: "Easy Paperless Approval • Low Interest • Fast Disbursal", tag: "FINANCE", bg: "from-amber-500 via-orange-600 to-red-500", emoji: "💰", href: "/customer/request-quote" },
    { title: "Fast City Rides & Delivery", sub: "Book Bike, Auto or Cab in Seconds Near You", tag: "24x7 RIDES", bg: "from-purple-600 via-violet-600 to-fuchsia-600", emoji: "🚖", href: "/customer/rides" }
  ];

  const getPhotos = (p: any): string[] => {
    const a = Array.isArray(p?.images) ? p.images.filter((x: any) => typeof x === "string" && x) : [];
    if (p?.image_url && !a.includes(p.image_url)) a.unshift(p.image_url);
    return a;
  };
  const openZoom = (images: string[], index: number, title: string) => { setZoomScale(1); setZoomData({ images, index, title }); };
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    supabase.from("service_categories").select("*").eq("is_active", true).order("name").then(({ data }) => {
      if (data) setServiceCats(data);
    });
    let channel: any;
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
        if (profile) {
          setUserProfile(profile);
          setCustColony(profile?.colony || '');
          setCustArea(profile?.area_locality || '');
          setCustCity(profile?.city || '');
          setCustPincode(profile?.pincode || '');
        }
        const { data: ordData } = await supabase.from('orders').select('*').eq('customer_id', user.id).order('created_at', { ascending: false }).limit(20);
        if (ordData) setMyOrders(ordData);
        const { data: bkgData } = await supabase.from('service_bookings').select('*').eq('customer_id', user.id).order('created_at', { ascending: false }).limit(5);
        if (bkgData) setMyBookings(bkgData);
        const { data: notifs } = await supabase.from('notifications').select('*').eq('customer_id', user.id).order('created_at', { ascending: false }).limit(15);
        if (notifs) setNotifications(notifs);
        channel = supabase.channel(`customer-notifs-${user.id}`)
          .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `customer_id=eq.${user.id}` }, (payload) => {
            const n = payload.new as any;
            setNotifications((prev) => [n, ...prev]);
            triggerDeviceAlert(n.title || 'VyapaarSetu Update', n.message || n.body || 'नया अपडेट आया है');
          }).subscribe();
      }
      const { data: catData } = await supabase.from('shop_categories').select('*').eq('is_active', true).limit(10);
      if (catData) setCategories(catData);
      const { data: prodData } = await supabase.from('products').select('*, businesses!inner(name, pincode, colony, area_locality, city)').gt('stock', 0).order('created_at', { ascending: false }).limit(8);
      if (prodData) setTopProducts(prodData);
    };
    fetchData();
    return () => { if (channel) supabase.removeChannel(channel); };
  }, [supabase]);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const markAsRead = async () => {
    if (unreadCount === 0) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('customer_id', user.id).eq('is_read', false);
    setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
  };
  const handleSaveCustomerLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLoc(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const updates = { colony: custColony.trim(), area_locality: custArea.trim(), city: custCity.trim(), pincode: custPincode.trim() };
      await supabase.from('profiles').update(updates).eq('id', user.id);
      setUserProfile({ ...userProfile, ...updates });
    }
    setSavingLoc(false);
    setShowLocModal(false);
  };
  const handleCameraSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    router.push('/customer/shop?camera=1');
  };
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) router.push(`/customer/explore?search=${encodeURIComponent(searchQuery.trim())}`);
  };
  return (
    <main className="min-h-screen bg-[#F1F3F6] pb-24 font-sans">
      <header className="bg-gradient-to-b from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] text-white pt-3 pb-3 rounded-b-3xl shadow-md sticky top-0 z-30">
        <div className="flex items-center justify-between px-3.5 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-[#172554] rounded-xl flex items-center justify-center overflow-hidden shadow-md border border-white/25 shrink-0"><img src="/icon-512.png" alt="VyapaarSetu" className="w-full h-full object-cover" /></div>
            <div>
              <h1 className="text-sm font-black leading-none tracking-wide">VyapaarSetu</h1>
              <p className="text-[9px] text-blue-200 mt-0.5">All-in-One Super App</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/pricing" className="bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-[10px] font-black px-2.5 py-1.5 rounded-full shadow flex items-center gap-1">
              <span>👑</span><span>Upgrade</span>
            </Link>
            <button type="button" onClick={() => { setShowNotifications(!showNotifications); if (!showNotifications) markAsRead(); playNotificationSound(); }} className="relative bg-white/15 p-1.5 rounded-full">
              <span className="text-sm">🔔</span>
              {unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full" />}
            </button>
            <Link href="/customer/profile" className="w-8 h-8 bg-amber-400 text-slate-950 rounded-full flex items-center justify-center font-black text-xs overflow-hidden">
              {userProfile?.avatar_url ? <img src={userProfile.avatar_url} alt="Profile" className="w-full h-full object-cover" /> : (userProfile?.full_name ? userProfile.full_name.charAt(0).toUpperCase() : 'U')}
            </Link>
          </div>
        </div>
        <div onClick={() => setShowLocModal(true)} className="mx-3 mb-2 bg-white/15 px-3 py-1.5 rounded-xl flex items-center justify-between cursor-pointer text-[11px]">
          <span className="truncate font-semibold">📍 {[custColony || userProfile?.colony, custArea || userProfile?.area_locality, custCity || userProfile?.city, custPincode || userProfile?.pincode].filter(Boolean).join(', ') || 'अपना घर / कॉलोनी / पिनकोड सेट करें'}</span>
          <span className="font-extrabold text-amber-300 shrink-0 ml-2">बदलें ›</span>
        </div>
        <form onSubmit={handleSearch} className="mx-3 bg-white rounded-xl flex items-center px-3 py-1.5 shadow-inner">
          <span className="text-gray-400 text-sm">🔍</span>
          <input type="text" placeholder="Search mobiles, fashion, services, loans..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-transparent outline-none text-xs px-2 py-1 text-gray-800 font-medium" />
          <button type="button" onClick={() => cameraInputRef.current?.click()} className="text-blue-600 text-base pl-2 pr-1 cursor-pointer">📷</button>
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleCameraSearch} className="hidden" />
        </form>
        <div className="grid grid-cols-4 gap-1.5 px-3 mt-2.5">
          {[
            { id: 'supermart', label: 'SuperMart', icon: '🛒' },
            { id: 'services', label: 'Services', icon: '🛠️' },
            { id: 'rides', label: 'Rides', icon: '🚖' },
            { id: 'loans', label: 'Loans', icon: '💰' }
          ].map((tab) => (
            <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id as any)} className={`rounded-xl py-1.5 px-1 flex flex-col items-center justify-center shadow-sm transition ${activeTab === tab.id ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200' : 'bg-white text-slate-900'}`}>
              <span className="text-base leading-none">{tab.icon}</span>
              <span className="text-[10px] font-black mt-0.5">{tab.label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 overflow-x-auto px-3.5 pt-2.5 pb-0.5 no-scrollbar">
          <button type="button" onClick={() => setActiveCat('For You')} className={`flex flex-col items-center shrink-0 pb-1 border-b-2 ${activeCat === 'For You' ? 'border-amber-400 text-amber-300' : 'border-transparent text-blue-100'}`}>
            <span className="text-base">✨</span>
            <span className="text-[10px] font-bold mt-0.5">For You</span>
          </button>
          {categories.map((cat) => (
            <Link key={cat.id} href={`/customer/shop?cat=${encodeURIComponent(cat.name)}`} className="flex flex-col items-center shrink-0 pb-1 border-b-2 border-transparent text-blue-100">
              {cat.image_url ? <img src={cat.image_url} alt={cat.name} className="w-6 h-6 rounded-md object-cover" /> : <span className="text-base">{cat.icon || '📦'}</span>}
              <span className="text-[10px] font-semibold mt-0.5 max-w-[64px] truncate">{cat.name}</span>
            </Link>
          ))}
        </div>
      </header>
      {showLocModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCustomerLocation} className="bg-white rounded-2xl p-4 w-full max-w-sm space-y-3 shadow-xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-extrabold text-sm text-slate-800">📍 अपना पता सेट करें</h3>
              <button type="button" onClick={() => setShowLocModal(false)} className="text-slate-400 font-bold">✕</button>
            </div>
            <input placeholder="Colony / Mohalla" value={custColony} onChange={(e) => setCustColony(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" required />
            <input placeholder="Area / Locality" value={custArea} onChange={(e) => setCustArea(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" required />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="City" value={custCity} onChange={(e) => setCustCity(e.target.value)} className="p-2.5 border rounded-xl text-xs" required />
              <input placeholder="Pincode" value={custPincode} onChange={(e) => setCustPincode(e.target.value)} className="p-2.5 border rounded-xl text-xs" required />
            </div>
            <button disabled={savingLoc} className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-xs font-extrabold">{savingLoc ? 'Saving...' : '✅ पता सेव करें'}</button>
          </form>
        </div>
      )}
      {showNotifications && (
        <div className="fixed top-16 right-3 z-50 w-72 bg-white rounded-2xl shadow-2xl border p-3 text-slate-800">
          <div className="flex justify-between items-center border-b pb-2 mb-2">
            <span className="text-xs font-black">Notifications ({notifications.length})</span>
            <button type="button" onClick={() => setShowNotifications(false)} className="text-xs font-bold text-red-500">✕</button>
          </div>
          <div className="max-h-56 overflow-y-auto space-y-2">
            {notifications.length === 0 ? <p className="text-xs text-slate-400 text-center py-4">No notifications yet</p> : notifications.map((n: any, idx: number) => (
              <div key={n.id || idx} className="p-2 rounded-xl bg-slate-50 border text-xs">
                <p className="font-bold">{n.title || 'Update'}</p>
                <p className="text-[11px] text-slate-600 mt-0.5">{n.message || n.body || ''}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="px-3 space-y-4 mt-3 max-w-2xl mx-auto">
        <Link href="/khata" className="block bg-gradient-to-r from-indigo-600 to-blue-700 text-white p-3 rounded-2xl shadow-sm flex items-center justify-between">
          <span className="text-xs font-extrabold">📒 अपना उधार व हिसाब खाता (Live Khata Sync)</span>
          <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-xl">खोलें ›</span>
        </Link>
        <PlanStatusBanner roleType="customer" upgradeHref="/pricing" />
        <Link href="/customer/marketplace" className="block bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-3 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-black">🤝 Apna Purana Saman / Room / Coaching / Hath ka Kaam</p>
            <p className="text-[10px] text-emerald-100 mt-0.5">Chhoti personal post dalein (Bade business ke liye Provider Dashboard)</p>
          </div>
          <span className="text-xs font-black bg-white text-emerald-800 px-2.5 py-1 rounded-xl shrink-0 ml-2">+ Post ›</span>
        </Link>
        {activeTab === 'services' && (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-900 p-4 text-white shadow-xl border border-indigo-500/30">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/30 text-amber-300 text-[10px] font-extrabold tracking-wide uppercase">
                    ⚡ Instant Home Experts
                  </span>
                  <h2 className="text-base font-black tracking-tight mt-1.5">Home & Professional Services</h2>
                  <p className="text-[11px] text-indigo-200 mt-0.5">Verified technicians • Transparent rates • Doorstep service</p>
                </div>
                <Link href="/customer/explore" className="shrink-0 bg-white text-slate-900 px-3.5 py-2 rounded-2xl text-xs font-black shadow-md hover:scale-105 transition">
                  Explore All →
                </Link>
              </div>
            </div>

            <div className="bg-white/95 backdrop-blur rounded-3xl p-3.5 border border-slate-100 shadow-lg">
              <div className="grid grid-cols-3 gap-3">
                {serviceCats.map((cat) => {
                  const vis = getSmartCategoryVisual(cat.name, cat.image_url);
                  return (
                    <Link
                      key={cat.id}
                      href={`/customer/explore?category=${cat.id}`}
                      className="group flex flex-col items-center rounded-2xl p-2 bg-gradient-to-b from-slate-50 to-white border border-slate-100 hover:border-indigo-300 hover:shadow-md active:scale-95 transition-all"
                    >
                      <div className={`relative w-full aspect-square rounded-2xl bg-gradient-to-br ${vis.gradient} p-0.5 shadow-sm overflow-hidden`}>
                        <div className="w-full h-full rounded-[14px] overflow-hidden bg-white">
                          <img
                            src={vis.imageUrl}
                            alt={cat.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                          />
                        </div>
                      </div>
                      <span className="text-[11px] font-extrabold text-slate-800 text-center line-clamp-2 mt-2 leading-tight">
                        {cat.name}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {activeTab === 'rides' && (
          <div className="bg-white rounded-2xl p-4 border shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-black text-slate-800">Transport & Instant Rides</h2>
              <Link href="/customer/rides" className="text-xs font-bold text-blue-600">My Rides ›</Link>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[{ n: 'Bike Taxi', sub: 'Fast & Cheap', i: '🏍️' }, { n: 'Car Rental', sub: 'City & Outstation', i: '🚗' }, { n: 'Parcel Delivery', sub: 'Same Day Drop', i: '📦' }].map((r) => (
                <Link key={r.n} href="/customer/rides" className="bg-purple-50 border border-purple-100 rounded-2xl p-3 flex flex-col items-center text-center">
                  <span className="text-3xl mb-1">{r.i}</span>
                  <span className="text-xs font-black text-slate-800">{r.n}</span>
                  <span className="text-[9px] text-slate-500 mt-0.5">{r.sub}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
        {activeTab === 'loans' && (
          <div className="bg-white rounded-2xl p-4 border shadow-sm space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-black text-slate-800">Instant Loans & Finance</h2>
              <Link href="/customer/request-quote" className="text-xs font-bold text-blue-600">Apply Now ›</Link>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { n: 'Personal Loan', sub: 'Zero Paperwork • Quick Disbursal', i: '🤝' },
                { n: 'Phone Finance', sub: 'Easy 0% EMI on Smartphones', i: '📱' },
                { n: 'Gold Loan', sub: 'Highest Per Gram Rate • Instant Cash', i: '🪙' },
                { n: 'Vehicle Finance', sub: 'Bike, Car & Commercial Loans', i: '🚘' }
              ].map((l) => (
                <Link key={l.n} href={`/customer/request-quote?service=${encodeURIComponent(l.n)}`} className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-1"><span className="text-2xl">{l.i}</span><span className="bg-amber-200 text-amber-900 text-[8px] font-black px-1.5 py-0.5 rounded-full">APPLY</span></div>
                  <p className="text-xs font-black text-slate-900">{l.n}</p>
                  <p className="text-[10px] text-slate-600 mt-0.5">{l.sub}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
        <div onScroll={(e) => { const idx = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); if (idx !== bannerIdx && idx >= 0 && idx < promoBanners.length) setBannerIdx(idx); }} className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 no-scrollbar rounded-2xl">
          {promoBanners.map((b, i) => (
            <Link key={i} href={b.href} className={`min-w-full snap-center bg-gradient-to-r ${b.bg} rounded-2xl p-4 text-white flex items-center justify-between shadow-sm`}>
              <div className="max-w-[72%]">
                <span className="inline-block bg-black/25 text-[9px] font-black px-2 py-0.5 rounded-full mb-1">{b.tag}</span>
                <h2 className="text-lg font-black leading-tight">{b.title}</h2>
                <p className="text-[11px] text-white/90 mt-1">{b.sub}</p>
                <span className="inline-block mt-2.5 bg-white text-slate-900 text-[10px] font-black px-3 py-1 rounded-lg">Explore Now ›</span>
              </div>
              <div className="text-5xl">{b.emoji}</div>
            </Link>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'Digital Khata', icon: '📒', bg: 'bg-indigo-50 border-indigo-100', href: '/khata' },
            { label: 'Tax Invoices', icon: '🧾', bg: 'bg-emerald-50 border-emerald-100', href: '/customer/orders' },
            { label: 'All Services', icon: '🧰', bg: 'bg-amber-50 border-amber-100', href: '/customer/explore' },
            { label: 'My Rides', icon: '🚖', bg: 'bg-purple-50 border-purple-100', href: '/customer/my-rides' }
          ].map((q) => (
            <Link key={q.label} href={q.href} className={`${q.bg} border rounded-2xl py-2.5 px-1 flex flex-col items-center justify-center shadow-sm`}>
              <span className="text-xl mb-1">{q.icon}</span>
              <span className="text-[10px] font-extrabold text-slate-800 text-center">{q.label}</span>
            </Link>
          ))}
        </div>
        <section className="bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E3A8A] rounded-2xl p-3.5 text-white shadow-md">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm font-black">📦 My Orders</h2>
            <Link href="/customer/orders" className="text-xs font-bold text-blue-200">View All ›</Link>
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-slate-900">
            {[
              { label: 'Total Orders', count: myOrders.length, icon: '🛍️', bg: 'bg-blue-50' },
              { label: 'Processing', count: myOrders.filter((o) => ['confirmed', 'accepted', 'processing', 'packed'].includes((o.status || '').toLowerCase())).length, icon: '⏳', bg: 'bg-amber-50' },
              { label: 'Shipped', count: myOrders.filter((o) => ['shipped', 'out_for_delivery', 'in_transit'].includes((o.status || '').toLowerCase())).length, icon: '🚚', bg: 'bg-sky-50' },
              { label: 'Delivered', count: myOrders.filter((o) => (o.status || '').toLowerCase() === 'delivered').length, icon: '✅', bg: 'bg-emerald-50' }
            ].map((st) => (
              <Link key={st.label} href="/customer/orders" className={`${st.bg} rounded-xl p-2 flex flex-col items-center text-center`}>
                <span className="text-base mb-0.5">{st.icon}</span>
                <span className="text-[9px] font-bold text-slate-600">{st.label}</span>
                <span className="text-sm font-black text-slate-900 mt-0.5">{st.count}</span>
              </Link>
            ))}
          </div>
        </section>
        <section>
          <div className="flex justify-between items-center mb-2 px-1">
            <h2 className="text-sm font-black text-slate-800">My Services & Bookings</h2>
            <Link href="/customer/bookings" className="text-xs font-bold text-blue-600">View All ›</Link>
          </div>
          {myBookings.length > 0 ? (
            <div className="bg-white rounded-2xl p-3 border shadow-sm flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 truncate">{myBookings[0]?.service_name || myBookings[0]?.title || 'Service Booking'}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">ID: #{String(myBookings[0]?.id || '').slice(0, 8).toUpperCase()}</p>
              </div>
              <Link href="/customer/bookings" className="bg-indigo-600 text-white text-[11px] font-bold px-3 py-1 rounded-lg">Track</Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-3 border flex items-center justify-between">
              <span className="text-xs text-slate-500">No active service bookings</span>
              <Link href="/customer/explore" className="text-xs font-bold text-blue-600">Book Service ›</Link>
            </div>
          )}
        </section>
        <section>
          <div className="flex justify-between items-center mb-2 px-1">
            <h2 className="text-base font-black text-gray-800">Recommended for You</h2>
            <Link href="/customer/shop" className="text-xs font-bold text-blue-600">View All ›</Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 pb-3">
            {topProducts.map((prod) => {
              const ph = getPhotos(prod);
              return (
                <div key={prod.id} className="w-full bg-white rounded-2xl border p-2.5 flex flex-col justify-between shadow-sm">
                  <div className="h-28 bg-gray-50 rounded-xl mb-2 overflow-hidden flex items-center justify-center">
                    {ph.length > 0 ? <img src={ph[0]} alt={prod.name} className="w-full h-full object-cover" /> : <span className="text-2xl font-black text-gray-300">{prod.name?.charAt(0)}</span>}
                  </div>
                  <h4 className="font-bold text-gray-800 text-xs line-clamp-1">{prod.name}</h4>
                  <div className="mt-2 flex items-center justify-between">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-sm font-black text-gray-900">₹{prod.selling_price}</span>
                      {Number(prod.mrp) > Number(prod.selling_price) && (
                        <span className="text-[11px] text-gray-400 line-through">₹{prod.mrp}</span>
                      )}
                    </div>
                    {Number(prod.mrp) > Number(prod.selling_price) && (
                      <span className="text-[10px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded w-fit mt-0.5">
                        {Math.round(((Number(prod.mrp) - Number(prod.selling_price)) / Number(prod.mrp)) * 100)}% OFF
                      </span>
                    )}
                  </div>
                    <Link href="/customer/shop" className="bg-blue-50 text-blue-600 text-[11px] font-bold px-2.5 py-1 rounded-lg">Add</Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
