'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getCurrentBusinessId } from '@/lib/business'

export default function ProviderProfilePage() {
  const supabase = createClient();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const signInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logo_url' | 'signature_url' | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [sameAsBusinessAddr, setSameAsBusinessAddr] = useState(true);

  const [profile, setProfile] = useState({
    name: '',
    owner_name: '',
    phone: '',
    email: '',
    business_type: 'Service Provider',
    city: '',
    state: 'Uttar Pradesh',
    pincode: '',
    address: '',
    billing_address: '',
    gst_type: 'Unregistered',
    gst_number: '',
    pan_number: '',
    upi_id: '',
    bank_name: '',
    bank_account_no: '',
    ifsc_code: '',
    authorized_signatory: '',
    invoice_prefix: 'VS',
    logo_url: '',
    signature_url: '',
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
          const bAddr = data.billing_address || '';
          const mAddr = data.address || '';
          setSameAsBusinessAddr(!bAddr || bAddr === mAddr);
          setProfile({
            name: data.name || '',
            owner_name: data.owner_name || '',
            phone: data.phone || '',
            email: data.email || '',
            business_type: data.business_type || 'Service Provider',
            city: data.city || '',
            state: data.state || 'Uttar Pradesh',
            pincode: data.pincode || '',
            address: mAddr,
            billing_address: bAddr || mAddr,
            gst_type: data.gst_type || (data.gst_number ? 'Registered' : 'Unregistered'),
            gst_number: data.gst_number || '',
            pan_number: data.pan_number || '',
            upi_id: data.upi_id || '',
            bank_name: data.bank_name || '',
            bank_account_no: data.bank_account_no || data.bank_account || '',
            ifsc_code: data.ifsc_code || '',
            authorized_signatory: data.authorized_signatory || data.owner_name || '',
            invoice_prefix: data.invoice_prefix || 'VS',
            logo_url: data.logo_url || '',
            signature_url: data.signature_url || '',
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

  const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'logo_url' | 'signature_url') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const activeId = getCurrentBusinessId();
    if (!activeId) return alert("User not logged in");
    if (file.size > 5 * 1024 * 1024) return alert("File size 5MB se kam honi chahiye.");

    try {
      setUploadingField(field);
      const fileExt = file.name.split('.').pop();
      const fileName = `${activeId}-${field}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('business-assets').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('business-assets').getPublicUrl(fileName);
      setProfile((prev) => ({ ...prev, [field]: publicUrl }));
      await supabase.from('businesses').update({ [field]: publicUrl }).eq('id', activeId);
    } catch (error: any) {
      alert("Upload failed: " + error.message);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async () => {
    if (!profile.name.trim()) return alert("Business / Shop Name zaroori hai");
    if (profile.gst_type === 'Registered' && profile.gst_number.trim().length !== 15) {
      return alert("Registered GST ke liye 15-digit valid GSTIN number daalein");
    }
    const activeId = getCurrentBusinessId();
    if (!activeId) return;

    setSaving(true);
    const finalBillingAddr = sameAsBusinessAddr ? profile.address.trim() : profile.billing_address.trim();
    const cleanPrefix = (profile.invoice_prefix.trim() || 'VS').toUpperCase().replace(/[^A-Z0-9-]/g, '');

    const { error } = await supabase.from('businesses').update({
      name: profile.name.trim(),
      owner_name: profile.owner_name.trim(),
      phone: profile.phone.trim(),
      email: profile.email.trim(),
      business_type: profile.business_type,
      city: profile.city.trim(),
      state: profile.state.trim(),
      pincode: profile.pincode.trim(),
      address: profile.address.trim(),
      billing_address: finalBillingAddr,
      gst_type: profile.gst_type,
      gst_number: profile.gst_type === 'Registered' ? profile.gst_number.trim().toUpperCase() : '',
      pan_number: profile.pan_number.trim().toUpperCase(),
      upi_id: profile.upi_id.trim(),
      bank_name: profile.bank_name.trim(),
      bank_account_no: profile.bank_account_no.trim(),
      bank_account: profile.bank_account_no.trim(),
      ifsc_code: profile.ifsc_code.trim().toUpperCase(),
      authorized_signatory: profile.authorized_signatory.trim(),
      invoice_prefix: cleanPrefix || 'VS',
    }).eq('id', activeId);

    if (!error) {
      setProfile((p) => ({ ...p, billing_address: finalBillingAddr, invoice_prefix: cleanPrefix || 'VS' }));
      setIsEditing(false);
      alert("Business & Billing Profile Updated Successfully!");
    } else {
      alert("Error updating profile: " + error.message);
    }
    setSaving(false);
  };

  if (loading) return <div className="p-10 text-center font-bold text-indigo-700">Loading Partner Profile...</div>;
  if (errMsg) return <div className="p-6 bg-red-50 rounded-2xl text-center text-red-700 font-bold text-xs">{errMsg}</div>;

  return (
    <div className="max-w-2xl mx-auto pb-24 space-y-4">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="relative h-28 bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-900 p-4 flex justify-between items-start">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-[10px] font-extrabold uppercase">✓ Verified Partner</span>
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-[10px] font-bold">{profile.gst_type === 'Registered' ? 'GST Registered' : 'Non-GST'}</span>
          </div>
          <button type="button" onClick={() => setIsEditing(!isEditing)} className="px-3.5 py-1.5 rounded-xl text-xs font-black bg-white text-slate-900 shadow">
            {isEditing ? '✕ Close' : '✏️ Edit Profile'}
          </button>
        </div>

        <div className="px-5 pb-6 relative">
          <div className="flex items-end justify-between -mt-10 mb-4">
            <div onClick={() => logoInputRef.current?.click()} className="relative w-20 h-20 rounded-2xl bg-white p-1 shadow-lg border cursor-pointer">
              <div className="w-full h-full rounded-xl overflow-hidden bg-indigo-50 flex items-center justify-center">
                {profile.logo_url ? <img src={profile.logo_url} alt="Logo" className="w-full h-full object-cover" /> : <span className="text-2xl font-black text-indigo-600">{(profile.name || 'V').charAt(0)}</span>}
              </div>
              <span className="absolute -bottom-1 -right-1 bg-indigo-600 text-white text-[10px] px-1.5 py-0.5 rounded-full">{uploadingField === 'logo_url' ? '...' : '📷'}</span>
              <input type="file" accept="image/*" ref={logoInputRef} onChange={(e) => handleAssetUpload(e, 'logo_url')} className="hidden" />
            </div>
            <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">Prefix: <b>{profile.invoice_prefix || 'VS'}</b></span>
          </div>

          {!isEditing ? (
            <div className="space-y-3">
              <div>
                <h1 className="text-xl font-black text-slate-900">{profile.name || 'Your Business'} <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">{profile.business_type}</span></h1>
                <p className="text-xs font-bold text-slate-500">👤 {profile.owner_name || 'Owner'}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-slate-50 border"><p className="text-[10px] font-bold text-slate-400">📞 CONTACT</p><p className="text-xs font-extrabold">{profile.phone}</p><p className="text-[11px] text-slate-500">{profile.email || 'No Email'}</p></div>
                <div className="p-3 rounded-2xl bg-slate-50 border"><p className="text-[10px] font-bold text-slate-400">🧾 TAX & PAN</p><p className="text-xs font-extrabold">{profile.gst_type === 'Registered' ? `GST: ${profile.gst_number}` : 'Unregistered (Non-GST)'}</p>{profile.pan_number && <p className="text-[11px] text-slate-500">PAN: {profile.pan_number}</p>}</div>
                <div className="p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100"><p className="text-[10px] font-bold text-indigo-500">💳 UPI & BANK</p><p className="text-xs font-extrabold">UPI: {profile.upi_id || 'Not added'}</p>{(profile.bank_name || profile.bank_account_no) && <p className="text-[11px] text-slate-600">{profile.bank_name} • {profile.bank_account_no} ({profile.ifsc_code})</p>}</div>
                <div className="p-3 rounded-2xl bg-slate-50 border"><p className="text-[10px] font-bold text-slate-400">✍️ SIGNATORY</p><p className="text-xs font-extrabold">{profile.authorized_signatory || profile.owner_name || '-'}</p>{profile.signature_url && <img src={profile.signature_url} alt="Sign" className="h-7 mt-1 object-contain" />}</div>
                <div className="p-3 rounded-2xl bg-slate-50 border sm:col-span-2"><p className="text-[10px] font-bold text-slate-400">📍 ADDRESS</p><p className="text-xs font-bold">{[profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ') || '-'}</p>{!sameAsBusinessAddr && profile.billing_address && <p className="text-[11px] text-indigo-700 mt-1"><b>Billing:</b> {profile.billing_address}</p>}</div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2 border-t">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><label className="text-[11px] font-bold">Business Name *</label><input type="text" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs font-bold" /></div>
                <div><label className="text-[11px] font-bold">Business Type *</label><select value={profile.business_type} onChange={(e) => setProfile({ ...profile, business_type: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs font-bold bg-white">{['Retailer', 'Wholesaler', 'Manufacturer', 'Service Provider', 'Hotel', 'Restaurant', 'Other'].map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
                <div><label className="text-[11px] font-bold">Owner Name</label><input type="text" value={profile.owner_name} onChange={(e) => setProfile({ ...profile, owner_name: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs font-bold" /></div>
                <div><label className="text-[11px] font-bold">Phone Number</label><input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs font-bold" /></div>
                <div><label className="text-[11px] font-bold">Business Email</label><input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} className="w-full p-2.5 border rounded-xl text-xs font-bold" /></div>
                <div><label className="text-[11px] font-bold">Invoice Prefix (Default: VS)</label><input type="text" value={profile.invoice_prefix} onChange={(e) => setProfile({ ...profile, invoice_prefix: e.target.value.toUpperCase() })} className="w-full p-2.5 border rounded-xl text-xs font-black uppercase" /></div>
              </div>

              <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div><label className="text-[11px] font-bold">GST Status</label><select value={profile.gst_type} onChange={(e) => setProfile({ ...profile, gst_type: e.target.value })} className="w-full p-2 border rounded-xl text-xs font-bold bg-white"><option value="Unregistered">Unregistered (Non-GST)</option><option value="Registered">Registered (GST)</option></select></div>
                  {profile.gst_type === 'Registered' && <div><label className="text-[11px] font-bold">GSTIN (15-digit) *</label><input type="text" maxLength={15} value={profile.gst_number} onChange={(e) => setProfile({ ...profile, gst_number: e.target.value.toUpperCase() })} className="w-full p-2 border rounded-xl text-xs font-bold uppercase" /></div>}
                  <div><label className="text-[11px] font-bold">PAN Number</label><input type="text" maxLength={10} value={profile.pan_number} onChange={(e) => setProfile({ ...profile, pan_number: e.target.value.toUpperCase() })} className="w-full p-2 border rounded-xl text-xs font-bold uppercase" /></div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input type="text" placeholder="City" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} className="p-2 border rounded-xl text-xs" />
                <input type="text" placeholder="State" value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} className="p-2 border rounded-xl text-xs" />
                <input type="text" placeholder="Pincode" value={profile.pincode} onChange={(e) => setProfile({ ...profile, pincode: e.target.value })} className="p-2 border rounded-xl text-xs" />
              </div>
              <textarea placeholder="Full Business Address" value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} rows={2} className="w-full p-2.5 border rounded-xl text-xs" />
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700"><input type="checkbox" checked={sameAsBusinessAddr} onChange={(e) => setSameAsBusinessAddr(e.target.checked)} /> Billing Address same as Business Address</label>
              {!sameAsBusinessAddr && <textarea placeholder="Separate Billing Address" value={profile.billing_address} onChange={(e) => setProfile({ ...profile, billing_address: e.target.value })} rows={2} className="w-full p-2.5 border rounded-xl text-xs" />}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input type="text" placeholder="UPI ID (e.g. name@upi)" value={profile.upi_id} onChange={(e) => setProfile({ ...profile, upi_id: e.target.value })} className="p-2.5 border rounded-xl text-xs font-bold" />
                <input type="text" placeholder="Bank Name" value={profile.bank_name} onChange={(e) => setProfile({ ...profile, bank_name: e.target.value })} className="p-2.5 border rounded-xl text-xs" />
                <input type="text" placeholder="Bank Account Number" value={profile.bank_account_no} onChange={(e) => setProfile({ ...profile, bank_account_no: e.target.value })} className="p-2.5 border rounded-xl text-xs" />
                <input type="text" placeholder="IFSC Code" value={profile.ifsc_code} onChange={(e) => setProfile({ ...profile, ifsc_code: e.target.value.toUpperCase() })} className="p-2.5 border rounded-xl text-xs uppercase" />
                <input type="text" placeholder="Authorized Signatory Name" value={profile.authorized_signatory} onChange={(e) => setProfile({ ...profile, authorized_signatory: e.target.value })} className="p-2.5 border rounded-xl text-xs" />
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => signInputRef.current?.click()} className="px-3 py-2 bg-slate-100 border rounded-xl text-xs font-bold">{uploadingField === 'signature_url' ? '...' : '📤 Upload Stamp/Sign'}</button>
                  {profile.signature_url && <img src={profile.signature_url} alt="Sign" className="h-8 object-contain" />}
                  <input type="file" accept="image/*" ref={signInputRef} onChange={(e) => handleAssetUpload(e, 'signature_url')} className="hidden" />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setIsEditing(false)} className="flex-1 py-2.5 bg-slate-100 rounded-xl font-bold text-xs">Cancel</button>
                <button type="button" onClick={handleSave} disabled={saving} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-xs">{saving ? 'Saving...' : 'Save Business Profile'}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
