'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function CustomerProfilePage() {
  const supabase = createClient();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState({ full_name: '', phone: '', address: '', city: '', pincode: '', email: '', avatar_url: '' });
  const [stats, setStats] = useState({ orders: 0, rides: 0, bookings: 0 });
  const fetchProfileAndStats = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) {
        setProfile({
          full_name: data.full_name || '',
          phone: data.phone || '',
          address: data.address || '',
          city: data.city || '',
          pincode: data.pincode || '',
          email: user.email || '',
          avatar_url: data.avatar_url || ''
        });
      }
      const { count: orderCount } = await supabase.from('orders').select('*', { count: 'exact', head: true }).eq('customer_id', user.id);
      const { count: rideCount } = await supabase.from('ride_bookings').select('*', { count: 'exact', head: true }).eq('customer_id', user.id);
      const { count: bookingCount } = await supabase.from('service_bookings').select('*', { count: 'exact', head: true }).eq('customer_id', user.id);
      setStats({ orders: orderCount || 0, rides: rideCount || 0, bookings: bookingCount || 0 });
    }
    setLoading(false);
  };

  useEffect(() => { fetchProfileAndStats(); }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setUploading(false); return; }
    const ext = file.name.split('.').pop() || 'jpg';
    const path = `avatars/${user.id}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from('product-images').upload(path, file, { upsert: true });
    if (upErr) {
      alert('Photo upload error: ' + upErr.message);
      setUploading(false);
      return;
    }
    const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(path);
    const publicUrl = urlData.publicUrl;
    const { error: dbErr } = await supabase.from('profiles').upsert({ id: user.id, avatar_url: publicUrl, user_type: 'customer' });
    if (!dbErr) {
      setProfile((prev) => ({ ...prev, avatar_url: publicUrl }));
      alert('✅ प्रोफाइल फोटो सेव हो गई है!');
    } else {
      alert('Save error: ' + dbErr.message);
    }
    setUploading(false);
  };
  const handleSave = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: profile.full_name,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        pincode: profile.pincode,
        avatar_url: profile.avatar_url,
        user_type: 'customer'
      });
      if (!error) alert('✅ Profile Updated Successfully!');
      else alert('Error: ' + error.message);
    }
    setSaving(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-bold text-blue-600">Loading Profile...</div>;

  return (
    <div className="min-h-screen bg-[#F1F3F6] pb-28">
      <div className="bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] rounded-b-[2.5rem] pt-8 pb-20 px-5 shadow-lg relative">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-xl font-black text-white">My Profile</h1>
            <p className="text-[11px] text-blue-200">{profile.email || 'VyapaarSetu Verified Member'}</p>
          </div>
          <button onClick={handleLogout} className="bg-white/15 text-white border border-white/25 px-3.5 py-1.5 rounded-xl text-xs font-bold">Logout</button>
        </div>
        <div className="grid grid-cols-3 gap-2.5 mt-3">
          <div className="bg-white/15 backdrop-blur rounded-2xl p-2.5 text-center text-white">
            <p className="text-lg font-black">{stats.orders}</p>
            <p className="text-[10px] text-blue-100">Orders</p>
          </div>
          <div className="bg-white/15 backdrop-blur rounded-2xl p-2.5 text-center text-white">
            <p className="text-lg font-black">{stats.bookings}</p>
            <p className="text-[10px] text-blue-100">Services</p>
          </div>
          <div className="bg-white/15 backdrop-blur rounded-2xl p-2.5 text-center text-white">
            <p className="text-lg font-black">{stats.rides}</p>
            <p className="text-[10px] text-blue-100">Rides</p>
          </div>
        </div>
        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div onClick={() => fileRef.current?.click()} className="relative w-24 h-24 bg-white rounded-full border-4 border-white shadow-xl flex items-center justify-center overflow-hidden cursor-pointer">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-4xl font-black text-blue-700">{profile.full_name ? profile.full_name.charAt(0).toUpperCase() : 'C'}</span>
            )}
            <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] font-bold py-0.5 text-center">
              {uploading ? 'Saving...' : '📷 Edit'}
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
        </div>
      </div>
      <div className="max-w-md mx-auto px-4 mt-16 space-y-5">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 space-y-3">
          <div className="flex justify-between items-center border-b pb-2">
            <h2 className="text-sm font-black text-slate-800">Personal Details</h2>
            <button type="button" onClick={() => fileRef.current?.click()} className="text-[11px] font-bold text-blue-600">
              {uploading ? 'Uploading...' : '📸 Change Photo'}
            </button>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-500">Full Name</label>
            <input type="text" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-semibold" />
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-500">Phone Number</label>
            <input type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-semibold" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-bold text-slate-500">City</label>
              <input type="text" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-semibold" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-500">Pincode</label>
              <input type="text" value={profile.pincode} onChange={(e) => setProfile({ ...profile, pincode: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-semibold" />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-500">Saved Address</label>
            <textarea value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} rows={2} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-semibold" />
          </div>
          <button onClick={handleSave} disabled={saving} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black text-xs shadow">
            {saving ? 'Saving...' : '✅ Save Profile Details'}
          </button>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden divide-y">
          <Link href="/customer/orders" className="flex items-center justify-between p-3.5">
            <span className="text-xs font-bold text-slate-800">🛍️ My Shop Orders ({stats.orders})</span>
            <span className="text-slate-400">›</span>
          </Link>
          <Link href="/customer/bookings" className="flex items-center justify-between p-3.5">
            <span className="text-xs font-bold text-slate-800">🛠️ My Service Bookings ({stats.bookings})</span>
            <span className="text-slate-400">›</span>
          </Link>
          <Link href="/customer/my-rides" className="flex items-center justify-between p-3.5">
            <span className="text-xs font-bold text-slate-800">🚖 My Rides & Parcels ({stats.rides})</span>
            <span className="text-slate-400">›</span>
          </Link>
          <Link href="/customer/requests" className="flex items-center justify-between p-3.5">
            <span className="text-xs font-bold text-slate-800">📄 My Estimate Requests</span>
            <span className="text-slate-400">›</span>
          </Link>
          <Link href="/legal" className="flex items-center justify-between p-3.5">
            <span className="text-xs font-bold text-slate-800">⚖️ Safety Rules, Terms & Legal Policy</span>
            <span className="text-slate-400">›</span>
          </Link>
          <Link href="/customer/support" className="flex items-center justify-between p-3.5">
            <span className="text-xs font-bold text-slate-800">🎧 Help & Support</span>
            <span className="text-slate-400">›</span>
          </Link>
        </div>
      </div>
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t py-2 flex justify-around shadow-lg">
        <Link href="/customer" className="flex flex-col items-center text-[10px] font-bold text-slate-500"><span>🏠</span><span>Home</span></Link>
        <Link href="/customer/shop" className="flex flex-col items-center text-[10px] font-bold text-slate-500"><span>🛒</span><span>Shop</span></Link>
        <Link href="/customer/explore" className="flex flex-col items-center text-[10px] font-bold text-slate-500"><span>🛠️</span><span>Services</span></Link>
        <Link href="/customer/profile" className="flex flex-col items-center text-[10px] font-black text-blue-600"><span>👤</span><span>Profile</span></Link>
      </nav>
    </div>
  );
}
