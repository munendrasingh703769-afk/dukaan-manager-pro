'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

function numToWords(num: number): string {
  const n = Math.round(num);
  if (n === 0) return 'Zero';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const conv = (x: number): string => {
    if (x < 20) return a[x];
    if (x < 100) return b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '');
    if (x < 1000) return a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + conv(x % 100) : '');
    if (x < 100000) return conv(Math.floor(x / 1000)) + ' Thousand' + (x % 1000 ? ' ' + conv(x % 1000) : '');
    if (x < 10000000) return conv(Math.floor(x / 100000)) + ' Lakh' + (x % 100000 ? ' ' + conv(x % 100000) : '');
    return conv(Math.floor(x / 10000000)) + ' Crore' + (x % 10000000 ? ' ' + conv(x % 10000000) : '');
  };
  return conv(n);
}

function InvoiceContent() {
  const supabase = createClient();
  const params = useSearchParams();
  const type = params.get('type') || (params.get('bookingId') ? 'booking' : 'order');
  const id = params.get('id') || params.get('bookingId') || params.get('orderId') || '';
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const resolvePartner = async (record: any, srv?: any) => {
    const candidateBizIds = [record?.provider_business_id, record?.business_id, srv?.business_id, record?.provider_id].filter(Boolean);
    let biz: any = null;
    for (const bid of candidateBizIds) {
      const res = await supabase.from("businesses").select("*").eq("id", bid).maybeSingle();
      if (res.data) { biz = res.data; break; }
    }
    const ownerIds = [biz?.owner_id, record?.provider_id, record?.seller_id, srv?.owner_id].filter(Boolean);
    if (!biz) {
      for (const oid of ownerIds) {
        const res = await supabase.from("businesses").select("*").eq("owner_id", oid).limit(1).maybeSingle();
        if (res.data) { biz = res.data; break; }
      }
    }
    let ownerProf: any = null;
    for (const oid of ownerIds) {
      const res = await supabase.from("profiles").select("full_name, phone, email, address, city, pincode").eq("id", oid).maybeSingle();
      if (res.data) { ownerProf = res.data; break; }
    }
    return { biz: biz || {}, ownerProf: ownerProf || {} };
  };

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: prof } = user ? await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle() : { data: null };

      if (type === 'booking') {
        const { data: b } = await supabase.from('service_bookings').select('*').eq('id', id).maybeSingle();
        if (b) {
          const { data: srv } = b.service_id ? await supabase.from('services').select('*').eq('id', b.service_id).maybeSingle() : { data: null };
          const { biz, ownerProf } = await resolvePartner(b, srv);
          const parts = Array.isArray(b.used_items) ? b.used_items : [];
          const partsSum = parts.reduce((s: number, p: any) => s + Number(p.price || 0) * Number(p.qty || 1), 0);
          const rawTotal = Number(b.total_amount ?? b.amount ?? b.price ?? srv?.price ?? 0);
          const srvOnly = parts.length > 0 && rawTotal >= partsSum ? rawTotal - partsSum : rawTotal;
          const gst = biz?.gstin ? Number(srv?.gst_percent || 0) : 0;
          const allRows = [
            { isService: true, name: srv?.name || b.service_name || b.title || 'Service Charge', mrp: Number(srv?.mrp ?? srv?.original_price ?? 0), itemSaved: Number(srv?.mrp ?? srv?.original_price ?? 0) > srvOnly ? Number(srv?.mrp ?? srv?.original_price ?? 0) - srvOnly : 0, hsn: srv?.hsn_code || '9987', rate: srvOnly, qty: 1, gst, taxAmt: srvOnly * (gst / 100), total: srvOnly * (1 + gst / 100) },
            ...parts.map((p: any) => {
              const r = Number(p.price || 0), q = Number(p.qty || 1), g = biz?.gstin ? Number(p.gst_percent || 0) : 0;
              return { name: p.name || 'Material / Part', hsn: p.hsn_code || '-', rate: r, qty: q, gst: g, taxAmt: r * q * (g / 100), total: r * q * (1 + g / 100) };
            })
          ];
          setData({
            invNo: `${biz?.invoice_prefix || 'INV-'}${String(b.id).slice(0, 6).toUpperCase()}`,
            date: new Date(b.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
            biz, ownerProf,
            cust: { ...(prof || {}), full_name: b.customer_name || prof?.full_name || 'Customer', phone: b.customer_phone || b.phone || prof?.phone || '', email: b.customer_email || prof?.email || '' },
            discount: Number(b.discount_amount ?? b.discount ?? 0), orderStatus: b.status || "pending", payStatus: b.payment_status || "unpaid", payMethod: b.payment_method || "", utr: b.utr_number || "",
            address: b.address || prof?.address || '',
            items: allRows
          });
        }
      } else {
        const { data: o } = await supabase.from('orders').select('*').eq('id', id).maybeSingle();
        if (o) {
          const { biz, ownerProf } = await resolvePartner(o);
          const { data: oi } = await supabase.from('order_items').select('*').eq('order_id', o.id);
          let rawItems: any[] = Array.isArray(oi) && oi.length > 0 ? oi : (Array.isArray(o.items) && o.items.length > 0 ? o.items : []);
          if (rawItems.length === 0) rawItems = [{ product_name: o.product_name || o.title || 'Purchased Item', price: o.total_amount ?? o.amount ?? 0, quantity: 1 }];
          setData({
            invNo: `${biz?.invoice_prefix || 'INV-'}${String(o.id).slice(0, 6).toUpperCase()}`,
            date: new Date(o.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
            biz, ownerProf,
            cust: { ...(prof || {}), full_name: o.customer_name || prof?.full_name || 'Customer', phone: o.customer_phone || o.phone || prof?.phone || '', email: o.customer_email || prof?.email || '' },
            discount: Number(o.discount_amount ?? o.discount ?? 0), orderStatus: o.status || "pending", payStatus: o.payment_status || "unpaid", payMethod: o.payment_method || "", utr: o.utr_number || "",
            address: o.shipping_address || prof?.address || '',
            items: rawItems.map((it: any) => {
              const rate = Number(it.price ?? it.unit_price ?? it.selling_price ?? 0), qty = Number(it.quantity ?? it.qty ?? 1);
              const gst = biz?.gstin ? Number(it.gst_percent ?? 0) : 0, mrp = Number(it.mrp ?? 0);
              const itemSaved = mrp > rate ? (mrp - rate) * qty : 0, base = rate * qty;
              return { name: it.product_name || it.name || 'Item', mrp, itemSaved, hsn: it.hsn_code || '-', rate, qty, gst, taxAmt: base * (gst / 100), total: base * (1 + gst / 100) };
            })
          });
        }
      }
      setLoading(false);
    };
    if (id) load(); else setLoading(false);
  }, [id, type]);
  if (loading) return <div className="p-10 text-center font-bold text-slate-600">Generating Tax Invoice...</div>;
  if (!data) return <div className="p-10 text-center text-red-600 font-bold">Invoice not found.</div>;

  const subTotal = data.items.reduce((s: number, x: any) => s + x.rate * x.qty, 0);
  const taxTotal = data.items.reduce((s: number, x: any) => s + (x.taxAmt || 0), 0);
  const itemSavingsTotal = data.items.reduce((s: number, x: any) => s + Number(x.itemSaved || 0), 0);
    const billDiscount = Number(data.discount || 0);
    const totalSaved = itemSavingsTotal + billDiscount;
    const isPaid = ["paid", "completed", "verified", "success"].includes(String(data.payStatus || "").toLowerCase());
    const isCompleted = isPaid || ["completed", "delivered"].includes(String(data.orderStatus || "").toLowerCase());
  const grandTotal = Math.max(0, subTotal + taxTotal - billDiscount);
  const partsQty = data.items.filter((x: any) => !x.isService).reduce((s: number, x: any) => s + x.qty, 0);
    const serviceCount = data.items.filter((x: any) => x.isService).length;

  const sellerName = (data.biz?.name && data.biz.name.trim().toLowerCase() !== 'testing') ? data.biz.name.trim() : (data.ownerProf?.full_name || 'Authorized Seller');
  const proprietorName = data.biz?.owner_name || data.biz?.proprietor_name || data.ownerProf?.full_name || '';
  const sellerPhone = data.biz?.phone || data.ownerProf?.phone || '';
  const sellerEmail = data.biz?.email || data.ownerProf?.email || '';
  const sellerAddr = [data.biz?.address, data.biz?.locality || data.biz?.area_locality, data.biz?.city || data.ownerProf?.city, data.biz?.state, data.biz?.pincode || data.ownerProf?.pincode].filter(Boolean).join(', ');
  const regNo = data.biz?.registration_number || data.biz?.udyam_number || data.biz?.license_number || '';
  const upiId = data.biz?.upi_id || '';
  const upiLink = upiId ? `upi://pay?pa=${upiId}&pn=${encodeURIComponent(sellerName)}&am=${grandTotal.toFixed(2)}&cu=INR` : '';

  return (
    <div className="min-h-screen bg-slate-100 pb-12 print:bg-white print:pb-0">
      <div className="max-w-3xl mx-auto p-3 flex justify-between items-center print:hidden">
        <Link href={type === 'booking' ? '/customer/bookings' : '/customer/orders'} className="text-xs font-bold bg-white px-3 py-2 rounded-xl shadow-sm">← Back</Link>
        <button onClick={() => window.print()} className="bg-[#0F172A] text-amber-400 border border-amber-400/40 text-xs font-black px-4 py-2 rounded-xl shadow">🖨️ Print / Save PDF</button>
      </div>

      <div className="max-w-3xl mx-auto bg-white shadow-md border border-slate-200 text-slate-900 print:shadow-none print:border-0 overflow-hidden">
        {/* NAVY BLUE & GOLD PARTNER HEADER */}
        <div className="bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0F172A] text-white p-5 border-b-4 border-amber-400 flex justify-between items-start gap-4">
          <div className="flex items-start gap-3.5 max-w-[70%]">
            {data.biz?.logo_url ? (
              <img src={data.biz.logo_url} alt={sellerName} className="w-14 h-14 rounded-xl object-cover bg-white p-0.5 border-2 border-amber-400 shrink-0" />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-amber-400 text-slate-950 font-black text-xl flex items-center justify-center shrink-0">{sellerName.charAt(0).toUpperCase()}</div>
            )}
            <div>
              <span className="inline-block bg-amber-400 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider mb-1">
                {!isCompleted ? 'ORDER ESTIMATE (NOT A TAX INVOICE)' : (data.biz?.gstin ? 'TAX INVOICE' : 'BILL OF SUPPLY')}
              </span>
              <h1 className="text-lg font-black tracking-tight text-white leading-snug">{sellerName}</h1>
              {proprietorName && proprietorName.trim().toLowerCase() !== sellerName.trim().toLowerCase() && <p className="text-[11px] text-amber-200 font-semibold">Prop./Owner: {proprietorName}</p>}
              {isCompleted && sellerAddr && <p className="text-[11px] text-blue-100 mt-0.5">{sellerAddr}</p>}
              <p className="text-[11px] text-blue-100 mt-0.5">
                {isCompleted && sellerPhone && <span>Ph: {sellerPhone}</span>}
                {sellerPhone && sellerEmail && <span> • </span>}
                {isCompleted && sellerEmail && <span>Email: {sellerEmail}</span>}
              </p>
              <div className="flex flex-wrap gap-3 mt-1 text-[10px] font-bold text-amber-300">
                {isCompleted && data.biz?.gstin && <span>GSTIN: {data.biz.gstin}</span>}
                {isCompleted && regNo && <span>Reg No: {regNo}</span>}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[9px] font-bold text-amber-300 uppercase tracking-widest">ORIGINAL FOR RECIPIENT</p>
            <div className="mt-2 bg-white/10 border border-amber-400/40 rounded-xl p-2 text-left text-[11px]">
              <p className="text-blue-200">Invoice #: <strong className="text-white">{data.invNo}</strong></p>
              <p className="text-blue-200 mt-0.5">Invoice Date: <strong className="text-white">{data.date}</strong></p>
              <p className="text-blue-200 mt-0.5">Due Date: <strong className="text-white">{data.date}</strong></p>
              <p className="mt-1"><span className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase ${isPaid ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}>{isPaid ? "✅ PAID" : "⏳ UNPAID"}</span></p>
              {data.biz?.state && <p className="text-blue-200 mt-0.5">State: <strong className="text-white">{data.biz.state}</strong></p>}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {/* CUSTOMER DETAILS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-slate-200 text-xs bg-slate-50 p-3.5 rounded-xl">
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase">Billed To (Customer Details)</p>
              <p className="font-black text-sm text-slate-900 mt-0.5">{data.cust?.full_name || 'Customer'}</p>
              {data.cust?.phone && <p className="text-slate-700 mt-0.5">Mobile: {data.cust.phone}</p>}
              {data.cust?.email && <p className="text-slate-700">Email: {data.cust.email}</p>}
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase">Billing & Delivery Address</p>
              <p className="font-semibold text-slate-800 mt-0.5">{data.address || 'Counter / Local Service'}</p>
            </div>
          </div>

          {/* ITEMS TABLE */}
          <div className="overflow-x-auto mt-4">
            <table className="w-full border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#0F172A] text-white text-left">
                  <th className="py-2 px-2">#</th>
                  <th className="py-2 px-2">Item / Service Description</th>
                  <th className="py-2 px-2 text-right">Rate</th>
                  <th className="py-2 px-2 text-right">Qty</th>
                  <th className="py-2 px-2 text-right">Taxable</th>
                  {data.biz?.gstin && <th className="py-2 px-2 text-right">GST</th>}
                  <th className="py-2 px-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.items.map((it: any, idx: number) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-2">{idx + 1}</td>
                    <td className="py-2.5 px-2">
                      <p className="font-bold text-slate-900">{it.name}</p>
                      {it.hsn && it.hsn !== '-' && <p className="text-[10px] text-slate-500">HSN/SAC: {it.hsn}</p>}
                    </td>
                    <td className="py-2.5 px-2 text-right">{it.mrp > it.rate && <span className="block text-[9px] line-through text-slate-400">₹{it.mrp.toFixed(2)}</span>}₹{it.rate.toFixed(2)}</td>
                    <td className="py-2.5 px-2 text-right">{it.isService ? <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">Service</span> : it.qty}</td>
                    <td className="py-2.5 px-2 text-right">₹{(it.rate * it.qty).toFixed(2)}</td>
                    {data.biz?.gstin && <td className="py-2.5 px-2 text-right">₹{(it.taxAmt || 0).toFixed(2)} ({it.gst}%)</td>}
                    <td className="py-2.5 px-2 text-right font-bold">₹{it.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* DETAILED TAX & TOTAL SUMMARY */}
          <div className="border-t-2 border-[#0F172A] mt-3 pt-3 flex justify-end">
            <div className="w-72 space-y-1.5 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex justify-between text-slate-700"><span>Taxable Total Amount:</span><strong>₹{subTotal.toFixed(2)}</strong></div>
              <div className="flex justify-between text-slate-700"><span>CGST {data.biz?.gstin ? "" : "(N/A)"}:</span><strong>₹{(taxTotal / 2).toFixed(2)}</strong></div>
              <div className="flex justify-between text-slate-700"><span>SGST {data.biz?.gstin ? "" : "(N/A)"}:</span><strong>₹{(taxTotal / 2).toFixed(2)}</strong></div>
              <div className="flex justify-between text-slate-800 border-t border-slate-300 pt-1"><span>Total GST Amount:</span><strong>₹{taxTotal.toFixed(2)}</strong></div>
              {itemSavingsTotal > 0 && <div className="flex justify-between text-emerald-700"><span>Item / MRP Discount:</span><strong>-₹{itemSavingsTotal.toFixed(2)}</strong></div>}
            <div className="flex justify-between text-emerald-700"><span>Discount Applied:</span><strong>-₹{billDiscount.toFixed(2)}</strong></div>
            {totalSaved > 0 && <div className="bg-emerald-100 text-emerald-900 text-[11px] font-black px-2.5 py-1 rounded-lg text-center">🎉 Total Customer Savings: ₹{totalSaved.toFixed(2)}</div>}
              <div className="flex justify-between text-sm font-black bg-[#0F172A] text-amber-400 px-3 py-2 rounded-lg mt-1">
                <span>Grand Total Amount:</span><span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="border-y border-slate-200 py-2 my-3 flex justify-between text-[10px] text-slate-700">
            <span>{serviceCount > 0 ? `Service: ${serviceCount} • Parts/Items Qty: ${partsQty}` : `Total Items / Qty: ${data.items.length} / ${partsQty}`}</span>
            <span>Amount in words: <strong>INR {numToWords(grandTotal)} Only.</strong></span>
          </div>

          {!isCompleted ? (
            <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300 text-center space-y-1">
              <p className="text-xs font-black text-amber-900">🔒 Official Tax Invoice Locked (Order / Service Not Completed Yet)</p>
              <p className="text-[11px] text-amber-800">Partner GSTIN, Bank Details, UPI QR aur Authorized Signature tabhi unlock honge jab aapka order deliver ya service complete ho jayegi.</p>
            </div>
          ) : (
          <>
          {/* PARTNER PAYMENT DETAILS & SIGNATURE */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-[11px] items-start">
            <div>
              {upiId ? (
                <>
                  <p className="font-black text-slate-800 mb-1">Pay Partner via UPI:</p>
                  <img src={`https://qrserver.com{encodeURIComponent(upiLink)}`} alt="Partner UPI QR" className="w-24 h-24 border rounded-lg p-1" />
                  <p className="text-[10px] font-bold text-blue-700 mt-1 break-all">UPI: {upiId}</p>
                </>
              ) : (
                <p className="text-slate-600"><strong className="text-slate-800">Payment Status:</strong> <span className={isPaid ? "text-emerald-700 font-black" : "text-red-600 font-black"}>{isPaid ? "PAID" : "UNPAID / DUE"}</span>{data.utr && <span className="block text-[10px] text-slate-500 mt-0.5">Ref / UTR: {data.utr}</span>}</p>
              )}
            </div>
            <div>
              {data.biz?.bank_name && (
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-0.5">
                  <p className="font-black text-slate-800">Partner Bank Details:</p>
                  <p>Bank: <strong>{data.biz.bank_name}</strong></p>
                  {data.biz.bank_account && <p>A/c No: <strong>{data.biz.bank_account}</strong></p>}
                  {data.biz.ifsc_code && <p>IFSC: <strong>{data.biz.ifsc_code}</strong></p>}
                  {data.biz.bank_branch && <p>Branch: <strong>{data.biz.bank_branch}</strong></p>}
                </div>
              )}
            </div>
            <div className="text-right flex flex-col items-end justify-between min-h-[96px]">
              <p className="text-[10px] font-bold text-slate-700">For <strong>{sellerName}</strong></p>
              {data.biz?.signature_url ? (
                <img src={data.biz.signature_url} alt="Authorized Signature" className="h-12 object-contain my-1" />
              ) : (
                <div className="h-10" />
              )}
              <p className="text-[10px] font-black text-slate-800 border-t border-slate-400 pt-1 px-2">Authorized Signatory</p>
            </div>
          </div>

          <div className="mt-4 pt-2.5 border-t border-slate-200 text-[10px] text-slate-600 space-y-1">
            <p className="font-black text-slate-800 uppercase tracking-wide">Terms & Conditions (Legal Declaration):</p>
            {data.biz?.terms && <p className="whitespace-pre-line text-slate-700">{data.biz.terms}</p>}
            <ol className="list-decimal pl-4 space-y-0.5 text-slate-600">
              <li>Goods or services once sold/delivered will be governed by the Seller's return, warranty, and service policy.</li>
              <li>Please verify the items, quantity, and amount at the time of delivery/completion.</li>
              <li>All disputes are subject to the local jurisdiction of the Seller's registered business address ({data.biz?.city || data.ownerProf?.city || "Local Court"}).</li>
              <li>This is a computer-generated invoice issued directly by <strong>{sellerName}</strong>.</li>
            </ol>
          </div>

          </>
          )}
          {/* SMALL TECHNOLOGY PLATFORM FOOTER ONLY */}
          <div className="mt-5 pt-2.5 border-t border-slate-200 text-center text-[10px] text-slate-400">
            Powered by VyapaarSetu | www.vyapaarsetu.online
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomerInvoicePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center font-bold">Loading Invoice...</div>}>
      <InvoiceContent />
    </Suspense>
  );
}
