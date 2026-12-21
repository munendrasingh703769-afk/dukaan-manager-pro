'use client'

import { useState, useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getCurrentBusinessId } from '@/lib/business'
import { getSmartCategoryVisual } from '@/lib/autoCategoryVisual'

type Product = {
  id: string;
  name: string;
  category: string;
  purchase_price: number;
  mrp: number;
  selling_price: number;
  stock: number;
  stock_qty?: number;
  min_stock?: number;
  max_stock?: number;
  description: string;
  tax_percentage: number;
  gst_percent?: number;
  hsn_code?: string;
  image_url?: string;
  images?: string[];
};

export default function ProviderInventoryPage() {
  const supabase = createClient();
  const activeId = getCurrentBusinessId();

  const [products, setProducts] = useState<Product[]>([]);
  const [shopCategories, setShopCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [customCatName, setCustomCatName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [productImages, setProductImages] = useState<string[]>([]);

  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'General',
    purchase_price: '',
    mrp: '',
    selling_price: '',
    stock: '',
    low_stock_alert: '5',
    description: '',
    tax_percentage: '',
    hsn_code: '',
  });

  const fetchData = async () => {
    if (!activeId) { setLoading(false); return; }
    setLoading(true);
    const [{ data: prods }, { data: cats }] = await Promise.all([
      supabase.from('products').select('*').eq('business_id', activeId).order('created_at', { ascending: false }),
      supabase.from('shop_categories').select('*').eq('is_active', true).order('name')
    ]);
    if (prods) setProducts(prods as any);
    if (cats && cats.length > 0) {
      setShopCategories(cats);
      setNewProduct((prev) => ({ ...prev, category: prev.category === 'General' ? cats[0].name : prev.category }));
    }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [activeId]);

  const handleAddNewCategory = async () => {
    const clean = customCatName.trim();
    if (!clean) return alert("Category ka naam likhein");
    const { data, error } = await supabase
      .from('shop_categories')
      .insert([{ name: clean, icon: '📦', is_active: true }])
      .select()
      .single();
    if (!error && data) {
      setShopCategories((prev) => [...prev, data]);
      setNewProduct((prev) => ({ ...prev, category: data.name }));
    } else {
      setShopCategories((prev) => [...prev, { id: 'TMP-' + Date.now(), name: clean, icon: '📦' }]);
      setNewProduct((prev) => ({ ...prev, category: clean }));
    }
    setCustomCatName('');
    setAddingCat(false);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length || !activeId) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, 5 - productImages.length)) {
        const ext = file.name.split('.').pop();
        const fileName = `prod-${activeId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
        const { error } = await supabase.storage.from('business-assets').upload(fileName, file);
        if (!error) {
          const { data: { publicUrl } } = supabase.storage.from('business-assets').getPublicUrl(fileName);
          uploaded.push(publicUrl);
        }
      }
      setProductImages((prev) => [...prev, ...uploaded]);
    } finally {
      setUploading(false);
    }
  };

  const handleAddProduct = async () => {
    if (!newProduct.name.trim() || !newProduct.selling_price) return alert("Product Name & Selling Price zaroori hai");
    if (!activeId) return alert("Business ID missing");

    const stk = Number(newProduct.stock) || 0;
    const lowLimit = Number(newProduct.low_stock_alert) || 5;
    const gstVal = Number(newProduct.tax_percentage) || 0;

    const { error } = await supabase.from('products').insert([{
      business_id: activeId,
      name: newProduct.name.trim(),
      category: newProduct.category,
      purchase_price: Number(newProduct.purchase_price) || 0,
      mrp: Number(newProduct.mrp) || Number(newProduct.selling_price),
      selling_price: Number(newProduct.selling_price),
      stock: stk,
      stock_qty: stk,
      min_stock: lowLimit,
      description: newProduct.description.trim(),
      tax_percentage: gstVal,
      gst_percent: gstVal,
      hsn_code: (newProduct.hsn_code || '').trim() || null,
      unit: 'pcs',
      image_url: productImages[0] || null,
      images: productImages
    }]);

    if (!error) {
      setIsModalOpen(false);
      setProductImages([]);
      setNewProduct({ name: '', category: shopCategories[0]?.name || 'General', purchase_price: '', mrp: '', selling_price: '', stock: '', low_stock_alert: '5', description: '', tax_percentage: '', hsn_code: '' });
      fetchData();
    } else {
      alert("Error adding product: " + error.message);
    }
  };

  const handleAdjustStock = async (prod: Product, delta: number) => {
    const cur = Number(prod.stock ?? prod.stock_qty ?? 0);
    const next = Math.max(0, cur + delta);
    const { error } = await supabase.from('products').update({ stock: next, stock_qty: next }).eq('id', prod.id);
    if (!error) {
      setProducts((prev) => prev.map((p) => p.id === prod.id ? { ...p, stock: next, stock_qty: next } : p));
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    if (!confirm(`"${prod.name}" ko inventory se delete karein?`)) return;
    const { error } = await supabase.from('products').delete().eq('id', prod.id);
    if (!error) setProducts((prev) => prev.filter((p) => p.id !== prod.id));
  };

  const stats = useMemo(() => {
    let totalValue = 0, lowCount = 0;
    products.forEach((p) => {
      const stk = Number(p.stock ?? p.stock_qty ?? 0);
      const alertLim = Number(p.min_stock ?? 5);
      totalValue += stk * Number(p.selling_price || 0);
      if (stk <= alertLim) lowCount += 1;
    });
    return { totalValue, lowCount };
  }, [products]);

  const filteredProducts = products.filter((p) => {
    const stk = Number(p.stock ?? p.stock_qty ?? 0);
    const alertLim = Number(p.min_stock ?? 5);
    if (onlyLowStock && stk > alertLim) return false;
    const q = searchQuery.toLowerCase().trim();
    return !q || p.name.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q) || (p.hsn_code || '').toLowerCase().includes(q);
  });

  if (loading) return <div className="p-10 text-center font-bold text-indigo-700">Loading Inventory...</div>;

  return (
    <div className="max-w-4xl mx-auto pb-24 space-y-4">
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-900 text-white p-4 rounded-3xl shadow-xl space-y-3.5">
        <div className="flex justify-between items-center gap-2">
          <div>
            <h1 className="text-lg font-black tracking-tight">Inventory & Stock Hub</h1>
            <p className="text-[11px] text-indigo-200">Auto-syncs with bills • Low-stock alerts</p>
          </div>
          <button onClick={() => setIsModalOpen(true)} className="px-4 py-2.5 bg-white text-slate-900 rounded-2xl text-xs font-black shadow">+ Add Product</button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
            <p className="text-[10px] text-indigo-200 font-bold uppercase">Products</p>
            <p className="text-base font-black">{products.length}</p>
          </div>
          <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
            <p className="text-[10px] text-indigo-200 font-bold uppercase">Stock Value</p>
            <p className="text-base font-black">₹{stats.totalValue.toLocaleString('en-IN')}</p>
          </div>
          <div onClick={() => setOnlyLowStock(!onlyLowStock)} className={`rounded-2xl p-2.5 border cursor-pointer ${stats.lowCount > 0 ? 'bg-rose-500/30 border-rose-300/40' : 'bg-white/10 border-white/10'}`}>
            <p className="text-[10px] text-amber-200 font-bold uppercase">⚠️ Low Stock</p>
            <p className="text-base font-black">{stats.lowCount}</p>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <input type="text" placeholder="Search product, category, HSN..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="flex-1 p-2.5 bg-white border rounded-2xl text-xs font-bold outline-none" />
        <button type="button" onClick={() => setOnlyLowStock(!onlyLowStock)} className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold border ${onlyLowStock ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-slate-700'}`}>
          ⚠️ Low Stock ({stats.lowCount})
        </button>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-3xl border border-dashed">
          <p className="text-sm font-black text-slate-700">{onlyLowStock ? 'Koi bhi item Low Stock me nahi hai! 🎉' : 'Abhi koi product nahi mila.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredProducts.map((prod) => {
            const stk = Number(prod.stock ?? prod.stock_qty ?? 0);
            const alertLim = Number(prod.min_stock ?? 5);
            const isOut = stk === 0;
            const isLow = stk > 0 && stk <= alertLim;
            const gstVal = Number(prod.gst_percent ?? prod.tax_percentage ?? 0);
            const mrpVal = Number(prod.mrp || 0);
            const sellVal = Number(prod.selling_price || 0);
            const imgSrc = prod.image_url || prod.images?.[0] || getSmartCategoryVisual(prod.category || prod.name).imageUrl;

            return (
              <div key={prod.id} className={`bg-white p-3.5 rounded-3xl border shadow-sm space-y-2.5 ${isOut ? 'border-rose-300 bg-rose-50/20' : isLow ? 'border-amber-300 bg-amber-50/20' : 'border-slate-100'}`}>
                <div className="flex items-start gap-3">
                  <img src={imgSrc} alt={prod.name} className="w-16 h-16 rounded-2xl object-cover border shrink-0 bg-slate-50" />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-1">
                      <span className="text-[10px] font-extrabold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase truncate">{prod.category}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${isOut ? 'bg-rose-600 text-white' : isLow ? 'bg-amber-500 text-white' : 'bg-emerald-100 text-emerald-800'}`}>
                        {isOut ? 'Out of Stock' : isLow ? `⚠️ Low: ${stk}` : `Stock: ${stk}`}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900 mt-1 truncate">{prod.name}</h3>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-base font-black text-slate-900">₹{sellVal}</span>
                      {mrpVal > sellVal && <span className="text-xs text-slate-400 line-through">₹{mrpVal}</span>}
                      <span className="text-[10px] font-bold text-slate-500 ml-auto">GST {gstVal}% {prod.hsn_code ? `• HSN ${prod.hsn_code}` : ''}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t text-xs">
                  <span className="text-[10px] font-bold text-slate-400">Alert at ≤ {alertLim}</span>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => handleAdjustStock(prod, -1)} className="w-7 h-7 rounded-xl bg-slate-100 font-black">-</button>
                    <span className="px-2 font-black">{stk}</span>
                    <button type="button" onClick={() => handleAdjustStock(prod, 1)} className="w-7 h-7 rounded-xl bg-indigo-50 font-black text-indigo-700">+</button>
                    <button type="button" onClick={() => handleDeleteProduct(prod)} className="ml-1 px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 font-bold text-[11px]">🗑️</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-[60] overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-md p-5 shadow-2xl space-y-3 my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-black text-slate-900">Add New Product</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 font-black text-sm">✕</button>
            </div>

            <div>
              <label className="text-xs font-extrabold text-slate-700">Product Name *</label>
              <input type="text" placeholder="Product ka naam likhein..." value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className={addingCat ? 'col-span-2 bg-indigo-50/70 p-2.5 rounded-2xl border border-indigo-200' : ''}>
                <div className="flex justify-between items-center">
                  <label className="text-xs font-extrabold text-slate-700">{addingCat ? 'New Category Name' : 'Category'}</label>
                  <button type="button" onClick={() => setAddingCat(!addingCat)} className="text-[10px] font-extrabold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">
                    {addingCat ? '✕ Cancel' : '+ New'}
                  </button>
                </div>
                {addingCat ? (
                  <div className="flex gap-1.5 mt-1">
                    <input type="text" autoFocus placeholder="Nayi category ka naam..." value={customCatName} onChange={(e) => setCustomCatName(e.target.value)} className="flex-1 p-2.5 bg-white border border-indigo-300 rounded-xl text-xs font-bold" />
                    <button type="button" onClick={handleAddNewCategory} className="px-4 bg-indigo-600 text-white rounded-xl text-xs font-black">Add</button>
                  </div>
                ) : (
                  <select value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold bg-white">
                    {shopCategories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name.toLowerCase().includes('beauty') ? '✨' : c.icon} {c.name}</option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">Opening Stock</label>
                <input type="number" placeholder="0" value={newProduct.stock} onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold" />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">MRP (₹)</label>
                <input type="number" placeholder="0" value={newProduct.mrp} onChange={(e) => setNewProduct({ ...newProduct, mrp: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold" />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">Selling Price (₹) *</label>
                <input type="number" placeholder="0" value={newProduct.selling_price} onChange={(e) => setNewProduct({ ...newProduct, selling_price: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold" />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">⚠️ Low Stock Alert</label>
                <input type="number" placeholder="5" value={newProduct.low_stock_alert} onChange={(e) => setNewProduct({ ...newProduct, low_stock_alert: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold" />
              </div>

              <div>
                <label className="text-xs font-extrabold text-slate-700">GST (%)</label>
                <input type="number" step="0.01" placeholder="e.g. 18 or 2.5" list="inv-gst-list" value={newProduct.tax_percentage} onChange={(e) => setNewProduct({ ...newProduct, tax_percentage: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold" />
                <datalist id="inv-gst-list">
                  {[0, 0.25, 1, 1.5, 2, 2.5, 3, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}
                </datalist>
              </div>

              <div className="col-span-2">
                <label className="text-xs font-extrabold text-slate-700">HSN Code (Optional)</label>
                <input type="text" placeholder="Enter HSN code..." value={newProduct.hsn_code} onChange={(e) => setNewProduct({ ...newProduct, hsn_code: e.target.value })} className="w-full p-2.5 border rounded-xl mt-1 text-xs font-bold" />
              </div>
            </div>

            <div>
              <label className="text-xs font-extrabold text-slate-700">Product Photos (Optional)</label>
              <label className="mt-1 flex items-center justify-center p-3 border-2 border-dashed rounded-xl text-xs font-bold text-indigo-600 cursor-pointer bg-indigo-50/40">
                {uploading ? 'Uploading...' : `📷 Upload Photo (${productImages.length}/5)`}
                <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-2.5 bg-slate-100 rounded-xl font-bold text-xs">Cancel</button>
              <button type="button" onClick={handleAddProduct} className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl font-black text-xs shadow">Save Product</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
