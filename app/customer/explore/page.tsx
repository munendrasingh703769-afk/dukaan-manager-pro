"use client";
import { getSmartCategoryVisual } from '@/lib/autoCategoryVisual';
import { useState, useEffect, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function ServicesHubContent() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "";
  const initialQ = searchParams.get("q") || "";

  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>(initialCat);
  const [search, setSearch] = useState<string>(initialQ);
  const [loading, setLoading] = useState(true);

  const [detailItem, setDetailItem] = useState<any>(null);
  const [bookingItem, setBookingItem] = useState<any>(null);
  const [bookingMode, setBookingMode] = useState<"book" | "quote">("book");

  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custAddress, setCustAddress] = useState("");
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [bookTime, setBookTime] = useState("09:00 AM");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [bookingSaving, setBookingSaving] = useState(false);

  const [rateBiz, setRateBiz] = useState<any>(null);
  const [rateStars, setRateStars] = useState(5);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [custPlans, setCustPlans] = useState<any[]>([]);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [buyingPlanId, setBuyingPlanId] = useState<string | null>(null);
  const [rateComment, setRateComment] = useState("");
  const [reviewsList, setReviewsList] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      let prof: any = null;
      if (user) {
        const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
        prof = p;
        setUserProfile(p);
      const { data: cPlans } = await supabase
        .from("subscription_plans")
        .select("*")
        .eq("role_type", "customer")
        .eq("is_active", true)
        .order("display_order", { ascending: true });
      if (cPlans) setCustPlans(cPlans);
        if (p) {
          setCustName(p.full_name || "");
          setCustPhone(p.phone || "");
          setCustAddress([p.colony, p.area_locality, p.city, p.pincode].filter(Boolean).join(", "));
        }
      }

      const [catsRes, subsRes, bizRes, profRes, revRes, servRes] = await Promise.all([
        supabase.from("service_categories").select("*").eq("is_active", true).not("name", "ilike", "%loan%").not("name", "ilike", "%taxi%").not("name", "ilike", "%ride%").not("name", "ilike", "%rental%").order("name"),
        supabase.from("service_subcategories").select("*").eq("is_active", true),
        supabase.from("businesses").select("*"),
        supabase.from("profiles").select("id, full_name, phone, colony, area_locality, city, pincode"),
        supabase.from("provider_reviews").select("*"),
        supabase.from("services").select("*").eq("is_active", true).order("created_at", { ascending: false }),
      ]);

      const cats = catsRes.data || [];
      const subs = subsRes.data || [];
      const bizList = bizRes.data || [];
      const allProfiles = profRes.data || [];
      const allReviews = revRes.data || [];
      const rawServs = servRes.data || [];

      setCategories(uniqueCatsByName(cats));
      setReviewsList(allReviews);

      const servs = rawServs.map((sv: any) => {
        const b = bizList.find((x: any) => x.id === sv.business_id) || null;
        const ownerProf = b ? allProfiles.find((pr: any) => pr.id === b.owner_id) || null : null;
        const bizRevs = allReviews.filter((r: any) => r.business_id === sv.business_id);
        const avgRating = bizRevs.length > 0
          ? (bizRevs.reduce((sum: number, r: any) => sum + Number(r.rating || 5), 0) / bizRevs.length).toFixed(1)
          : null;
        return {
          ...sv,
          service_categories: cats.find((c: any) => c.id === sv.category_id) || null,
          service_subcategories: subs.find((sb: any) => sb.id === sv.subcategory_id) || null,
          businesses: b ? { ...b, owner_profile: ownerProf, avgRating, reviewCount: bizRevs.length } : null,
        };
      });

      const getTier = (b: any) => {
        if (!b || !prof) return 4;
        if (prof.pincode && b.pincode === prof.pincode) return 1;
        if ((prof.colony && b.colony === prof.colony) || (prof.area_locality && b.area_locality === prof.area_locality)) return 2;
        if (prof.city && b.city === prof.city) return 3;
        return 4;
      };
      setServices([...servs].sort((a, b) => getTier(a.businesses) - getTier(b.businesses)));
      setLoading(false);
    })();
  }, []);

  const hasActiveCustomerAccess = () => {
    if (!userProfile) return false;
    if (userProfile.subscription_status === "active") return true;
    if (userProfile.trial_ends_at && new Date(userProfile.trial_ends_at).getTime() > Date.now()) return true;
    return false;
  };

  const handleBuyCustomerPlan = async (plan: any) => {
    if (!userProfile?.id) return alert("Kripya pehle login karein.");
    setBuyingPlanId(plan.id);
    try {
      const endDate = new Date(Date.now() + (plan.duration_days || 30) * 86400000).toISOString();
      await supabase.from("subscriptions").insert([{
        owner_id: userProfile.id,
        plan_code: plan.plan_code,
        plan_name: plan.plan_name,
        amount: plan.price,
        status: "pending",
        current_period_end: endDate
      }]);
      alert("Plan request bhej di gayi hai! Admin approval ke baad booking aur contact unlock ho jayega.");
      setShowUpgradeModal(false);
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setBuyingPlanId(null);
    }
  };

  
  const formatMinutesToTime = (mins: number) => {
    const h24 = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    const ampm = h24 >= 12 ? "PM" : "AM";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ampm}`;
  };

  const getAvailableSlots = (srv: any, dateStr: string, booked: string[]) => {
    if (!srv) return [];
    const dur = Number(srv.duration_minutes) || 60;
    const is24 = Boolean(srv.is_24x7);
    const startMin = is24 ? 0 : 9 * 60;
    const endMin = is24 ? 24 * 60 : 20 * 60;
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const nowMins = now.getHours() * 60 + now.getMinutes();

    const slots: string[] = [];
    for (let t = startMin; t + dur <= endMin; t += dur) {
      if (dateStr === todayStr && t <= nowMins + 15) continue;
      const label = formatMinutesToTime(t);
      if (!booked.includes(label)) slots.push(label);
    }
    return slots;
  };

  const loadBookedSlots = async (bizId: string, dateStr: string) => {
    if (!bizId || !dateStr) return [];
    const { data } = await supabase
      .from("service_bookings")
      .select("booking_time, status")
      .eq("business_id", bizId)
      .gte("booking_date", `${dateStr}T00:00:00`)
      .lte("booking_date", `${dateStr}T23:59:59`)
      .neq("status", "cancelled")
      .neq("status", "rejected");
    const list = (data || []).map((b: any) => b.booking_time).filter(Boolean);
    setBookedSlots(list);
    return list;
  };

  const openActionModal = async (srv: any, mode: "book" | "quote") => {
    if (!hasActiveCustomerAccess()) {
      setDetailItem(null);
      setShowUpgradeModal(true);
      return;
    }
    setDetailItem(null);
    setBookingMode(mode);
    setBookingItem(srv);
    const now = new Date();
    const isAfter7PM = now.getHours() >= 19 && !srv.is_24x7;
    const targetDateObj = isAfter7PM ? new Date(now.getTime() + 86400000) : now;
    let targetDate = targetDateObj.toISOString().split("T")[0];
    let booked = await loadBookedSlots(srv.business_id, targetDate);
    let free = getAvailableSlots(srv, targetDate, booked);
    if (free.length === 0) {
      targetDate = new Date(targetDateObj.getTime() + 86400000).toISOString().split("T")[0];
      booked = await loadBookedSlots(srv.business_id, targetDate);
      free = getAvailableSlots(srv, targetDate, booked);
    }
    setBookDate(targetDate);
    setBookTime(free[0] || "");
  };

  const handleBookOrQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingItem || !custName.trim() || !custPhone.trim()) {
      return alert("Kripya naam aur mobile number zaroor bharein");
    }
    setBookingSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (bookingMode === "quote") {
        const { error } = await supabase.from("quotations").insert([{
          business_id: bookingItem.business_id,
          customer_id: user?.id || null,
          customer_name: custName.trim(),
          customer_phone: custPhone.trim(),
          customer_address: custAddress.trim(),
          service_name: bookingItem.name,
          description: notes.trim() || `Quote requested for ${bookingItem.name}`,
          status: "pending",
        }]);
        if (error) throw error;

        await supabase.from("notifications").insert([{
          business_id: bookingItem.business_id,
          title: "💬 New Quote Request",
          message: `${custName.trim()} (${custPhone.trim()}) ne "${bookingItem.name}" ke liye rate/quote manga hai.`,
        }]);

        alert("✅ Quote Request bhej di gayi hai! Provider jald hi aapko rate bhejenge.");
      } else {
        const { error } = await supabase.from("service_bookings").insert([{
          business_id: bookingItem.business_id,
          service_id: bookingItem.id,
          customer_id: user?.id || null,
          customer_name: custName.trim(),
          customer_phone: custPhone.trim(),
          customer_address: custAddress.trim(),
          service_name: bookingItem.name,
          booking_date: bookDate,
          booking_time: bookTime,
          total_amount: Number(bookingItem.price || 0),
          notes: notes.trim(),
          status: "pending",
        }]);
        if (error) throw error;

        await supabase.from("notifications").insert([{
          business_id: bookingItem.business_id,
          title: "🔔 New Service Booking",
          message: `${custName.trim()} (${custPhone.trim()}) ne "${bookingItem.name}" book kiya hai!`,
        }]);

        alert("✅ Booking confirm ho gayi hai! Provider ko aapki jaankari bhej di gayi hai.");
      }

      setBookingItem(null);
      setNotes("");
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setBookingSaving(false);
    }
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rateBiz?.id) return;
    setBookingSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: newRev, error } = await supabase.from("provider_reviews").insert([{
        business_id: rateBiz.id,
        customer_id: user?.id || null,
        customer_name: custName || userProfile?.full_name || "Customer",
        rating: rateStars,
        comment: rateComment.trim(),
      }]).select().single();
      if (error) throw error;
      if (newRev) setReviewsList((prev) => [newRev, ...prev]);
      alert("✅ Aapki rating save ho gayi hai!");
      setRateBiz(null);
      setRateComment("");
      setRateStars(5);
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setBookingSaving(false);
    }
  };

  const filtered = services.filter((s) => {
    const catName = s.service_categories?.name || "";
    const subName = s.service_subcategories?.name || "";
    const matchCat = !selectedCat || s.category_id === selectedCat || catName.toLowerCase().includes(selectedCat.toLowerCase());
    const q = search.trim().toLowerCase();
    const matchQ = !q || s.name?.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q) || s.businesses?.name?.toLowerCase().includes(q) || catName.toLowerCase().includes(q) || subName.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-100/70 via-slate-100 to-amber-50/60 pb-24">
      <header className="sticky top-0 z-20 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-4 pb-5 rounded-b-3xl shadow-xl space-y-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            {selectedCat ? (
              <button onClick={() => setSelectedCat("")} className="px-3 py-1.5 bg-white/10 border border-white/15 rounded-xl text-xs font-extrabold text-white">← सभी सेवाएं</button>
            ) : (
              <Link href="/customer" className="px-3 py-1.5 bg-white/10 border border-white/15 rounded-xl text-xs font-extrabold text-white">← Home</Link>
            )}
            <h1 className="text-base font-extrabold text-amber-400 tracking-tight">
              {categories.find((c) => c.id === selectedCat)?.name || selectedCat || "All Services"}
            </h1>
          </div>
          <Link href="/customer/bookings" className="text-xs font-extrabold bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 px-3.5 py-1.5 rounded-xl shadow">My Bookings</Link>
        </div>

        <div className="max-w-3xl mx-auto">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 प्लंबर, कारपेंटर, AC या सर्विस खोजें..." className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white text-slate-900 placeholder-slate-400 shadow-inner outline-none focus:ring-2 focus:ring-amber-400" />
        </div>

        <div className="max-w-3xl mx-auto flex gap-1.5 overflow-x-auto pb-1">
          <button onClick={() => setSelectedCat("")} className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${!selectedCat ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-200 border border-white/10"}`}>
            All ({services.length})
          </button>
          {categories.map((c) => (
            <button key={c.id} onClick={() => setSelectedCat(c.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold ${selectedCat === c.id ? "bg-amber-400 text-slate-950" : "bg-white/10 text-slate-200 border border-white/10"}`}>
              {c.image_url && <img src={c.image_url} alt="" className="w-4 h-4 rounded-full object-cover inline mr-1.5" />}{c.name}
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        {loading ? (
          <p className="text-center py-16 font-bold text-blue-600 text-sm">सर्विसेज लोड हो रही हैं...</p>
        ) : filtered.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border text-center space-y-3">
            <p className="text-sm font-extrabold text-slate-700">इस फिल्टर में अभी कोई सर्विस उपलब्ध नहीं है</p>
            <button onClick={() => { setSelectedCat(""); setSearch(""); }} className="px-4 py-2 bg-amber-400 text-slate-950 rounded-xl text-xs font-extrabold">सभी सेवाएं देखें ({services.length})</button>
          </div>
        ) : (
          filtered.map((srv) => {
            const b = srv.businesses;
            const liveRevs = b ? reviewsList.filter((r: any) => r.business_id === b.id) : [];
            const liveAvg = liveRevs.length > 0 ? (liveRevs.reduce((acc: number, r: any) => acc + Number(r.rating || 5), 0) / liveRevs.length).toFixed(1) : null;

            return (
              <div key={srv.id} className="bg-gradient-to-br from-white via-indigo-50/60 to-amber-50/50 rounded-2xl border border-indigo-200/80 border-l-4 border-l-indigo-600 shadow-md hover:shadow-lg p-3.5 transition">
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                            {srv.service_categories?.name || "Service"}{srv.is_24x7 ? " • 24/7" : ""}
                          </span>
                          {liveAvg && (
                            <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded-md">
                              ★ {liveAvg} ({liveRevs.length})
                            </span>
                          )}
                        </div>
                        <h2 className="text-base font-black text-slate-900 leading-snug truncate">{srv.name}</h2>
                        {b && <p className="text-xs font-bold text-slate-600 mt-0.5 truncate">{b.shop_name || b.name || b.owner_profile?.full_name}</p>}
                        <div className="inline-flex items-baseline gap-2 mt-2 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                          <span className="text-base font-black text-emerald-700">
                            {srv.pricing_type === "Inspection Required" && Number(srv.price) === 0 ? "On Inspection" : `₹${srv.price}`}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">{srv.pricing_type || "Fixed Price"}</span>
                        </div>
                        {srv.description && <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">{srv.description}</p>}
                        {(srv.service_area || b?.city) && (
                          <p className="text-[10px] text-slate-400 mt-1 truncate">{[srv.service_area || b?.area_locality, b?.city].filter(Boolean).join(", ")}</p>
                        )}
                      </div>
                      <div className="w-24 h-24 shrink-0 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 shadow-sm flex items-center justify-center">
                        <img src={getSmartCategoryVisual(srv.name || srv.service_categories?.name || "Service", srv.image_url).imageUrl} alt={srv.name} loading="lazy" className="w-full h-full object-cover" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-100">
                      <button onClick={() => setDetailItem(srv)} className="py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl text-xs font-extrabold text-indigo-900 transition">
                        View Details
                      </button>
                      <button onClick={() => openActionModal(srv, "book")} className="py-2 bg-gradient-to-r from-slate-900 to-indigo-950 text-amber-400 rounded-xl text-xs font-extrabold shadow-sm active:scale-95 transition">
                        Book Now
                      </button>
                    </div>
                  </div>
            );
          })
        )}
      </div>

      {/* VIEW DETAILS MODAL */}
      {detailItem && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-3">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="relative h-52 bg-slate-100 flex items-center justify-center">
              {detailItem.image_url ? (
                <img src={detailItem.image_url} alt={detailItem.name} className="w-full h-full object-cover" />
              ) : detailItem.service_categories?.image_url ? (<img src={detailItem.service_categories.image_url} alt={detailItem.name} className="w-full h-full object-cover" />) : (<span className="text-xs font-bold text-slate-400">No Photo</span>)}
              <button onClick={() => setDetailItem(null)} className="absolute top-3 right-3 bg-white/90 text-slate-900 w-8 h-8 rounded-full font-black shadow">✕</button>
            </div>

            <div className="p-5 space-y-3.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md">
                    {detailItem.service_categories?.name} {detailItem.service_subcategories ? `• ${detailItem.service_subcategories.name}` : ""}
                  </span>
                  <h2 className="text-lg font-black text-slate-900 mt-1">{detailItem.name}</h2>
                </div>
                <div className="text-right">
                  <span className="text-xl font-black text-emerald-700 block">
                    {detailItem.pricing_type === "Inspection Required" && Number(detailItem.price) === 0 ? "On Inspection" : `₹${detailItem.price}`}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">{detailItem.pricing_type || "Starting From"}</span>
                </div>
              </div>

              {detailItem.description && <p className="text-xs text-slate-700 leading-relaxed">{detailItem.description}</p>}

              {detailItem.whats_included && (
                <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                  <p className="text-xs font-extrabold text-emerald-800">✅ What's Included:</p>
                  <p className="text-xs text-emerald-900 mt-1">{detailItem.whats_included}</p>
                </div>
              )}

              {detailItem.whats_not_included && (
                <div className="bg-red-50 border border-red-200 p-3 rounded-xl">
                  <p className="text-xs font-extrabold text-red-800">❌ What's Not Included:</p>
                  <p className="text-xs text-red-900 mt-1">{detailItem.whats_not_included}</p>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-1.5 text-xs">
                <p className="font-black text-slate-800">🏢 Provider: {detailItem.businesses?.shop_name || detailItem.businesses?.name || "Verified Provider"}</p>
                {(detailItem.service_area || detailItem.businesses?.city) && (
                  <p className="text-slate-600">📍 Area: {detailItem.service_area || detailItem.businesses?.city}</p>
                )}
                {detailItem.availability_text && <p className="text-slate-600">🕒 Timing: {detailItem.availability_text}</p>}
                {(detailItem.businesses?.phone || detailItem.businesses?.owner_profile?.phone) && (
                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="font-bold text-slate-800">{detailItem.businesses?.phone || detailItem.businesses?.owner_profile?.phone}</span>
                    <div className="flex gap-2">
                      <button onClick={() => { setRateBiz(detailItem.businesses); setDetailItem(null); }} className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-lg text-[11px] font-bold">⭐ Rate</button>
                      <a href={`tel:${detailItem.businesses?.phone || detailItem.businesses?.owner_profile?.phone}`} className="px-3 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold">📞 Call</a>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button onClick={() => openActionModal(detailItem, "quote")} className="py-3 bg-amber-500 text-slate-900 rounded-xl text-xs font-black shadow-sm">
                  💬 Request Quote
                </button>
                <button onClick={() => openActionModal(detailItem, "book")} className="py-3 bg-amber-400 text-slate-950 rounded-xl text-xs font-black shadow-sm">
                  Book Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER UPGRADE PLAN MODAL (1M, 2M, 3M, 6M, 1Y WITH DISCOUNT) */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-4 w-full max-w-md space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-2">
              <div>
                <h3 className="text-sm font-black text-slate-900">Upgrade Customer Plan</h3>
                <p className="text-[11px] text-slate-500">Service Booking aur Direct Contact ke liye plan chunein (Shopping & Udhar hamesha Free hai)</p>
              </div>
              <button onClick={() => setShowUpgradeModal(false)} className="text-slate-400 font-bold text-base">✕</button>
            </div>
            <div className="space-y-2">
              {custPlans.map((pl) => (
                <div key={pl.id} className="p-3 rounded-xl border bg-slate-50 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-black text-slate-900">{pl.plan_name}</p>
                      {pl.discount_percent > 0 && (
                        <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[9px] font-extrabold">
                          {pl.discount_percent}% OFF
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      <span className="font-black text-blue-700 text-sm">₹{pl.price}</span>
                      {pl.original_price > pl.price && (
                        <span className="line-through text-slate-400 ml-1.5">₹{pl.original_price}</span>
                      )}
                      <span className="ml-1.5 text-slate-500">({pl.duration_days} days)</span>
                    </p>
                  </div>
                  <button
                    disabled={buyingPlanId === pl.id}
                    onClick={() => handleBuyCustomerPlan(pl)}
                    className="px-3 py-1.5 bg-amber-400 text-slate-950 rounded-xl text-xs font-extrabold shrink-0"
                  >
                    {buyingPlanId === pl.id ? "..." : "Select"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOOK NOW / REQUEST QUOTE MODAL */}
      {bookingItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleBookOrQuote} className="bg-white rounded-2xl p-4 w-full max-w-md space-y-3 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-sm text-slate-900">
                {bookingMode === "quote" ? `💬 Request Quote: ${bookingItem.name}` : `Book: ${bookingItem.name} (₹${bookingItem.price})`}
              </h3>
              <button type="button" onClick={() => setBookingItem(null)} className="text-slate-400 font-bold">✕</button>
            </div>
            <input placeholder="आपका नाम *" value={custName} onChange={(e) => setCustName(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" required />
            <input placeholder="आपका मोबाइल नंबर *" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" required />
            <input placeholder="आपका पूरा पता (House / Area / Pincode) *" value={custAddress} onChange={(e) => setCustAddress(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" required />
            {bookingMode === "book" && (
              <div className="grid grid-cols-2 gap-2">
                <input type="date" min={new Date().toISOString().split("T")[0]} value={bookDate} onChange={async (e) => {
                    const d = e.target.value;
                    setBookDate(d);
                    const b = await loadBookedSlots(bookingItem?.business_id, d);
                    const f = getAvailableSlots(bookingItem, d, b);
                    setBookTime(f[0] || "");
                  }} className="p-2.5 border rounded-xl text-xs" />
                  {(() => {
                    const freeSlots = getAvailableSlots(bookingItem, bookDate, bookedSlots);
                    return freeSlots.length > 0 ? (
                      <select value={bookTime} onChange={(e) => setBookTime(e.target.value)} className="p-2.5 border rounded-xl text-xs bg-white font-bold text-slate-800">
                        {freeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                      </select>
                    ) : (
                      <div className="p-2.5 border border-rose-200 bg-rose-50 rounded-xl text-[11px] font-bold text-rose-700 flex items-center">
                        Is date par koi khali slot nahi
                      </div>
                    );
                  })()}
              </div>
            )}
            <textarea placeholder={bookingMode === "quote" ? "अपनी ज़रूरत लिखें ताकि सही रेट मिल सके..." : "काम का विवरण (Optional)"} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" rows={2} />
            <button disabled={bookingSaving} className="w-full py-3 bg-emerald-600 text-white rounded-xl text-xs font-extrabold">
              {bookingSaving ? "Sending..." : bookingMode === "quote" ? "✅ Send Quote Request" : "✅ Confirm Booking"}
            </button>
          </form>
        </div>
      )}

      {/* RATING MODAL */}
      {rateBiz && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitRating} className="bg-white rounded-2xl p-4 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-black text-sm text-slate-900">Rate: {rateBiz.shop_name || rateBiz.name}</h3>
              <button type="button" onClick={() => setRateBiz(null)} className="text-slate-400 font-bold">✕</button>
            </div>
            <div className="flex justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((st) => (
                <button key={st} type="button" onClick={() => setRateStars(st)} className={`text-2xl ${st <= rateStars ? "text-amber-400 scale-110" : "text-slate-300"}`}>★</button>
              ))}
            </div>
            <input placeholder="अपना अनुभव लिखें..." value={rateComment} onChange={(e) => setRateComment(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" />
            <button disabled={bookingSaving} className="w-full py-2.5 bg-amber-500 text-slate-900 rounded-xl text-xs font-black">
              {bookingSaving ? "Saving..." : "⭐ Submit Rating"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const uniqueCatsByName = (arr: any[]) => {
    const seen = new Set<string>();
    return (arr || []).filter((item: any) => {
      const key = String(item?.name || "").trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

export default function CustomerServicesPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center font-bold text-blue-600">Loading Services...</div>}>
      <ServicesHubContent />
    </Suspense>
  );
}
