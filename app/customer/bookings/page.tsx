'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import ChatModal from '@/components/ui/ChatModal';

export default function CustomerBookingsPage() {
  const supabase = createClient();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatBookingId, setChatBookingId] = useState<string | null>(null);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [providerUpi, setProviderUpi] = useState('');
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, text: '', name: '' });

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setBookings([]); setLoading(false); return; }
      const { data } = await supabase
        .from('service_bookings')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });
      setBookings(Array.isArray(data) ? data : []);
    } catch {
      setBookings([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchBookings(); }, []);
  const openPayModal = async (booking: any) => {
    const bizId = booking?.provider_business_id || booking?.business_id;
    if (!bizId) return alert('Provider details not found.');
    const { data } = await supabase.from('businesses').select('upi_id').eq('id', bizId).maybeSingle();
    if (!data?.upi_id) return alert('Is provider ne abhi tak apna UPI ID set nahi kiya hai. Kripya Cash me payment karein.');
    setProviderUpi(data.upi_id);
    setSelectedBooking(booking);
    setIsPayModalOpen(true);
  };

  const handlePaymentSubmit = async () => {
    if (utrNumber.trim().length < 6) return alert('Please enter a valid UTR/Transaction ID');
    const { error } = await supabase.from('service_bookings').update({ payment_status: 'pending_verification', utr_number: utrNumber.trim() }).eq('id', selectedBooking.id);
    if (!error) { alert('Payment details submitted! Provider will verify soon.'); setIsPayModalOpen(false); setUtrNumber(''); fetchBookings(); }
    else alert('Error: ' + error.message);
  };

  const handleSubmitReview = async () => {
    if (!reviewForm.name.trim()) return alert('Please enter your name');
    const bizId = selectedBooking?.provider_business_id || selectedBooking?.business_id;
    const { error } = await supabase.from('reviews').insert([{ provider_business_id: bizId, customer_name: reviewForm.name.trim(), rating: reviewForm.rating, review_text: reviewForm.text }]);
    if (!error) { alert('Thank you for your feedback!'); setIsReviewModalOpen(false); }
    else alert('Error: ' + error.message);
  };

  if (loading) return <div className="text-center py-20 font-bold text-blue-600">Loading Bookings...</div>;

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4 bg-gray-50 min-h-screen pb-24">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <h1 className="text-xl font-bold text-gray-800">My Bookings ({bookings.length})</h1>
        <Link href="/customer" className="text-sm font-bold text-blue-600">← Back Home</Link>
      </div>
      {bookings.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
          <p className="text-gray-500">Aapne abhi tak koi booking nahi ki hai.</p>
        </div>
      ) : (
        bookings.map((b, idx) => {
          const st = String(b?.status || 'pending');
          const amt = b?.total_amount ?? b?.price ?? 0;
          return (
            <div key={b?.id || idx} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-bold text-base text-gray-800">{b?.service_name || b?.title || 'Service Booking'}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">ID: #{String(b?.id || '').slice(0, 8).toUpperCase()}</p>
                  <p className="text-sm font-bold text-blue-700 mt-1">Amount: ₹{amt}</p>
                </div>
                <span className="px-3 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-700">{st.toUpperCase()}</span>
              </div>
              {b?.driver_lat && b?.driver_lng && (
                <a href={`https://google.com{b.driver_lat},${b.driver_lng}`} target="_blank" rel="noreferrer" className="block bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-2.5 rounded-xl text-center">
                  📍 Live Technician Location देखें (Google Maps)
                </a>
              )}
              {['accepted', 'in_progress'].includes(st.toLowerCase()) && b?.completion_otp && (
                <div className="bg-orange-50 border border-orange-200 p-3 rounded-xl text-center">
                  <p className="text-xs font-bold text-orange-800 mb-1">Give this OTP to Worker after job completion:</p>
                  <p className="text-2xl font-black text-orange-600 tracking-widest">{b.completion_otp}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                <button onClick={() => setChatBookingId(String(b.id))} className="flex-1 bg-indigo-50 text-indigo-700 border border-indigo-200 py-2 rounded-lg text-xs font-bold">💬 Chat</button>
                <Link href={`/customer/invoice?type=booking&id=${b.id}`} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-xs font-bold text-center">{['completed', 'delivered'].includes(st.toLowerCase()) ? '🧾 Tax Invoice' : '📋 Estimate'}</Link>
                {b?.payment_status !== 'paid' && b?.payment_status !== 'pending_verification' && (
                  <button onClick={() => openPayModal(b)} className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-xs font-bold">💳 Pay UPI</button>
                )}
                {st.toLowerCase() === 'completed' && (
                  <button onClick={() => { setSelectedBooking(b); setIsReviewModalOpen(true); }} className="flex-1 bg-yellow-400 text-yellow-900 py-2 rounded-lg text-xs font-bold">⭐ Rate</button>
                )}
              </div>
            </div>
          );
        })
      )}
      {chatBookingId && <ChatModal bookingId={chatBookingId} role="customer" onClose={() => setChatBookingId(null)} />}
      {isPayModalOpen && selectedBooking && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h2 className="text-base font-bold">Pay via UPI</h2>
              <button onClick={() => setIsPayModalOpen(false)} className="text-gray-400 font-bold">✕</button>
            </div>
            <p className="text-xs text-gray-600">Provider UPI ID: <strong className="text-blue-700">{providerUpi}</strong></p>
            <a href={`upi://pay?pa=${providerUpi}&pn=ServiceProvider&am=${selectedBooking?.total_amount ?? selectedBooking?.price ?? 0}&cu=INR`} className="block w-full bg-green-600 text-white text-center font-bold py-2.5 rounded-xl text-xs">Open UPI App</a>
            <input type="text" placeholder="Enter 12-digit UTR / Ref ID" value={utrNumber} onChange={(e) => setUtrNumber(e.target.value)} className="w-full border p-2.5 rounded-xl text-xs" />
            <button onClick={handlePaymentSubmit} className="w-full bg-blue-600 text-white font-bold py-2.5 rounded-xl text-xs">Submit Payment Proof</button>
          </div>
        </div>
      )}
      {isReviewModalOpen && selectedBooking && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3">
            <h2 className="text-base font-bold">Rate Service</h2>
            <input type="text" placeholder="Your Name" value={reviewForm.name} onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })} className="w-full border p-2.5 rounded-xl text-xs" />
            <textarea placeholder="Write your feedback..." value={reviewForm.text} onChange={(e) => setReviewForm({ ...reviewForm, text: e.target.value })} className="w-full border p-2.5 rounded-xl text-xs" rows={3} />
            <div className="flex gap-2">
              <button onClick={() => setIsReviewModalOpen(false)} className="w-1/2 bg-gray-100 py-2.5 rounded-xl text-xs font-bold">Cancel</button>
              <button onClick={handleSubmitReview} className="w-1/2 bg-blue-600 text-white py-2.5 rounded-xl text-xs font-bold">Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
