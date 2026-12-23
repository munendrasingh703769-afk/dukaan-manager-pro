'use client';
import { CustomerLiveMap } from '@/components/LiveTracker';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function CustomerMyRidesPage() {
  const supabase = createClient();
  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyRides = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      const { data } = await supabase
        .from('ride_bookings')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });
      if (data) setRides(data);
      setLoading(false);
    };
    fetchMyRides();
  }, [supabase]);
  if (loading) return <div className="text-center py-20 font-bold text-blue-600">Loading Rides...</div>;

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 sticky top-0 z-20 shadow-lg rounded-b-2xl flex justify-between items-center">
        <div>
          <h1 className="text-lg font-extrabold text-amber-400">My Rides</h1>
          <p className="text-xs text-gray-500">Track your trips</p>
        </div>
        <Link href="/customer/rides" className="text-sm font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg">Book New</Link>
      </div>
      <div className="p-4 max-w-2xl mx-auto space-y-4">
        {rides.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300 mt-4">
            <div className="text-5xl mb-4">🏍️</div>
            <p className="text-gray-800 font-bold text-lg">Aapne abhi tak koi ride book nahi ki hai.</p>
            <Link href="/customer/rides" className="inline-block mt-4 bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-md">Book a Ride</Link>
          </div>
        ) : (
          rides.map((ride) => (
            <div key={ride.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              {['accepted', 'on_the_way', 'started', 'in_progress'].includes((ride.status || '').toLowerCase()) && (
                <CustomerLiveMap table="ride_bookings" recordId={ride.id} title="Live Rider Location" />
              )}
              <div className="bg-gray-50 p-4 border-b border-gray-100 flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-gray-800 text-sm capitalize">{ride.ride_type || 'City'} Ride</h3>
                  <p className="text-xs text-gray-500 mt-1">{ride.created_at ? new Date(ride.created_at).toLocaleString() : ''}</p>
                </div>
                <span className="px-3 py-1 text-[10px] font-bold rounded-full uppercase bg-blue-50 text-blue-700 border border-blue-200">{ride.status || 'Booked'}</span>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Pickup</p>
                  <p className="text-sm font-semibold text-gray-800">{ride.pickup_location || 'Pickup Location'}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Drop</p>
                  <p className="text-sm font-semibold text-gray-800">{ride.drop_location || 'Drop Location'}</p>
                </div>
                {ride.fare && <p className="text-xs font-black text-emerald-700">Fare: ₹{ride.fare}</p>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
