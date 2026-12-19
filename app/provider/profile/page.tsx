'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getCurrentBusinessId } from '@/lib/business'

export default function ProviderProfilePage() {
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [profile, setProfile] = useState({
    name: '',
    owner_name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    logo_url: '',
    upi_id: '',
    bank_name: '',
    bank_account_no: '',
    ifsc_code: '',
    gst_number: '',
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const activeId = getCurrentBusinessId();
        if (!activeId) {
          setErrMsg("Aapka account login nahi hai. Kripya logout karke dobara login karein.");
          setLoading(false);
          return;
        }
        const { data, error } = await supabase.from('businesses').select('*').eq('id', activeId).single();
        if (error) throw new Error("Database error: " + error.message);
        if (data) {
          setProfile({
            name: data.name || '',
            owner_name: data.owner_name || '',
            phone: data.phone || '',
            address: data.address || '',
            city: data.city || '',
            state: data.state || '',
            pincode: data.pincode || '',
            logo_url: data.logo_url || '',
            upi_id: data.upi_id || '',
            bank_name: data.bank_name || '',
            bank_account_no: data.bank_account_no || '',
            ifsc_code: data.ifsc_code || '',
            gst_number: data.gst_number || '',
          });
        }
      } catch (err: any) {
        setErrMsg(err.message || "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [supabase]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const activeId = getCurrentBusinessId();
    if (!activeId) return alert("User not logged in");
    if (file.size > 5 * 1024 * 1024) return alert("File size 5MB se kam honi chahiye.");

    try {
      setUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${activeId}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('business-assets').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('business-assets').getPublicUrl(fileName);
      setProfile({ ...profile, logo_url: publicUrl });
      await supabase.from('businesses').update({ logo_url: publicUrl }).eq('id', activeId);
    } catch (error: any) {
      alert("Error uploading image: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!profile.name.trim()) return alert("Business Name required");
    const activeId = getCurrentBusinessId();
    if (!activeId) return;
    setSaving(true);
    const { error } = await supabase.from('businesses').update({
      name: profile.name.trim(),
      owner_name: profile.owner_name.trim(),
      phone: profile.phone.trim(),
      address: profile.address.trim(),
      city: profile.city.trim(),
      state: profile.state.trim(),
      pincode: profile.pincode.trim(),
      upi_id: profile.upi_id.trim(),
      bank_name: profile.bank_name.trim(),
      bank_account_no: profile.bank_account_no.trim(),
      ifsc_code: profile.ifsc_code.trim().toUpperCase(),
      gst_number: profile.gst_number.trim().toUpperCase(),
    }).eq('id', activeId);

    if (!error) {
      setIsEditing(false);
      alert("Profile Updated Successfully!");
    } else {
      alert("Error updating profile: " + error.message);
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col h-[60vh] items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-3"></div>
        <p className="text-sm font-bold text-indigo-700">Loading Partner Profile...</p>
      </div>
    );
  }

  if (errMsg) {
    return (
      <div className="flex flex-col h-[60vh] items-center justify-center bg-red-50 p-6 rounded-3xl border border-red-200 text-center">
        <h2 className="text-lg font-black text-red-800">Oops! Kuch galat ho gaya</h2>
        <p className="text-xs text-red-600 mt-1">{errMsg}</p>
        <button onClick={() => window.location.reload()} className="mt-4 bg-red-600 text-white px-5 py-2 rounded-xl text-xs font-bold">Try Again</button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto pb-24 space-y-4">
      {/* PREMIUM DIGITAL PARTNER CARD */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        {/* VIP Gradient Cover */}
        <div className="relative h-32 bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-900 p-4 flex justify-between items-start">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-300 text-[10px] font-extrabold tracking-wide uppercase">
            ✓ Verified Partner
          </span>
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black shadow-md transition ${
              isEditing ? 'bg-white/20 text-white border border-white/30' : 'bg-white text-slate-900 hover:scale-105'
            }`}
          >
            {isEditing ? '✕ Close Edit' : '✏️ Edit Profile'}
          </button>
        </div>

        {/* Avatar & Business Header */}
        <div className="px-5 pb-6 relative">
          <div className="flex items-end justify-between -mt-12 mb-4">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative w-24 h-24 rounded-3xl bg-white p-1 shadow-lg border border-slate-100 cursor-pointer group"
            >
              <div className="w-full h-full rounded-[20px] overflow-hidden bg-indigo-50 flex items-center justify-center">
                {profile.logo_url ? (
                  <img src={profile.logo_url} alt="Business Logo" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-black text-indigo-600">{(profile.name || 'V').charAt(0).toUpperCase()}</span>
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                {uploading ? '...' : '📷'}
              </span>
              <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageUpload} className="hidden" />
            </div>

            {!isEditing && (
              <span className="text-[11px] font-bold text-slate-400">Tap photo to update</span>
            )}
          </div>

          {/* VIEW MODE: Clean Premium Info Cards */}
          {!isEditing ? (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">{profile.name || 'Your Business Name'}</h1>
                <p className="text-xs font-bold text-indigo-600 mt-0.5">👤 Owner: {profile.owner_name || 'Not added'}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase">📞 Contact Number</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">{profile.phone || 'Not added'}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase">🏙️ City & State</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">
                    {[profile.city, profile.state].filter(Boolean).join(', ') || 'Not added'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase">📮 Pincode</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">{profile.pincode || 'Not added'}</p>
                </div>

                                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                  <p className="text-[10px] font-extrabold text-indigo-500 uppercase">💳 UPI ID (For Bill QR)</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">{profile.upi_id || 'Not added'}</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase">🏦 Bank & A/c No</p>
                  <p className="text-sm font-extrabold text-slate-800 mt-0.5">
                    {profile.bank_name || profile.bank_account_no ? `${profile.bank_name} ${profile.bank_account_no ? "• " + profile.bank_account_no : ""}` : 'Not added'}
                  </p>
                  {profile.ifsc_code && <p className="text-[11px] text-slate-500 font-bold">IFSC: {profile.ifsc_code}</p>}
                </div>

                {profile.gst_number && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                    <p className="text-[10px] font-extrabold text-emerald-600 uppercase">🧾 GSTIN Number</p>
                    <p className="text-sm font-extrabold text-slate-800 mt-0.5">{profile.gst_number}</p>
                  </div>
                )}

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 sm:col-span-2">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase">📍 Full Business Address</p>
                  <p className="text-sm font-bold text-slate-700 mt-0.5 leading-relaxed">{profile.address || 'Address update karne ke liye Edit Profile dabayein'}</p>
                </div>
              </div>
            </div>
          ) : (
            /* EDIT MODE: Opens only when Edit Profile is clicked */
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-extrabold text-slate-700">Business / Shop Name *</label>
                  <input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">Owner Name</label>
                  <input type="text" value={profile.owner_name} onChange={(e) => setProfile({ ...profile, owner_name: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">Phone Number</label>
                  <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">City</label>
                  <input type="text" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">State</label>
                  <input type="text" value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">Pincode</label>
                  <input type="text" value={profile.pincode} onChange={(e) => setProfile({ ...profile, pincode: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">UPI ID (Bill QR ke liye)</label>
                  <input type="text" placeholder="e.g. name@okicici" value={profile.upi_id} onChange={(e) => setProfile({ ...profile, upi_id: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">Bank Name</label>
                  <input type="text" placeholder="e.g. State Bank of India" value={profile.bank_name} onChange={(e) => setProfile({ ...profile, bank_name: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">Bank Account Number</label>
                  <input type="text" placeholder="Account Number" value={profile.bank_account_no} onChange={(e) => setProfile({ ...profile, bank_account_no: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">IFSC Code</label>
                  <input type="text" placeholder="e.g. SBIN0001234" value={profile.ifsc_code} onChange={(e) => setProfile({ ...profile, ifsc_code: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold uppercase focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
                <div>
                  <label className="text-xs font-extrabold text-slate-700">GST Number (Optional)</label>
                  <input type="text" placeholder="GSTIN" value={profile.gst_number} onChange={(e) => setProfile({ ...profile, gst_number: e.target.value })} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold uppercase focus:ring-2 focus:ring-indigo-500 outline-none" />
                </div>
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">Full Address</label>
                <textarea value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} rows={2} className="w-full p-3 border border-slate-200 rounded-2xl mt-1 text-sm font-semibold focus:ring-2 focus:ring-indigo-500 outline-none" />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setIsEditing(false)} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-2xl font-bold text-sm">
                  Cancel
                </button>
                <button type="button" onClick={handleSave} disabled={saving} className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-black text-sm shadow-lg disabled:opacity-50">
                  {saving ? 'Saving...' : 'Save Profile Details'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
