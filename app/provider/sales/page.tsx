"use client";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCurrentBusinessId } from "@/lib/business";
import QRCode from "qrcode";

function numberToWords(num: number): string {
  const n = Math.round(num);
  if (n === 0) return "Zero Rupees Only";
  const a = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const conv = (x: number): string => {
    if (x < 20) return a[x];
    if (x < 100) return b[Math.floor(x / 10)] + (x % 10 ? " " + a[x % 10] : "");
    if (x < 1000) return a[Math.floor(x / 100)] + " Hundred" + (x % 100 ? " " + conv(x % 100) : "");
    if (x < 100000) return conv(Math.floor(x / 1000)) + " Thousand" + (x % 1000 ? " " + conv(x % 1000) : "");
    if (x < 10000000) return conv(Math.floor(x / 100000)) + " Lakh" + (x % 100000 ? " " + conv(x % 100000) : "");
    return String(x);
  };
  return "INR " + conv(n) + " Rupees Only";
}

export default function ProviderSalesPage() {
  const supabase = createClient();
  const activeId = getCurrentBusinessId();
  const [biz, setBiz] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [pastInvoices, setPastInvoices] = useState<any[]>([]);
  const [invSearch, setInvSearch] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [isGstBill, setIsGstBill] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [discountType, setDiscountType] = useState<"FLAT" | "PERCENT">("FLAT");
  const [discountVal, setDiscountVal] = useState("");
  const [cashPaid, setCashPaid] = useState("");
  const [onlinePaid, setOnlinePaid] = useState("");

  const [srvName, setSrvName] = useState("");
  const [srvPrice, setSrvPrice] = useState("");
  const [srvGst, setSrvGst] = useState("18");
  const [srvHsn, setSrvHsn] = useState("");

  const [cart, setCart] = useState<any[]>([]);
  const [generatedInvoice, setGeneratedInvoice] = useState<any | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [providerOwnerName, setProviderOwnerName] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [previewInvNo, setPreviewInvNo] = useState(() => `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`);

  const fetchData = async () => {
    if (!activeId) { setLoading(false); return; }
    setLoading(true);
    const { data: bData } = await supabase.from("businesses").select("*").eq("id", activeId).maybeSingle();
    if (bData) setBiz(bData);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      if (user.email) setUserEmail(user.email);
      const { data: prof } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
      setProviderOwnerName(prof?.full_name || user.user_metadata?.full_name || "");
    }
    const { data: pData } = await supabase.from("products").select("*").eq("business_id", activeId).gt("stock", 0).order("name");
    if (pData) setProducts(pData);
    const { data: sData } = await supabase.from("sales").select("*, sale_items(*)").eq("business_id", activeId).order("created_at", { ascending: false }).limit(30);
    if (sData) setPastInvoices(sData);
    setLoading(false);
  };
  useEffect(() => { fetchData(); }, [activeId]);

  const addProductToCart = (p: any) => {
    const ex = cart.find((x) => x.id === p.id && !x.isService);
    if (ex) {
      if (ex.qty + 1 > Number(p.stock)) return alert(`⚠️ केवल ${p.stock} स्टॉक उपलब्ध है!`);
      setCart(cart.map((x) => (x.id === p.id && !x.isService ? { ...x, qty: x.qty + 1 } : x)));
    } else {
      setCart([...cart, { id: p.id, name: p.name, hsn: (p.hsn_code || "").trim(), price: Number(p.selling_price), gst: Number(p.tax_percentage || 18), qty: 1, maxStock: Number(p.stock), isService: false }]);
    }
  };

  const addServiceToCart = () => {
    if (!srvName.trim() || !srvPrice) return alert("सर्विस का नाम और चार्ज डालें");
    setCart([...cart, { id: "SRV-" + Date.now(), name: srvName.trim(), hsn: srvHsn.trim(), price: Number(srvPrice), gst: Number(srvGst), qty: 1, maxStock: 9999, isService: true }]);
    setSrvName(""); setSrvPrice(""); setSrvHsn("");
  };

  const updateQty = (id: string, q: number) => {
    if (q < 1) return setCart(cart.filter((x) => x.id !== id));
    const item = cart.find((x) => x.id === id);
    if (item && !item.isService && q > item.maxStock) return alert(`⚠️ केवल ${item.maxStock} स्टॉक उपलब्ध है!`);
    setCart(cart.map((x) => (x.id === id ? { ...x, qty: q } : x)));
  };

  const rawSubTotal = cart.reduce((s, x) => s + x.price * x.qty, 0);
  const discountAmount = discountVal ? (discountType === "PERCENT" ? (rawSubTotal * Number(discountVal)) / 100 : Number(discountVal)) : 0;
  const taxableTotal = Math.max(0, rawSubTotal - discountAmount);
  const discountRatio = rawSubTotal > 0 ? taxableTotal / rawSubTotal : 1;
  const totalGst = isGstBill ? cart.reduce((s, x) => s + x.price * x.qty * discountRatio * (x.gst / 100), 0) : 0;
  const exactTotal = taxableTotal + totalGst;
  const grandTotal = Math.round(exactTotal);
  const roundOff = Number((grandTotal - exactTotal).toFixed(2));
  const totalPaid = Number(cashPaid || 0) + Number(onlinePaid || 0);
  const dueAmount = Math.max(0, Number((grandTotal - totalPaid).toFixed(2)));

  const handleSaveSale = async () => {
    if (cart.length === 0) return alert("बिल में कम से कम 1 आइटम या सर्विस जोड़ें!");
    if (dueAmount > 0 && !customerPhone.trim()) return alert("उधार/बकाया बिल के लिए ग्राहक का मोबाइल नंबर ज़रूरी है!");
    if (!activeId) return;
    setSaving(true);
    try {
      const invNo = previewInvNo;
      const saleDate = new Date().toISOString();
      const { data: saleData, error: sErr } = await supabase.from("sales").insert([{
        business_id: activeId, customer_name: customerName.trim() || "Walk-in Customer", customer_phone: customerPhone.trim(),
        invoice_no: invNo, sale_date: saleDate, subtotal: taxableTotal, total_gst: totalGst,
        total_amount: grandTotal, paid_amount: totalPaid, due_amount: dueAmount,
        cash_amount: Number(cashPaid || 0), online_amount: Number(onlinePaid || 0),
        payment_method: totalPaid >= grandTotal ? "paid" : totalPaid > 0 ? "split" : "unpaid", status: "completed"
      }]).select().single();
      if (sErr) throw sErr;

      const saleItems = cart.map((x) => {
        const itemTaxable = x.price * x.qty * discountRatio;
        const itemTax = isGstBill ? itemTaxable * (x.gst / 100) : 0;
        return {
          sale_id: saleData.id, business_id: activeId, product_id: x.isService ? null : x.id,
          product_name: x.name, hsn_code: x.hsn || null, qty: x.qty, price: x.price, gst_percent: isGstBill ? x.gst : 0,
          total: Number((itemTaxable + itemTax).toFixed(2))
        };
      });
      await supabase.from("sale_items").insert(saleItems);

      // Auto-deduct fresh stock from DB for physical products
      for (const x of cart) {
        if (!x.isService) {
          const { data: fp } = await supabase.from("products").select("stock").eq("id", x.id).single();
          const newStk = Math.max(0, Number(fp?.stock || 0) - x.qty);
          await supabase.from("products").update({ stock: newStk }).eq("id", x.id);
        }
      }

      const firmName = (biz?.shop_name || (biz?.name && !biz.name.toLowerCase().includes("online service") ? biz.name : "") || (providerOwnerName ? `${providerOwnerName} Enterprises` : "VyapaarSetu Store"));
      const upiStr = `upi://pay?pa=${biz?.upi_id || ""}&pn=${encodeURIComponent(firmName)}&am=${grandTotal}&cu=INR`;
      const qrImg = await QRCode.toDataURL(upiStr, { width: 160, margin: 1 });
      setQrDataUrl(qrImg);
      setGeneratedInvoice({ firmName, providerOwnerName,
        invNo, saleDate, isGstBill, customerName: customerName.trim() || "Walk-in Customer",
        customerPhone: customerPhone.trim(), customerAddress: customerAddress.trim(),
        items: cart, rawSubTotal, discountAmount, taxableTotal, totalGst, roundOff, grandTotal, totalPaid, dueAmount, discountRatio
      });
      setCart([]); setPreviewInvNo(`INV-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}`); setCustomerName(""); setCustomerPhone(""); setCustomerAddress(""); setDiscountVal(""); setCashPaid(""); setOnlinePaid("");
      await fetchData();
    } catch (err: any) { alert("Error: " + err.message); } finally { setSaving(false); }
  };

  const openPastInvoice = async (sale: any) => {
    const firmName = (biz?.shop_name || (biz?.name && !biz.name.toLowerCase().includes("online service") ? biz.name : "") || (providerOwnerName ? `${providerOwnerName} Enterprises` : "VyapaarSetu Store"));
    let items = (sale.sale_items || []).map((it: any) => ({
      name: it.product_name, hsn: (it.hsn_code || "").trim(), isService: !it.product_id,
      price: Number(it.price), gst: Number(it.gst_percent || 0), qty: Number(it.qty)
    }));
    const gTotalInit = Number(sale.total_amount || 0);
    if (items.length === 0 && gTotalInit > 0) {
      items = [{ name: sale.notes || "Service Charge", hsn: "", isService: true, price: gTotalInit, gst: 0, qty: 1 }];
    }
    const rawSub = items.reduce((sum: number, x: any) => sum + x.price * x.qty, 0);
    const taxable = Number(sale.subtotal || rawSub);
    const disc = Math.max(0, Number((rawSub - taxable).toFixed(2)));
    const gstAmt = Number(sale.total_gst || 0);
    const gTotal = Number(sale.total_amount || 0);
    const rOff = Number((gTotal - (taxable + gstAmt)).toFixed(2));
    const upiStr = `upi://pay?pa=${biz?.upi_id || ""}&pn=${encodeURIComponent(firmName)}&am=${gTotal}&cu=INR`;
    const qrImg = await QRCode.toDataURL(upiStr, { width: 160, margin: 1 });
    setQrDataUrl(qrImg);
    setGeneratedInvoice({
      firmName, providerOwnerName, invNo: sale.invoice_no, saleDate: sale.sale_date || sale.created_at,
      isGstBill: gstAmt > 0 || items.some((x: any) => x.gst > 0),
      customerName: sale.customer_name || "Walk-in Customer", customerPhone: sale.customer_phone || "",
      customerAddress: "", items, rawSubTotal: rawSub, discountAmount: disc,
      taxableTotal: taxable, totalGst: gstAmt, roundOff: rOff, grandTotal: gTotal,
      totalPaid: Number(sale.paid_amount || 0), dueAmount: Number(sale.due_amount || 0),
      discountRatio: rawSub > 0 ? taxable / rawSub : 1
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) return <div className="text-center py-20 font-bold text-blue-600">Loading Billing System...</div>;

  if (generatedInvoice) {
    const inv = generatedInvoice;
    const upiId = biz?.upi_id || "";
    const qrUrl = `https://qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${biz?.name || "Store"}&am=${inv.grandTotal}&cu=INR`)}`;//qrserver.com{encodeURIComponent(`upi://pay?pa=${upiId}&pn=${biz?.name || "Store"}&am=${inv.grandTotal}&cu=INR`)}`;
    return (
      <div className="max-w-3xl mx-auto pb-20 space-y-4">
        <div className="flex justify-between items-center bg-white p-3 rounded-2xl shadow-sm border print:hidden">
          <button onClick={() => setGeneratedInvoice(null)} className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-bold">← नया बिल बनाएं</button>
          
        </div>

        <div id="printable-invoice" className="bg-white p-6 rounded-xl border border-slate-300 shadow-sm text-slate-900 text-xs">
          <div className="flex justify-between items-start border-b-2 border-slate-800 pb-3">
            <div>
              <p className="text-sm font-extrabold text-blue-800 uppercase">{inv.isGstBill ? "TAX INVOICE" : "BILL OF SUPPLY (NON-GST)"}</p>
              <h1 className="text-lg font-black mt-0.5 uppercase">{inv.firmName}</h1>
              {inv.providerOwnerName && <p className="font-bold text-slate-800">Prop. / Provider: {inv.providerOwnerName}</p>}
              {biz?.gstin && <p className="font-bold">GSTIN: {biz.gstin}</p>}
              <p className="text-slate-600 max-w-xs">{biz?.address || "Bareilly, Uttar Pradesh"}</p>
              <p className="text-slate-600">Mobile: {biz?.phone || "-"} | Email: {biz?.email || userEmail || "-"}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold border px-2 py-0.5 rounded uppercase">Original For Recipient</span>
              <p className="font-extrabold text-xs sm:text-sm mt-2 whitespace-nowrap">Invoice #: {inv.invNo}</p>
              <p>Date: {new Date(inv.saleDate).toLocaleDateString("en-IN")}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-300">
            <div>
              <p className="font-bold text-slate-500">Customer Details:</p>
              <p className="font-extrabold text-sm">{inv.customerName}</p>
              {inv.customerPhone && <p>Ph: {inv.customerPhone}</p>}
              {inv.customerAddress && <p>{inv.customerAddress}</p>}
            </div>
            <div className="text-right">
              <p className="font-bold text-slate-500">Payment Summary:</p>
              <p>Paid: <span className="font-bold text-emerald-700">₹{inv.totalPaid.toFixed(2)}</span></p>
              <p>Balance Due: <span className="font-bold text-rose-600">₹{inv.dueAmount.toFixed(2)}</span></p>
            </div>
          </div>

          <table className="w-full border-collapse my-3 text-left">
            <thead>
              <tr className="border-y-2 border-slate-800 bg-slate-100 text-[11px]">
                <th className="py-1.5 px-1">#</th>
                <th className="py-1.5 px-1">Item / Service</th>
                <th className="py-1.5 px-1 text-right">Rate</th>
                <th className="py-1.5 px-1 text-right">Qty</th>
                {inv.isGstBill && <th className="py-1.5 px-1 text-right">Taxable</th>}
                {inv.isGstBill && <th className="py-1.5 px-1 text-right">GST</th>}
                <th className="py-1.5 px-1 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {inv.items.map((it: any, idx: number) => {
                const txVal = it.price * it.qty * inv.discountRatio;
                const txAmt = inv.isGstBill ? txVal * (it.gst / 100) : 0;
                return (
                  <tr key={idx} className="border-b border-slate-200">
                    <td className="py-1.5 px-1">{idx + 1}</td>
                    <td className="py-1.5 px-1 font-bold">{it.name} {(it.isService || !it.product_id) && <span className="ml-1 px-1.5 py-0.5 text-[9px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">Service Charge</span>}{it.hsn && <span className="block text-[10px] font-normal text-slate-500">HSN/SAC: {it.hsn}</span>}</td>
                    <td className="py-1.5 px-1 text-right">₹{it.price.toFixed(2)}</td>
                    <td className="py-1.5 px-1 text-right">{(it.isService || it.hsn === "9987") ? "-" : it.qty}</td>
                    {inv.isGstBill && <td className="py-1.5 px-1 text-right">₹{txVal.toFixed(2)}</td>}
                    {inv.isGstBill && <td className="py-1.5 px-1 text-right">₹{txAmt.toFixed(2)} ({it.gst}%)</td>}
                    <td className="py-1.5 px-1 text-right font-bold">₹{(txVal + txAmt).toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex justify-between items-start border-t-2 border-slate-800 pt-2">
            <div className="max-w-[55%]">
              <p className="text-[11px] font-bold">Total amount (in words):</p>
              <p className="italic text-slate-700">{numberToWords(inv.grandTotal)}</p>
            </div>
            <div className="text-right space-y-0.5">
              <p>Subtotal: ₹{inv.rawSubTotal.toFixed(2)}</p>
              {inv.discountAmount > 0 && <p className="text-emerald-700">Discount: - ₹{inv.discountAmount.toFixed(2)}</p>}
              {inv.isGstBill && <p className="font-semibold">Taxable Value: ₹{inv.taxableTotal.toFixed(2)}</p>}
              {inv.isGstBill && <p>Total GST: + ₹{inv.totalGst.toFixed(2)}</p>}
              {inv.isGstBill && <p className="text-slate-500">Exact Total: ₹{(inv.taxableTotal + inv.totalGst).toFixed(2)}</p>}
              {inv.roundOff !== 0 && <p className="font-bold">Round Off: {inv.roundOff > 0 ? `+ ₹${inv.roundOff.toFixed(2)}` : `- ₹${Math.abs(inv.roundOff).toFixed(2)}`}</p>}
              <p className="text-base font-black border-t border-slate-400 pt-1">Grand Total: ₹{inv.grandTotal.toFixed(2)}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4 pt-3 border-t border-slate-300 items-center">
            <div>
              <p className="font-bold mb-1">Pay using UPI:</p>
              {qrDataUrl && <img src={qrDataUrl} alt="UPI QR" className="w-24 h-24 border p-1 rounded" />}
            </div>
            <div>
                {(biz?.bank_name || biz?.bank_account_no) && (
                  <>
                    <p className="font-bold">Bank Details:</p>
                    {biz?.bank_name && <p>Bank: {biz.bank_name}</p>}
                    {biz?.bank_account_no && <p>A/c #: {biz.bank_account_no}</p>}
                    {biz?.ifsc_code && <p>IFSC: {biz.ifsc_code}</p>}
                  </>
                )}
              </div>
            <div className="text-right self-end">
              <p className="font-bold mb-6">For {inv.firmName}</p>
              <p className="border-t border-slate-400 inline-block pt-1 font-bold">Authorized Signatory</p>
            </div>
          </div>

          <div className="mt-4 pt-2 border-t text-[10px] text-slate-500">
            <p className="font-bold text-slate-700">Terms and Conditions:</p>
            <p>1. Services / Goods once rendered or sold cannot be cancelled or refunded. 2. Subject to local jurisdiction.</p>
              <p className="mt-2 pt-2 border-t border-slate-200 text-center font-bold text-slate-600">Generated via VyapaarSetu (vyapaarsetu.online)</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 print:hidden">
          <button onClick={() => window.print()} className="py-3 bg-blue-600 text-white rounded-xl text-xs font-extrabold shadow-sm">🖨️ Print / Save PDF</button>
          <a href={`https://wa.me{(inv.customerPhone || "").replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`*${inv.firmName} - ${inv.isGstBill ? "TAX INVOICE" : "BILL"}*\nInvoice: ${inv.invNo}\nCustomer: ${inv.customerName}\nTotal: ₹${inv.grandTotal}\nPaid: ₹${inv.totalPaid} | Due: ₹${inv.dueAmount}\nThank you!`)}`} target="_blank" className="py-3 bg-emerald-600 text-white rounded-xl text-xs font-extrabold text-center shadow-sm">📲 Share on WhatsApp</a>
        </div>
      </div>
    );
  }

  const filteredProds = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-24">
      <div className="bg-white p-4 rounded-2xl shadow-sm border flex flex-wrap justify-between items-center gap-2">
        <div>
          <h1 className="text-lg font-extrabold text-slate-800">🧾 GST / Non-GST Billing & Tax Invoice</h1>
          <p className="text-xs text-slate-500">Products + Services + Auto Stock Deduction + Discount</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button type="button" onClick={() => setIsGstBill(true)} className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${isGstBill ? "bg-blue-600 text-white" : "text-slate-600"}`}>GST Invoice</button>
          <button type="button" onClick={() => setIsGstBill(false)} className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${!isGstBill ? "bg-emerald-600 text-white" : "text-slate-600"}`}>Non-GST Bill</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border space-y-2.5">
            <h2 className="text-xs font-extrabold text-blue-700 uppercase">🛠️ Add Service / Labour Charge</h2>
            <div className="grid grid-cols-4 gap-2">
              <input placeholder="Service Name (e.g. AC Repair)" value={srvName} onChange={(e) => setSrvName(e.target.value)} className="col-span-2 p-2 border rounded-xl text-xs" />
              <input type="number" placeholder="Charge ₹" value={srvPrice} onChange={(e) => setSrvPrice(e.target.value)} className="p-2 border rounded-xl text-xs" />
                  <input type="text" placeholder="HSN / SAC (Optional)" value={srvHsn} onChange={(e) => setSrvHsn(e.target.value)} className="col-span-2 p-2 border rounded-xl text-xs" />
              {isGstBill ? (
                <select value={srvGst} onChange={(e) => setSrvGst(e.target.value)} className="p-2 border rounded-xl text-xs bg-white">
                  <option value="0">0%</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option>
                </select>
              ) : (
                <button type="button" onClick={addServiceToCart} className="bg-blue-600 text-white rounded-xl text-xs font-bold">+ Add</button>
              )}
            </div>
            {isGstBill && <button type="button" onClick={addServiceToCart} className="w-full py-2 bg-blue-600 text-white rounded-xl text-xs font-bold">+ बिल में सर्विस जोड़ें</button>}
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-xs font-extrabold text-slate-700 uppercase">📦 Select Stock Products</h2>
              <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="p-1.5 border rounded-lg text-xs w-32" />
            </div>
            {filteredProds.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">स्टॉक में कोई प्रोडक्ट नहीं है। पहले Purchases से स्टॉक जोड़ें।</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
                {filteredProds.map((p) => (
                  <div key={p.id} onClick={() => addProductToCart(p)} className="p-2.5 border rounded-xl hover:border-blue-500 cursor-pointer bg-slate-50">
                    <p className="font-bold text-xs text-slate-800 line-clamp-1">{p.name}</p>
                    <p className="text-[10px] text-slate-500">Stock: {p.stock} {isGstBill ? `• GST ${p.tax_percentage || 18}%` : ""}</p>
                    <p className="font-extrabold text-xs text-blue-600 mt-1">₹{p.selling_price}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border space-y-3">
          <div className="flex justify-between items-center border-b pb-2"><h2 className="text-sm font-extrabold text-slate-800">Current Bill ({cart.length} items)</h2><span className="text-[11px] font-extrabold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-lg border border-blue-200">{previewInvNo}</span></div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {cart.length === 0 ? <p className="text-xs text-slate-400 text-center py-6">ऊपर से सर्विस या प्रोडक्ट चुनें</p> : cart.map((c) => (
              <div key={c.id} className="flex justify-between items-center border-b pb-1.5 text-xs">
                <div>
                  <p className="font-bold">{c.name} {c.isService && <span className="text-[10px] bg-blue-100 text-blue-700 px-1 rounded">Service</span>}</p>
                  <p className="text-slate-500">₹{c.price} × {c.qty} {isGstBill ? `(+${c.gst}% GST)` : ""}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => updateQty(c.id, c.qty - 1)} className="w-6 h-6 bg-slate-100 rounded font-bold">-</button>
                  <span className="font-bold w-4 text-center">{c.qty}</span>
                  <button type="button" onClick={() => updateQty(c.id, c.qty + 1)} className="w-6 h-6 bg-slate-100 rounded font-bold">+</button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input placeholder="Customer Name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="p-2 border rounded-xl text-xs" />
            <input placeholder="Phone *" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="p-2 border rounded-xl text-xs" />
          </div>
          <input placeholder="Billing Address (Optional)" value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} className="w-full p-2 border rounded-xl text-xs" />

          <div className="grid grid-cols-3 gap-2 items-center bg-slate-50 p-2 rounded-xl">
            <span className="text-xs font-bold text-slate-700">Discount:</span>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)} className="p-1.5 border rounded-lg text-xs bg-white">
              <option value="FLAT">₹ Flat</option><option value="PERCENT">% Percent</option>
            </select>
            <input type="number" placeholder="0" value={discountVal} onChange={(e) => setDiscountVal(e.target.value)} className="p-1.5 border rounded-lg text-xs bg-white" />
          </div>

          <div className="text-xs space-y-1 border-t pt-2 bg-slate-50/70 p-2.5 rounded-xl">
            <div className="flex justify-between"><span>1. Subtotal:</span><span>₹{rawSubTotal.toFixed(2)}</span></div>
            {discountAmount > 0 && <div className="flex justify-between text-emerald-700"><span>2. Discount:</span><span>- ₹{discountAmount.toFixed(2)}</span></div>}
            <div className="flex justify-between font-semibold text-slate-700"><span>3. Taxable Amount:</span><span>₹{taxableTotal.toFixed(2)}</span></div>
            {isGstBill && <div className="flex justify-between"><span>4. GST Amount:</span><span>+ ₹{totalGst.toFixed(2)}</span></div>}
            <div className="flex justify-between text-slate-600"><span>5. Bill Total (Exact):</span><span>₹{exactTotal.toFixed(2)}</span></div>
            {roundOff !== 0 && <div className="flex justify-between font-bold text-blue-700"><span>6. Round Off:</span><span>{roundOff > 0 ? `+ ₹${roundOff.toFixed(2)}` : `- ₹${Math.abs(roundOff).toFixed(2)}`}</span></div>}
            <div className="flex justify-between text-base font-black border-t border-slate-300 pt-1 text-slate-900"><span>Grand Total:</span><span>₹{grandTotal.toFixed(2)}</span></div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input type="number" placeholder="Cash Paid ₹" value={cashPaid} onChange={(e) => setCashPaid(e.target.value)} className="p-2 border rounded-xl text-xs" />
            <input type="number" placeholder="Online / UPI Paid ₹" value={onlinePaid} onChange={(e) => setOnlinePaid(e.target.value)} className="p-2 border rounded-xl text-xs" />
          </div>
          {dueAmount > 0 && <p className="text-xs font-bold text-rose-600 bg-rose-50 p-2 rounded-xl">Balance Due (उधार): ₹{dueAmount.toFixed(2)}</p>}

          <button type="button" onClick={handleSaveSale} disabled={saving || cart.length === 0} className="w-full py-3 bg-emerald-600 text-white rounded-xl font-extrabold text-sm shadow-sm disabled:opacity-50">
            {saving ? "Generating Invoice..." : "✅ Generate Tax Invoice & Deduct Stock"}
          </button>
        </div>
      </div>

      {/* PAST INVOICE HISTORY SECTION */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border space-y-3">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-2.5">
          <div>
            <h2 className="text-base font-extrabold text-slate-800">📜 Sales & Invoice History ({pastInvoices.length})</h2>
            <p className="text-[11px] text-slate-500">किसी भी पुराने बिल पर क्लिक करके Tax Invoice, PDF या WhatsApp भेजें</p>
          </div>
          <input placeholder="🔍 नाम, नंबर या INV खोजें..." value={invSearch} onChange={(e) => setInvSearch(e.target.value)} className="p-2 border rounded-xl text-xs w-48" />
        </div>
        {pastInvoices.filter((x) => (x.customer_name || "").toLowerCase().includes(invSearch.toLowerCase()) || (x.customer_phone || "").includes(invSearch) || (x.invoice_no || "").toLowerCase().includes(invSearch.toLowerCase())).length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-8">अभी तक कोई पुराना इनवॉइस रिकॉर्ड नहीं है।</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {pastInvoices
              .filter((x) => (x.customer_name || "").toLowerCase().includes(invSearch.toLowerCase()) || (x.customer_phone || "").includes(invSearch) || (x.invoice_no || "").toLowerCase().includes(invSearch.toLowerCase()))
              .map((inv) => (
                <div key={inv.id} onClick={() => openPastInvoice(inv)} className="p-3 bg-slate-50 hover:bg-blue-50/50 rounded-xl border border-slate-200 flex justify-between items-center cursor-pointer transition">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-extrabold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">{inv.invoice_no}</span>
                      <span className="text-[10px] text-slate-400">{new Date(inv.sale_date || inv.created_at).toLocaleDateString("en-IN")}</span>
                    </div>
                    <p className="font-bold text-xs text-slate-800 mt-1">{inv.customer_name || "Walk-in Customer"} {inv.customer_phone ? `(${inv.customer_phone})` : ""}</p>
                    <p className="text-[11px] text-slate-500 truncate max-w-[210px]">
                      {(inv.sale_items || []).map((i: any) => `${i.product_name} ×${i.qty}`).join(", ") || "Invoice Items"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-sm text-slate-900">₹{Number(inv.total_amount || 0).toFixed(2)}</p>
                    {Number(inv.due_amount || 0) > 0 ? (
                      <span className="text-[10px] font-bold text-rose-600 block">Due: ₹{inv.due_amount}</span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-600 block">Paid ✓</span>
                    )}
                    <span className="inline-block mt-1 text-[10px] font-extrabold text-blue-600 underline">📄 View Invoice</span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}