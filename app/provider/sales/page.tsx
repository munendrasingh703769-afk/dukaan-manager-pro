'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getCurrentBusinessId } from '@/lib/business'
import QRCode from 'qrcode'

type LineItem = {
  uid: string;
  product_id?: string | null;
  name: string;
  description: string;
  hsn: string;
  qty: number;
  unitLabel: string;
  price: number;
  discount: number;
  gst: number;
  isService: boolean;
};

export default function ProviderProfessionalBillingPage() {
  const supabase = createClient();
  const activeId = getCurrentBusinessId();

  const [biz, setBiz] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [salesList, setSalesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Active Screen: 'create' | 'history' | 'reports' | 'preview'
  const [activeView, setActiveView] = useState<'create' | 'history' | 'reports' | 'preview'>('create');
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);

  // 3 Invoice Types: 'normal' | 'gst' | 'service'
  const [invoiceType, setInvoiceType] = useState<'normal' | 'gst' | 'service'>('service');
  const [taxInclusive, setTaxInclusive] = useState(false);
  const [placeOfSupply, setPlaceOfSupply] = useState('Uttar Pradesh');

  // Customer Details
  const [selectedCustId, setSelectedCustId] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custGstin, setCustGstin] = useState('');
  const [custEmail, setCustEmail] = useState('');

  // Line Items
  const [cart, setCart] = useState<LineItem[]>([]);
  const [customItem, setCustomItem] = useState({ name: '', description: '', hsn: '', qty: '1', unitLabel: 'Nos', price: '', discount: '0', gst: '0' });

  // Payment Management
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Bank Transfer' | 'Other'>('Cash');
  const [paymentStatus, setPaymentStatus] = useState<'Paid' | 'Unpaid' | 'Partial Payment'>('Paid');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [notes, setNotes] = useState('');

  // History Search & Preview
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [previewInv, setPreviewInv] = useState<any>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const loadAll = async () => {
    if (!activeId) { setLoading(false); return; }
    setLoading(true);
    const [{ data: b }, { data: p }, { data: s }, { data: c }, { data: invs }] = await Promise.all([
      supabase.from('businesses').select('*').eq('id', activeId).single(),
      supabase.from('products').select('*').eq('business_id', activeId).order('name'),
      supabase.from('services').select('*').eq('business_id', activeId).order('name'),
      supabase.from('customers').select('*').eq('business_id', activeId).order('name'),
      supabase.from('sales').select('*, sale_items(*)').eq('business_id', activeId).order('created_at', { ascending: false })
    ]);
    if (b) {
      setBiz(b);
      if (b.state) setPlaceOfSupply(b.state);
      const isReg = b.gst_type === 'Registered' && Boolean(b.gst_number);
      setInvoiceType(isReg ? 'gst' : (b.business_type === 'Service Provider' ? 'service' : 'normal'));
    }
    setProducts(p || []);
    setServices(s || []);
    setCustomers(c || []);
    setSalesList(invs || []);
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, [activeId]);

  const generateNextInvoiceNo = () => {
    const prefix = (biz?.invoice_prefix || 'VS').toUpperCase();
    const year = new Date().getFullYear();
    const pattern = `${prefix}-${year}-`;
    let maxSeq = 0;
    salesList.forEach((s) => {
      const no = String(s.invoice_no || '');
      if (no.startsWith(pattern)) {
        const num = parseInt(no.replace(pattern, ''), 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
      }
    });
    return `${pattern}${String(maxSeq + 1).padStart(3, '0')}`;
  };

  const isGstActive = invoiceType === 'gst' || (invoiceType === 'service' && biz?.gst_type === 'Registered' && Boolean(biz?.gst_number) && cart.some(i => i.gst > 0));
  const isInterState = useMemo(() => {
    const bState = (biz?.state || '').trim().toLowerCase();
    const sState = (placeOfSupply || '').trim().toLowerCase();
    return Boolean(bState && sState && bState !== sState);
  }, [biz?.state, placeOfSupply]);

  const totals = useMemo(() => {
    let subTotal = 0, totalDiscount = 0, taxableTotal = 0, cgst = 0, sgst = 0, igst = 0;
    const computedItems = cart.map((it) => {
      const gross = it.price * it.qty;
      const disc = Math.min(gross, Math.max(0, it.discount));
      const net = gross - disc;
      const rate = isGstActive ? (Number(it.gst) || 0) : 0;
      let txAmt = net, itemTax = 0;
      if (rate > 0) {
        if (taxInclusive) {
          txAmt = net / (1 + rate / 100);
          itemTax = net - txAmt;
        } else {
          txAmt = net;
          itemTax = (txAmt * rate) / 100;
        }
      }
      const lineTotal = txAmt + itemTax;
      subTotal += gross;
      totalDiscount += disc;
      taxableTotal += txAmt;
      if (isInterState) igst += itemTax;
      else { cgst += itemTax / 2; sgst += itemTax / 2; }
      return { ...it, taxable: txAmt, itemTax, lineTotal };
    });
    const exactGrand = taxableTotal + cgst + sgst + igst;
    const roundedGrand = Math.round(exactGrand);
    const roundOff = roundedGrand - exactGrand;
    const paid = paymentStatus === 'Paid' ? roundedGrand : paymentStatus === 'Unpaid' ? 0 : Math.min(roundedGrand, Math.max(0, Number(paidAmountInput) || 0));
    const due = Math.max(0, roundedGrand - paid);
    return { computedItems, subTotal, totalDiscount, taxableTotal, cgst, sgst, igst, totalGst: cgst + sgst + igst, exactGrand, roundedGrand, roundOff, paid, due };
  }, [cart, isGstActive, taxInclusive, isInterState, paymentStatus, paidAmountInput]);

  const handleSelectCustomer = (cid: string) => {
    setSelectedCustId(cid);
    const found = customers.find((c) => c.id === cid);
    if (found) {
      setCustName(found.name || '');
      setCustPhone(found.phone || '');
      setCustAddress(found.address || '');
      setCustGstin(found.gst_number || '');
      setCustEmail(found.email || '');
      if (found.state) setPlaceOfSupply(found.state);
    }
  };

  const handleAddCustomItem = () => {
    if (!customItem.name.trim() || !customItem.price) return alert("Item/Service name aur rate daalein");
    const isSrv = invoiceType === 'service';
    setCart([...cart, {
      uid: 'ITM-' + Date.now(),
      product_id: null,
      name: customItem.name.trim(),
      description: customItem.description.trim(),
      hsn: customItem.hsn.trim(),
      qty: Math.max(0.5, Number(customItem.qty) || 1),
      unitLabel: isSrv ? (customItem.unitLabel || 'Job') : (customItem.unitLabel || 'Nos'),
      price: Math.max(0, Number(customItem.price) || 0),
      discount: Math.max(0, Number(customItem.discount) || 0),
      gst: isGstActive ? (Number(customItem.gst) || 0) : 0,
      isService: isSrv
    }]);
    setCustomItem({ name: '', description: '', hsn: '', qty: '1', unitLabel: isSrv ? 'Job' : 'Nos', price: '', discount: '0', gst: isGstActive ? '18' : '0' });
  };

  const resetForm = () => {
    setEditingDraftId(null); setCart([]); setCustName(''); setCustPhone(''); setCustAddress(''); setCustGstin(''); setCustEmail('');
    setSelectedCustId(''); setPaymentStatus('Paid'); setPaidAmountInput(''); setDueDate(''); setUtrNumber(''); setNotes('');
  };

  const openInvoicePreview = async (saleObj: any) => {
    const upi = (biz?.upi_id || '').trim();
    const due = Number(saleObj.due_amount || 0);
    if (upi && due > 0) {
      try {
        const upiUrl = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(biz?.name || 'Partner')}&am=${due.toFixed(2)}&cu=INR`;
        setQrDataUrl(await QRCode.toDataURL(upiUrl));
      } catch { setQrDataUrl(''); }
    } else setQrDataUrl('');
    setPreviewInv(saleObj);
    setActiveView('preview');
  };

  const handleSaveInvoice = async (mode: 'finalized' | 'draft') => {
    if (!activeId) return alert("Business login required");
    if (!custName.trim()) return alert("Customer Name zaroori hai");
    if (cart.length === 0) return alert("Kam se kam 1 item ya service add karein");
    if (invoiceType === 'gst' && (!biz?.gst_number || biz?.gst_type !== 'Registered')) {
      return alert("GST Tax Invoice ke liye pehle Profile me GST Registered aur 15-digit GSTIN save karein (ya Normal/Non-GST Invoice chunein).");
    }
    setSaving(true);
    try {
      let customerId = selectedCustId || null;
      if (!customerId && custName.trim()) {
        const { data: newC } = await supabase.from('customers').insert([{
          business_id: activeId, name: custName.trim(), phone: custPhone.trim(), address: custAddress.trim(),
          gst_number: custGstin.trim().toUpperCase(), email: custEmail.trim(), state: placeOfSupply
        }]).select().single();
        if (newC) customerId = newC.id;
      }

      const existingSale = editingDraftId ? salesList.find((s) => s.id === editingDraftId) : null;
      const invNo = existingSale?.invoice_no || generateNextInvoiceNo();
      const payload: any = {
        business_id: activeId, customer_id: customerId, invoice_no: invNo,
        sale_date: new Date().toISOString().split('T')[0],
        invoice_type: invoiceType, status: mode,
        customer_name: custName.trim(), customer_phone: custPhone.trim(),
        customer_address: custAddress.trim(), customer_gstin: custGstin.trim().toUpperCase(), customer_email: custEmail.trim(),
        place_of_supply: placeOfSupply,
        subtotal: totals.subTotal, discount: totals.totalDiscount, taxable_amount: totals.taxableTotal,
        cgst_amount: totals.cgst, sgst_amount: totals.sgst, igst_amount: totals.igst, total_gst: totals.totalGst,
        rounding_amount: totals.roundOff, rounded_total: totals.roundedGrand, total_amount: totals.roundedGrand,
        paid_amount: totals.paid, due_amount: totals.due,
        payment_method: `${paymentMode} (${paymentStatus})`,
        cash_amount: paymentMode === 'Cash' ? totals.paid : 0,
        online_amount: paymentMode !== 'Cash' ? totals.paid : 0,
        due_date: totals.due > 0 && dueDate ? dueDate : null,
        utr_number: utrNumber.trim() || null,
        notes: notes.trim() || null
      };

      let savedSale: any = null;
      if (editingDraftId) {
        const { data, error } = await supabase.from('sales').update(payload).eq('id', editingDraftId).select().single();
        if (error) throw error;
        savedSale = data;
        await supabase.from('sale_items').delete().eq('sale_id', editingDraftId);
      } else {
        const { data, error } = await supabase.from('sales').insert([payload]).select().single();
        if (error) throw error;
        savedSale = data;
      }

      const itemRows = totals.computedItems.map((x) => ({
        sale_id: savedSale.id, product_id: x.product_id || null,
        product_name: x.name, item_description: x.description || null,
        hsn_code: x.hsn || null, qty: x.qty, unit: x.unitLabel,
        price: x.price, discount: x.discount, taxable_amount: x.taxable,
        gst_percent: isGstActive ? x.gst : 0,
        cgst_amount: isInterState ? 0 : x.itemTax / 2,
        sgst_amount: isInterState ? 0 : x.itemTax / 2,
        igst_amount: isInterState ? x.itemTax : 0,
        line_total: x.lineTotal
      }));
      const { data: insertedItems } = await supabase.from('sale_items').insert(itemRows).select();

      if (mode === 'finalized') {
        for (const it of totals.computedItems) {
          if (it.product_id) {
            const prod = products.find((p) => p.id === it.product_id);
            if (prod) {
              const curStk = Number(prod.stock ?? prod.stock_qty ?? 0);
              const nextStk = Math.max(0, curStk - Number(it.qty || 0));
              await supabase.from('products').update({ stock: nextStk, stock_qty: nextStk }).eq('id', it.product_id);
            }
          }
        }
      }

      await loadAll();
      resetForm();
      if (mode === 'finalized') {
        await openInvoicePreview({ ...savedSale, sale_items: insertedItems || itemRows });
      } else {
        alert(`Draft ${invNo} save ho gaya!`);
        setActiveView('history');
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEditDraft = (sale: any) => {
    if (sale.status !== 'draft') return alert("Finalized invoice overwrite nahi ho sakta. Naya bill banayein ya cancel karein.");
    setEditingDraftId(sale.id);
    setInvoiceType((sale.invoice_type as any) || 'normal');
    setCustName(sale.customer_name || ''); setCustPhone(sale.customer_phone || '');
    setCustAddress(sale.customer_address || ''); setCustGstin(sale.customer_gstin || ''); setCustEmail(sale.customer_email || '');
    setPlaceOfSupply(sale.place_of_supply || biz?.state || 'Uttar Pradesh');
    setNotes(sale.notes || ''); setUtrNumber(sale.utr_number || ''); setDueDate(sale.due_date || '');
    const mapped: LineItem[] = (sale.sale_items || []).map((it: any, i: number) => ({
      uid: 'ED-' + i + '-' + Date.now(), product_id: it.product_id, name: it.product_name,
      description: it.item_description || '', hsn: it.hsn_code || '',
      qty: Number(it.qty || 1), unitLabel: it.unit || 'Nos',
      price: Number(it.price || 0), discount: Number(it.discount || 0),
      gst: Number(it.gst_percent || 0), isService: sale.invoice_type === 'service' || !it.product_id
    }));
    setCart(mapped);
    setActiveView('create');
  };

  const handleCancelInvoice = async (sale: any) => {
    const reason = prompt(`Invoice ${sale.invoice_no} cancel karne ka karan likhein:`);
    if (!reason || !reason.trim()) return;
    await supabase.from('sales').update({ status: 'cancelled', cancel_reason: reason.trim() }).eq('id', sale.id);
    if (sale.status === 'finalized' || !sale.status) {
      for (const it of (sale.sale_items || [])) {
        if (it.product_id) {
          const prod = products.find((p) => p.id === it.product_id);
          if (prod) {
            const curStk = Number(prod.stock ?? prod.stock_qty ?? 0);
            const nextStk = curStk + Number(it.qty || 0);
            await supabase.from('products').update({ stock: nextStk, stock_qty: nextStk }).eq('id', it.product_id);
          }
        }
      }
    }
    await loadAll();
    if (previewInv?.id === sale.id) setPreviewInv({ ...previewInv, status: 'cancelled', cancel_reason: reason.trim() });
    alert(`Invoice ${sale.invoice_no} cancelled record save ho gaya.`);
  };

  const filteredHistory = salesList.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    const matchText = !q || String(s.invoice_no || '').toLowerCase().includes(q) || String(s.customer_name || '').toLowerCase().includes(q) || String(s.customer_phone || '').includes(q);
    const matchDate = !searchDate || String(s.sale_date || '').startsWith(searchDate);
    return matchText && matchDate;
  });

  const reportStats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const monthStr = todayStr.slice(0, 7);
    const yearStr = todayStr.slice(0, 4);
    const valid = salesList.filter((s) => s.status === 'finalized' || !s.status);
    const calc = (arr: any[]) => ({
      count: arr.length,
      total: arr.reduce((a, b) => a + Number(b.total_amount || 0), 0),
      paid: arr.reduce((a, b) => a + Number(b.paid_amount || 0), 0),
      due: arr.reduce((a, b) => a + Number(b.due_amount || 0), 0),
    });
    return {
      daily: calc(valid.filter((s) => String(s.sale_date || '').startsWith(todayStr))),
      monthly: calc(valid.filter((s) => String(s.sale_date || '').startsWith(monthStr))),
      yearly: calc(valid.filter((s) => String(s.sale_date || '').startsWith(yearStr))),
    };
  }, [salesList]);

  if (loading) return <div className="p-10 text-center font-bold text-indigo-700">Loading Billing System...</div>;

  return (
    <div className="max-w-4xl mx-auto pb-24 space-y-4">
      <div className="print:hidden bg-white p-3 rounded-2xl border shadow-sm flex flex-wrap justify-between items-center gap-2">
        <div>
          <h1 className="text-base font-black text-slate-900">{biz?.name || 'Partner Billing'}</h1>
          <p className="text-[11px] text-slate-500">Next Invoice: <b>{generateNextInvoiceNo()}</b> • {biz?.gst_type === 'Registered' ? `GSTIN: ${biz?.gst_number}` : 'Non-GST Mode'}</p>
        </div>
        <div className="flex gap-1.5">
          {[
            { id: 'create', label: editingDraftId ? '✏️ Edit Draft' : '+ New Bill' },
            { id: 'history', label: `History (${salesList.length})` },
            { id: 'reports', label: '📊 Reports' },
          ].map((t) => (
            <button key={t.id} onClick={() => setActiveView(t.id as any)} className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${activeView === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeView === 'create' && (
        <div className="space-y-3">
          <div className="bg-white p-3.5 rounded-2xl border shadow-sm space-y-2">
            <p className="text-[11px] font-extrabold text-slate-500 uppercase">1. Select Invoice Type</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'normal', title: 'Normal Bill', sub: 'Non-GST Shop' },
                { id: 'gst', title: 'GST Tax Invoice', sub: 'CGST/SGST/IGST' },
                { id: 'service', title: 'Service Invoice', sub: 'Repair / Work' },
              ].map((tp) => (
                <button key={tp.id} type="button" onClick={() => { setInvoiceType(tp.id as any); setCustomItem((c) => ({ ...c, unitLabel: tp.id === 'service' ? 'Job' : 'Nos', gst: tp.id === 'gst' ? '18' : '0' })); }} className={`p-2.5 rounded-xl border text-left ${invoiceType === tp.id ? 'bg-indigo-600 text-white border-indigo-600 shadow' : 'bg-slate-50 text-slate-800'}`}>
                  <p className="text-xs font-black">{tp.title}</p>
                  <p className={`text-[10px] ${invoiceType === tp.id ? 'text-indigo-200' : 'text-slate-500'}`}>{tp.sub}</p>
                </button>
              ))}
            </div>
            {isGstActive && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <label className="flex items-center gap-1.5 font-bold text-slate-700"><input type="checkbox" checked={taxInclusive} onChange={(e) => setTaxInclusive(e.target.checked)} /> Tax-Inclusive Rate</label>
                <div className="flex items-center gap-1.5"><span className="text-[11px] font-bold text-slate-500">Place of Supply:</span><input type="text" value={placeOfSupply} onChange={(e) => setPlaceOfSupply(e.target.value)} className="px-2 py-1 border rounded-lg text-xs font-bold w-32" /></div>
              </div>
            )}
          </div>

          <div className="bg-white p-3.5 rounded-2xl border shadow-sm space-y-2">
            <div className="flex justify-between items-center">
              <p className="text-[11px] font-extrabold text-slate-500 uppercase">2. Customer Details</p>
              {customers.length > 0 && (
                <select value={selectedCustId} onChange={(e) => handleSelectCustomer(e.target.value)} className="px-2 py-1 border rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 max-w-[170px]">
                  <option value="">Existing Customer</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input type="text" placeholder="Customer Name *" value={custName} onChange={(e) => setCustName(e.target.value)} className="p-2.5 border rounded-xl text-xs font-bold" />
              <input type="tel" placeholder="Mobile Number" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} className="p-2.5 border rounded-xl text-xs font-bold" />
              <input type="text" placeholder="Customer Address" value={custAddress} onChange={(e) => setCustAddress(e.target.value)} className="p-2.5 border rounded-xl text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="GSTIN (Opt)" value={custGstin} onChange={(e) => setCustGstin(e.target.value.toUpperCase())} className="p-2.5 border rounded-xl text-xs uppercase" />
                <input type="email" placeholder="Email (Opt)" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} className="p-2.5 border rounded-xl text-xs" />
              </div>
            </div>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border shadow-sm space-y-2.5">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <p className="text-[11px] font-extrabold text-slate-500 uppercase">3. Add {invoiceType === 'service' ? 'Services / Labour' : 'Items / Services'}</p>
              <div className="flex gap-1.5">
                {services.length > 0 && (
                  <select onChange={(e) => {
                    const s = services.find((x) => x.id === e.target.value);
                    if (s) setCart([...cart, { uid: 'SRV-' + Date.now(), product_id: null, name: s.name, description: s.description || '', hsn: s.hsn_code || '', qty: 1, unitLabel: 'Job', price: Number(s.price || 0), discount: 0, gst: isGstActive ? 18 : 0, isService: true }]);
                    e.target.value = '';
                  }} className="px-2 py-1 border rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-800">
                    <option value="">+ Quick Service</option>
                    {services.map((s) => <option key={s.id} value={s.id}>{s.name} (₹{s.price})</option>)}
                  </select>
                )}
                {products.length > 0 && (
                  <select onChange={(e) => {
                    const p = products.find((x) => x.id === e.target.value);
                    if (p) {
                      const sell = Number(p.selling_price || 0);
                      const mrpVal = Number(p.mrp || 0);
                      const hasMrpDisc = mrpVal > sell && sell > 0;
                      setCart([...cart, {
                        uid: 'PRD-' + Date.now(),
                        product_id: p.id,
                        name: p.name,
                        description: hasMrpDisc ? `MRP: ₹${mrpVal}` : '',
                        hsn: p.hsn_code || '',
                        qty: 1,
                        unitLabel: p.unit || 'Nos',
                        price: hasMrpDisc ? mrpVal : sell,
                        discount: hasMrpDisc ? (mrpVal - sell) : 0,
                        gst: isGstActive ? Number(p.gst_percent || p.tax_percentage || 0) : 0,
                        isService: false
                      }]);
                    }
                    e.target.value = '';
                  }} className="px-2 py-1 border rounded-lg text-[11px] font-bold bg-blue-50 text-blue-800">
                    <option value="">+ Quick Product</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.selling_price})</option>)}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-slate-50 p-2.5 rounded-xl border">
              <input type="text" placeholder={invoiceType === 'service' ? 'Service Name *' : 'Item Name *'} value={customItem.name} onChange={(e) => setCustomItem({ ...customItem, name: e.target.value })} className="col-span-2 p-2 border rounded-lg text-xs font-bold bg-white" />
              <input type="text" placeholder="Description (Opt)" value={customItem.description} onChange={(e) => setCustomItem({ ...customItem, description: e.target.value })} className="col-span-2 p-2 border rounded-lg text-xs bg-white" />
              <input type="text" placeholder="HSN/SAC (Opt)" value={customItem.hsn} onChange={(e) => setCustomItem({ ...customItem, hsn: e.target.value })} className="p-2 border rounded-lg text-xs bg-white" />
              <input type="number" placeholder="Rate ₹ *" value={customItem.price} onChange={(e) => setCustomItem({ ...customItem, price: e.target.value })} className="p-2 border rounded-lg text-xs font-bold bg-white" />
              <input type="number" placeholder={invoiceType === 'service' ? 'Qty / Hrs' : 'Qty'} value={customItem.qty} onChange={(e) => setCustomItem({ ...customItem, qty: e.target.value })} className="p-2 border rounded-lg text-xs bg-white" />
              <input type="number" placeholder="Discount ₹" value={customItem.discount} onChange={(e) => setCustomItem({ ...customItem, discount: e.target.value })} className="p-2 border rounded-lg text-xs bg-white" />
              {isGstActive && (
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    list="gst-rates-list"
                    placeholder="GST %"
                    value={customItem.gst}
                    onChange={(e) => setCustomItem({ ...customItem, gst: e.target.value })}
                    className="w-full p-2 border rounded-lg text-xs font-bold bg-white"
                  />
                  <datalist id="gst-rates-list">
                    {[0, 0.25, 1, 1.5, 2, 2.5, 3, 5, 12, 18, 28].map((r) => (
                      <option key={r} value={r}>{r}% GST</option>
                    ))}
                  </datalist>
                </div>
              )}
              <button type="button" onClick={handleAddCustomItem} className="col-span-2 sm:col-span-2 bg-indigo-600 text-white rounded-lg text-xs font-black py-2">+ Add Line</button>
            </div>

            {cart.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {totals.computedItems.map((it) => (
                  <div key={it.uid} className="flex justify-between items-center p-2.5 bg-slate-50 rounded-xl border text-xs">
                    <div>
                      <p className="font-extrabold text-slate-800">{it.name} {it.isService && <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">Service</span>}</p>
                      {it.description && <p className="text-[10px] text-slate-500">{it.description}</p>}
                      <p className="text-[10px] text-slate-500">{it.qty} {it.unitLabel} × ₹{it.price} {it.discount > 0 ? `- Disc ₹${it.discount}` : ''} {isGstActive ? `+ GST ${it.gst}%` : ''}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-slate-900">₹{it.lineTotal.toFixed(2)}</span>
                      <button type="button" onClick={() => setCart(cart.filter((x) => x.uid !== it.uid))} className="text-rose-600 font-black px-2 py-1 bg-rose-50 rounded-lg">✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white p-3.5 rounded-2xl border shadow-sm space-y-3">
            <p className="text-[11px] font-extrabold text-slate-500 uppercase">4. Payment & Round Off Summary</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500">Payment Mode</label>
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as any)} className="w-full p-2 border rounded-xl text-xs font-bold bg-white">
                  {['Cash', 'UPI', 'Bank Transfer', 'Other'].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500">Payment Status</label>
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as any)} className="w-full p-2 border rounded-xl text-xs font-bold bg-white">
                  {['Paid', 'Partial Payment', 'Unpaid'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              {paymentStatus === 'Partial Payment' && (
                <div>
                  <label className="text-[10px] font-bold text-slate-500">Advance / Paid ₹</label>
                  <input type="number" value={paidAmountInput} onChange={(e) => setPaidAmountInput(e.target.value)} className="w-full p-2 border rounded-xl text-xs font-bold" />
                </div>
              )}
              {totals.due > 0 && (
                <div>
                  <label className="text-[10px] font-bold text-slate-500">Due Date</label>
                  <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full p-2 border rounded-xl text-xs" />
                </div>
              )}
              {paymentMode !== 'Cash' && (
                <div>
                  <label className="text-[10px] font-bold text-slate-500">UTR / Ref No (Opt)</label>
                  <input type="text" value={utrNumber} onChange={(e) => setUtrNumber(e.target.value)} className="w-full p-2 border rounded-xl text-xs" />
                </div>
              )}
            </div>
            <input type="text" placeholder="Invoice Notes / Remarks (Optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-2.5 border rounded-xl text-xs" />

            <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex justify-between items-center">
              <div className="text-xs space-y-0.5">
                <p className="text-slate-300">Subtotal: ₹{totals.subTotal.toFixed(2)} {totals.totalDiscount > 0 ? `| Disc: -₹${totals.totalDiscount.toFixed(2)}` : ''}</p>
                {isGstActive && <p className="text-indigo-300">{isInterState ? `IGST: ₹${totals.igst.toFixed(2)}` : `CGST: ₹${totals.cgst.toFixed(2)} + SGST: ₹${totals.sgst.toFixed(2)}`}</p>}
                {isGstActive && <p className="text-amber-300 font-bold">Total GST: ₹{totals.totalGst.toFixed(2)} | Total (Taxable + GST): ₹{totals.exactGrand.toFixed(2)}</p>}
                <p className="text-slate-300">Round Off: {totals.roundOff >= 0 ? `+₹${totals.roundOff.toFixed(2)}` : `-₹${Math.abs(totals.roundOff).toFixed(2)}`}</p>
                <p className="font-bold text-emerald-300">Paid: ₹{totals.paid.toFixed(2)} • Due: ₹{totals.due.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase text-slate-400 font-bold">Grand Total</p>
                <p className="text-xl font-black">₹{totals.roundedGrand.toFixed(2)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => handleSaveInvoice('draft')} disabled={saving} className="py-3 bg-slate-100 text-slate-800 rounded-xl font-extrabold text-xs border">💾 Save Draft</button>
              <button type="button" onClick={() => handleSaveInvoice('finalized')} disabled={saving} className="py-3 bg-emerald-600 text-white rounded-xl font-black text-xs shadow-lg">{saving ? 'Generating...' : '✓ Finalize & Generate Bill'}</button>
            </div>
          </div>
        </div>
      )}

      {activeView === 'history' && (
        <div className="bg-white p-3.5 rounded-2xl border shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input type="text" placeholder="Search Invoice No / Customer..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="sm:col-span-2 p-2.5 border rounded-xl text-xs font-bold" />
            <input type="date" value={searchDate} onChange={(e) => setSearchDate(e.target.value)} className="p-2.5 border rounded-xl text-xs" />
          </div>
          {filteredHistory.length === 0 ? <p className="text-center text-xs text-slate-500 py-8">Koi invoice nahi mila.</p> : (
            <div className="space-y-2">
              {filteredHistory.map((s) => (
                <div key={s.id} className="p-3 bg-slate-50 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-slate-900">{s.invoice_no}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${s.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : s.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-700'}`}>
                        {s.status || 'finalized'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{s.customer_name || 'Walk-in'} • {s.sale_date}</p>
                    <p className="text-[11px] font-bold text-slate-800">Total: ₹{Number(s.total_amount || 0).toFixed(2)} | Paid: ₹{Number(s.paid_amount || 0).toFixed(2)} | Due: ₹{Number(s.due_amount || 0).toFixed(2)}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button onClick={() => openInvoicePreview(s)} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold text-[11px]">View / Print</button>
                    {s.status === 'draft' && <button onClick={() => handleEditDraft(s)} className="px-3 py-1.5 bg-amber-500 text-white rounded-lg font-bold text-[11px]">Edit</button>}
                    {s.status !== 'cancelled' && <button onClick={() => handleCancelInvoice(s)} className="px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg font-bold text-[11px]">Cancel</button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeView === 'reports' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { title: 'Today (Daily Sales)', data: reportStats.daily, color: 'border-indigo-200 bg-indigo-50/40' },
            { title: 'This Month (Monthly)', data: reportStats.monthly, color: 'border-emerald-200 bg-emerald-50/40' },
            { title: 'This Year (Yearly)', data: reportStats.yearly, color: 'border-amber-200 bg-amber-50/40' },
          ].map((rep) => (
            <div key={rep.title} className={`p-4 rounded-2xl border shadow-sm space-y-1.5 ${rep.color}`}>
              <p className="text-xs font-extrabold text-slate-600">{rep.title}</p>
              <p className="text-2xl font-black text-slate-900">₹{rep.data.total.toFixed(2)}</p>
              <p className="text-xs text-slate-700">Total Bills: <b>{rep.data.count}</b></p>
              <p className="text-xs text-emerald-700 font-bold">Collected: ₹{rep.data.paid.toFixed(2)}</p>
              <p className="text-xs text-rose-600 font-bold">Pending Due: ₹{rep.data.due.toFixed(2)}</p>
            </div>
          ))}
        </div>
      )}

      {activeView === 'preview' && previewInv && (() => {
        const isGst = previewInv.invoice_type === 'gst' || Number(previewInv.total_gst || 0) > 0;
        const isSrv = previewInv.invoice_type === 'service';
        const items = previewInv.sale_items || [];
        const amountToWords = (num: number) => {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return "Zero";
  const a = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
  const b = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
  const w = (x: number): string => x < 20 ? a[x] : x < 100 ? b[Math.floor(x/10)] + (x%10 ? " " + a[x%10] : "") : x < 1000 ? a[Math.floor(x/100)] + " Hundred" + (x%100 ? " " + w(x%100) : "") : x < 100000 ? w(Math.floor(x/1000)) + " Thousand" + (x%1000 ? " " + w(x%1000) : "") : w(Math.floor(x/100000)) + " Lakh" + (x%100000 ? " " + w(x%100000) : "");
  return "INR " + w(n) + " Rupees Only";
};
        const roundOff = Number(previewInv.rounding_amount || 0);
        const dueAmt = Number(previewInv.due_amount || 0);
        const waPhone = String(previewInv.customer_phone || '').replace(/\D/g, '').slice(-10);
        const waText = encodeURIComponent(`*${biz?.name || 'Invoice'}*\nInvoice: ${previewInv.invoice_no}\nDate: ${previewInv.sale_date}\nCustomer: ${previewInv.customer_name}\nGrand Total: ₹${Number(previewInv.total_amount || 0).toFixed(2)}\nPaid: ₹${Number(previewInv.paid_amount || 0).toFixed(2)} | Due: ₹${dueAmt.toFixed(2)}\nThank you!`);

        return (
          <div className="space-y-3">
            <div className="print:hidden flex justify-between items-center bg-white p-3 rounded-2xl border shadow-sm">
              <button onClick={() => setActiveView('create')} className="px-3.5 py-2 bg-slate-100 rounded-xl text-xs font-extrabold">← Back / New Bill</button>
              <span className="text-xs font-black text-indigo-700">{previewInv.invoice_no}</span>
            </div>

            <div className="bg-white p-5 sm:p-7 rounded-2xl border-2 border-slate-300 shadow-lg text-slate-900 space-y-4 print:border print:shadow-none">
              {previewInv.status === 'cancelled' && (
                <div className="p-2.5 bg-rose-100 border border-rose-300 text-rose-800 rounded-xl text-center text-xs font-black uppercase">
                  ⚠️ CANCELLED — {previewInv.cancel_reason || 'Cancelled'}
                </div>
              )}

              <div className="flex justify-between items-start gap-3 border-b-2 border-slate-800 pb-3">
                <div className="flex items-start gap-3">
                  {biz?.logo_url && <img src={biz.logo_url} alt="Logo" className="w-14 h-14 rounded-xl object-cover border" />}
                  <div>
                    <h2 className="text-lg font-black uppercase">{biz?.name || 'Business Name'}</h2>
                    <p className="text-[11px] text-slate-600">{(() => { const base = biz?.billing_address || biz?.address || ""; const rest = [biz?.city, biz?.state].filter((x) => x && !base.toLowerCase().includes(x.toLowerCase())); return [base, ...rest, biz?.pincode].filter(Boolean).join(", "); })()}</p>
                    <p className="text-[11px] font-bold">📞 {biz?.phone || '-'} {biz?.email && <span className="inline-block">| ✉️ {biz.email}</span>}</p>
                    {isGst && biz?.gst_number && <p className="text-[11px] font-extrabold">GSTIN: {biz.gst_number} {biz?.pan_number ? `| PAN: ${biz.pan_number}` : ''}</p>}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="px-2.5 py-1 bg-slate-900 text-white text-[10px] font-black rounded uppercase">{isGst ? 'TAX INVOICE' : isSrv ? 'SERVICE INVOICE' : 'BILL OF SUPPLY'}</span>
                  <p className="text-xs font-black mt-1.5">#{previewInv.invoice_no}</p>
                  <p className="text-[11px] text-slate-600">Date: {new Date(previewInv.sale_date).toLocaleDateString("en-IN")}</p>
                  {isGst && previewInv.place_of_supply && <p className="text-[10px] font-bold text-slate-600">POS: {previewInv.place_of_supply}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border text-xs">
                <div>
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase">Bill To:</p>
                  <p className="font-black">{previewInv.customer_name}</p>
                  {previewInv.customer_phone && <p className="text-[11px]">📞 {previewInv.customer_phone}</p>}
                  {previewInv.customer_email && <p className="text-[11px] text-slate-600 break-all">✉️ {previewInv.customer_email}</p>}
                  {previewInv.customer_address && <p className="text-[11px] text-slate-600">{previewInv.customer_address}</p>}
                  {previewInv.customer_gstin && <p className="text-[11px] font-bold">GSTIN: {previewInv.customer_gstin}</p>}
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase">Payment:</p>
                  <p className="font-extrabold">{previewInv.payment_method || 'Paid'}</p>
                  {previewInv.utr_number && <p className="text-[11px]">Ref: {previewInv.utr_number}</p>}
                  {dueAmt > 0 && previewInv.due_date && <p className="text-[11px] font-bold text-rose-600">Due: {previewInv.due_date}</p>}
                </div>
              </div>

              {/* MOBILE VIP COMPACT CARDS (320px - 480px, hidden on Desktop & Print) */}
              <div className="block sm:hidden print:hidden space-y-2.5">
                {items.map((it: any, idx: number) => {
                  const gstSum = Number(it.cgst_amount || 0) + Number(it.sgst_amount || 0) + Number(it.igst_amount || 0);
                  const discVal = Number(it.discount || 0);
                  const txVal = Number(it.taxable_amount || (Number(it.price || 0) * Number(it.qty || 1) - discVal));
                  return (
                    <div key={idx} className="p-3 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 shadow-xs space-y-2">
                      <div className="flex justify-between items-start gap-2 border-b border-slate-100 pb-1.5">
                        <div>
                          <span className="text-[10px] font-black text-indigo-600">#{idx + 1}</span>
                          <p className="text-xs font-black text-slate-900 leading-snug break-words">{it.product_name}</p>
                          {it.item_description && <p className="text-[10px] font-semibold text-emerald-700">{it.item_description}</p>}
                          {isGst && it.hsn_code && <p className="text-[9px] text-slate-400">HSN/SAC: {it.hsn_code}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[9px] font-bold text-slate-400 uppercase block">Final Amount</span>
                          <span className="text-sm font-black text-slate-900">₹{Number(it.line_total || 0).toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                        <div className="flex justify-between bg-white px-2 py-1 rounded-lg border border-slate-100">
                          <span className="text-slate-500">Qty:</span>
                          <span className="font-extrabold text-slate-800">{it.qty} {it.unit || ""}</span>
                        </div>
                        <div className="flex justify-between bg-white px-2 py-1 rounded-lg border border-slate-100">
                          <span className="text-slate-500">Rate:</span>
                          <span className="font-extrabold text-slate-800">₹{Number(it.price || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between bg-white px-2 py-1 rounded-lg border border-slate-100">
                          <span className="text-slate-500">Discount:</span>
                          <span className="font-extrabold text-emerald-700">{discVal > 0 ? `-₹${discVal.toFixed(2)}` : "₹0.00"}</span>
                        </div>
                        <div className="flex justify-between bg-white px-2 py-1 rounded-lg border border-slate-100">
                          <span className="text-slate-500">Taxable:</span>
                          <span className="font-extrabold text-slate-800">₹{txVal.toFixed(2)}</span>
                        </div>
                        {isGst && (
                          <div className="col-span-2 flex justify-between bg-indigo-50/60 px-2 py-1 rounded-lg border border-indigo-100">
                            <span className="text-indigo-700 font-bold">GST ({it.gst_percent || 0}%):</span>
                            <span className="font-black text-indigo-900">₹{gstSum.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DESKTOP & A4 PORTRAIT PDF PRINT TABLE (Exact aligned column widths) */}
              <div className="hidden sm:block print:block">
                <table className="w-full table-fixed border-collapse text-[11px] print:text-[10px]">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="py-2 px-1.5 text-left w-[30%]">Item / Service</th>
                      <th className="py-2 px-1 text-right w-[10%]">{isSrv ? "Qty/Hrs" : "Qty"}</th>
                      <th className="py-2 px-1 text-right w-[12%]">Rate</th>
                      <th className="py-2 px-1 text-right w-[11%]">Discount</th>
                      {isGst && <th className="py-2 px-1 text-right w-[12%]">Taxable</th>}
                      {isGst && <th className="py-2 px-1 text-right w-[12%]">GST</th>}
                      <th className="py-2 px-1.5 text-right w-[13%]">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it: any, idx: number) => {
                      const gstSum = Number(it.cgst_amount || 0) + Number(it.sgst_amount || 0) + Number(it.igst_amount || 0);
                      const discVal = Number(it.discount || 0);
                      const txVal = Number(it.taxable_amount || (Number(it.price || 0) * Number(it.qty || 1) - discVal));
                      return (
                        <tr key={idx} className="border-b border-slate-200 align-top">
                          <td className="py-2 px-1.5 break-words">
                            <p className="font-bold text-slate-900">{idx + 1}. {it.product_name}</p>
                            {it.item_description && <p className="text-[9px] text-slate-500">{it.item_description}</p>}
                            {isGst && it.hsn_code && <p className="text-[9px] text-slate-500">HSN/SAC: {it.hsn_code}</p>}
                          </td>
                          <td className="py-2 px-1 text-right whitespace-nowrap">{it.qty} {it.unit || ""}</td>
                          <td className="py-2 px-1 text-right whitespace-nowrap">₹{Number(it.price || 0).toFixed(2)}</td>
                          <td className="py-2 px-1 text-right whitespace-nowrap text-emerald-700">{discVal > 0 ? `-₹${discVal.toFixed(2)}` : "-"}</td>
                          {isGst && <td className="py-2 px-1 text-right whitespace-nowrap">₹{txVal.toFixed(2)}</td>}
                          {isGst && <td className="py-2 px-1 text-right whitespace-nowrap">₹{gstSum.toFixed(2)} ({it.gst_percent || 0}%)</td>}
                          <td className="py-2 px-1.5 text-right font-bold whitespace-nowrap">₹{Number(it.line_total || 0).toFixed(2)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap justify-between items-start gap-3 border-t pt-2">
                <div className="text-[11px] max-w-[220px]">
                  <p className="font-bold text-slate-500 uppercase text-[9px]">Total Amount (in words):</p>
                  <p className="font-extrabold text-slate-800 italic mt-0.5">{amountToWords(previewInv.total_amount)}</p>
                  {Number(previewInv.discount || 0) > 0 && (
                    <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-[10px]">
                      🎉 Total Customer Savings: ₹{Number(previewInv.discount).toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="w-full sm:w-64 space-y-1 text-xs">
                  <div className="flex justify-between"><span>Subtotal:</span><span>₹{Number(previewInv.subtotal || 0).toFixed(2)}</span></div>
                  {Number(previewInv.discount || 0) > 0 && <div className="flex justify-between text-emerald-700"><span>Discount:</span><span>-₹{Number(previewInv.discount).toFixed(2)}</span></div>}
                  {isGst && Number(previewInv.cgst_amount || 0) > 0 && <div className="flex justify-between"><span>CGST:</span><span>₹{Number(previewInv.cgst_amount).toFixed(2)}</span></div>}
                  {isGst && Number(previewInv.sgst_amount || 0) > 0 && <div className="flex justify-between"><span>SGST:</span><span>₹{Number(previewInv.sgst_amount).toFixed(2)}</span></div>}
                  {isGst && Number(previewInv.igst_amount || 0) > 0 && <div className="flex justify-between"><span>IGST:</span><span>₹{Number(previewInv.igst_amount).toFixed(2)}</span></div>}
                  {isGst && (
                    <>
                      <div className="flex justify-between font-bold text-slate-700 border-t border-dashed pt-1">
                        <span>Total GST:</span>
                        <span>₹{Number(previewInv.total_gst || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>Total Amount (incl. GST):</span>
                        <span>₹{(Number(previewInv.taxable_amount || 0) + Number(previewInv.total_gst || 0)).toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-slate-500"><span>Round Off:</span><span>{roundOff >= 0 ? `+₹${roundOff.toFixed(2)}` : `-₹${Math.abs(roundOff).toFixed(2)}`}</span></div>
                  <div className="flex justify-between text-sm font-black border-t-2 border-slate-800 pt-1.5"><span>Grand Total:</span><span>₹{Number(previewInv.total_amount || 0).toFixed(2)}</span></div>
                  <div className="flex justify-between text-emerald-700 font-bold"><span>Paid:</span><span>₹{Number(previewInv.paid_amount || 0).toFixed(2)}</span></div>
                  {dueAmt > 0 && <div className="flex justify-between text-rose-600 font-extrabold"><span>Balance Due:</span><span>₹{dueAmt.toFixed(2)}</span></div>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-300 text-xs items-end">
                <div className="space-y-1">
                  {(biz?.bank_name || biz?.bank_account || biz?.upi_id) && (
                    <div>
                      <p className="font-extrabold">Bank & UPI Details:</p>
                      {biz?.bank_name && <p>Bank: {biz.bank_name}</p>}
                      {biz?.bank_account && <p>A/c: {biz.bank_account}</p>}
                      {biz?.ifsc_code && <p>IFSC: {biz.ifsc_code}</p>}
                      {biz?.upi_id && <p className="font-bold text-slate-800">UPI ID: {biz.upi_id}</p>}
                    </div>
                  )}
                  {dueAmt > 0 && biz?.upi_id && qrDataUrl ? (
                    <div className="pt-1">
                      <p className="font-bold mb-1">Scan & Pay Due (₹{dueAmt.toFixed(2)}):</p>
                      <img src={qrDataUrl} alt="UPI QR" className="w-24 h-24 border p-1 rounded" />
                    </div>
                  ) : dueAmt <= 0 ? (
                    <span className="inline-block px-2.5 py-1 border-2 border-emerald-600 text-emerald-700 font-black text-[10px] rounded uppercase">✓ PAID IN FULL</span>
                  ) : null}
                </div>

                <div className="text-right">
                  <p className="font-bold text-slate-700 uppercase">For {biz?.name || 'Partner'}</p>
                  {biz?.signature_url ? (
                    <img src={biz.signature_url} alt="Signature" className="h-12 ml-auto my-1 object-contain" />
                  ) : <div className="h-8" />}
                  <p className="text-[11px] font-bold text-slate-800">{biz?.authorized_signatory || biz?.owner_name || ''}</p>
                  <span className="border-t border-slate-500 pt-1 px-2 text-[10px] font-bold text-slate-600 inline-block">Authorized Signatory</span>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 border-t pt-2 space-y-1">
                {previewInv.notes && <p className="text-slate-700"><b>Note:</b> {previewInv.notes}</p>}
                <p className="text-center font-semibold text-slate-400">Powered by VyapaarSetu (vyapaarsetu.online)</p>
              </div>
            </div>

            <div className="print:hidden grid grid-cols-2 gap-2.5">
              <button onClick={() => window.print()} className="py-3 bg-indigo-600 text-white rounded-xl font-black text-xs shadow">🖨️ Print / Save PDF</button>
              {waPhone ? (
                <a href={`https://` + [`wa`, `me`].join(`.`) + `/91${waPhone}?text=${waText}`} target="_blank" className="py-3 bg-emerald-600 text-white rounded-xl font-black text-xs text-center shadow">💬 Share on WhatsApp</a>
              ) : (
                <button disabled className="py-3 bg-slate-200 text-slate-500 rounded-xl font-bold text-xs">No Customer Phone</button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
