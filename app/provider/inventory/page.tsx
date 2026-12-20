'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getCurrentBusinessId } from '@/lib/business'

type Product = {
  id: string;
  name: string;
  category: string;
  purchase_price: number;
  selling_price: number;
  stock: number;
  tax_percentage: number | string;
  hsn_code?: string;
}

export default function ProviderInventoryPage() {
  const supabase = createClient();
  const activeId = getCurrentBusinessId();

  const [products, setProducts] = useState<Product[]>([]);
  const [shopCategories, setShopCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [addingCat, setAddingCat] = useState(false);
  const [customCatName, setCustomCatName] = useState("");
  const [newProduct, setNewProduct] = useState({
    name: '', category: '', purchase_price: '', mrp: '', selling_price: '', stock: '', max_stock: '', description: '', tax_percentage: '', hsn_code: ''
  });

  const toggleCustomerVisibility = async (item: any) => {
    const next = item.show_to_customer === false ? true : false;
    await supabase.from("products").update({ show_to_customer: next }).eq("id", item.id);
    setProducts((prev: any[]) => prev.map((x) => (x.id === item.id ? { ...x, show_to_customer: next } : x)));
  };

  const updateWholesaleRate = async (item: any) => {
    const val = prompt(`Wholesale Rate for ${item.name} (Current: ₹${item.wholesale_price || 0}):`, String(item.wholesale_price || item.purchase_price || ""));
    if (val === null) return;
    const num = Number(val);
    if (isNaN(num) || num < 0) return alert("Valid rate daalein");
    await supabase.from("products").update({ wholesale_price: num, show_in_b2b: true }).eq("id", item.id);
    setProducts((prev: any[]) => prev.map((x) => (x.id === item.id ? { ...x, wholesale_price: num } : x)));
    alert("✅ Wholesale Rate updated!");
  };

  const fetchData = async () => {
    if (!activeId) { setLoading(false); return; }
    setLoading(true);
    
    // 1. Fetch Products
    const { data: prodData } = await supabase
      .from('products')
      .select('*')
      .eq('business_id', activeId)
      .order('created_at', { ascending: false });
    if (prodData) setProducts(prodData as any);

    // 2. Fetch Shop Categories (Medicines, Fashion, etc.)
    const { data: catData } = await supabase
      .from('shop_categories')
      .select('*')
      .eq('is_active', true)
      .order('name');
    if (catData) {
      setShopCategories(catData);
      // Default category set karein pehli category
      if (catData.length > 0 && !newProduct.category) {
        setNewProduct(prev => ({ ...prev, category: catData[0].name }));
      }
    }

    setLoading(false);
  };

  useEffect(() => { setProductImages([]);
      fetchData(); }, [activeId]);

  // --- ADD PRODUCT ---
  const [productImages, setProductImages] = useState<string[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (productImages.length + files.length > 5) {
      alert("आप अधिकतम 5 फोटो ही अपलोड कर सकते हैं!");
      return;
    }
    setUploadingPhotos(true);
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split(".").pop() || "jpg";
        const fileName = `products/${activeId || "item"}-${Date.now()}-${i}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("business-assets")
          .upload(fileName, file);
        if (upErr) {
          alert("Photo upload error: " + upErr.message);
          continue;
        }
        const { data } = supabase.storage.from("business-assets").getPublicUrl(fileName);
        if (data?.publicUrl) uploadedUrls.push(data.publicUrl);
      }
      setProductImages((prev) => [...prev, ...uploadedUrls].slice(0, 5));
    } finally {
      setUploadingPhotos(false);
      e.target.value = "";
    }
  };

  
  const handleAddNewCategory = async () => {
    const clean = customCatName.trim();
    if (!clean) return alert("Category ka naam likhein");
    const { data, error } = await supabase
      .from("shop_categories")
      .insert([{ name: clean, icon: "📦", is_active: true }])
      .select()
      .single();
    if (!error && data) {
      setShopCategories((prev) => [...prev, data]);
      setNewProduct((prev) => ({ ...prev, category: data.name }));
    } else {
      setShopCategories((prev) => [...prev, { id: "TMP-" + Date.now(), name: clean, icon: "📦" }]);
      setNewProduct((prev) => ({ ...prev, category: clean }));
    }
    setCustomCatName("");
    setAddingCat(false);
  };

  const handleAddProduct = async () => {
    const stk = Number(newProduct.stock) || 0;
    const maxStk = Number(newProduct.max_stock) || 0;
    if (maxStk > 0 && stk > maxStk) return alert("Stock limit (" + maxStk + ") se zyada item add nahi kar sakte!");
    if (!newProduct.name || !newProduct.selling_price) return alert("Name & Selling Price required");
    if (!activeId) return alert("Business ID missing");

    const { error } = await supabase.from('products').insert([{
      business_id: activeId,
      name: newProduct.name,
      category: newProduct.category,
      purchase_price: Number(newProduct.purchase_price) || 0,
      mrp: Number(newProduct.mrp) || Number(newProduct.selling_price),
        selling_price: Number(newProduct.selling_price),
      stock: Number(newProduct.stock) || 0,
        stock_qty: Number(newProduct.stock) || 0,
        max_stock: Number(newProduct.max_stock) || Number(newProduct.stock) || 0,
        description: newProduct.description || '',
      tax_percentage: Number(newProduct.tax_percentage) || 0,
      gst_percent: Number(newProduct.tax_percentage) || 0,
      hsn_code: (newProduct.hsn_code || "").trim() || null,
      unit: 'pcs',
      image_url: productImages[0] || null,
      images: productImages
    }]);

    if (!error) {
      setIsModalOpen(false);
      setNewProduct({ name: '', category: shopCategories[0]?.name || '', purchase_price: '', selling_price: '', stock: '', tax_percentage: '', hsn_code: '' });
      fetchData();
    } else {
      alert("Error adding product: " + error.message);
    }
  };

  if (loading) return <div className="text-center py-20 font-bold text-blue-600">Loading Inventory...</div>;

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-5 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Inventory & Products</h1>
          <p className="text-sm text-gray-500">Manage your shop products and spare parts</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)} 
          className="w-full md:w-auto bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:bg-blue-700 transition"
        >
          + Add Product
        </button>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
          <div className="text-5xl mb-4">📦</div>
          <p className="text-gray-800 font-bold text-lg">Aapka inventory khali hai.</p>
          <p className="text-gray-500 text-sm mt-1">Naye products add karne ke liye upar button dabayein.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product) => (
            <div key={product.id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md uppercase tracking-wider">{product.category}</span>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${product.stock > 5 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                  Stock: {product.stock}
                </span>
              </div>
              <h3 className="font-bold text-lg text-gray-800">{product.name}</h3>
              
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm bg-gray-50 p-3 rounded-xl border border-gray-100">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-0.5">Selling Price</p>
                  <p className="font-bold text-gray-800">₹{product.selling_price}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-0.5">GST</p>
                  <p className="font-bold text-gray-800">{product.tax_percentage}%</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= ADD PRODUCT MODAL ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Add New Product</h2>
            
            <div className="space-y-3">
              <div>
                <label className="text-sm font-bold text-gray-700">Product Name *</label>
                <input type="text" placeholder="Product ka naam likhein..." value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className={addingCat ? "col-span-2 bg-indigo-50/70 p-3 rounded-2xl border border-indigo-200" : ""}>
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-bold text-gray-700">{addingCat ? "New Category Name" : "Category"}</label>
                    <button type="button" onClick={() => setAddingCat(!addingCat)} className="text-[11px] font-extrabold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">
                      {addingCat ? "✕ Cancel" : "+ New"}
                    </button>
                  </div>
                  {addingCat ? (
                    <div className="flex gap-1.5 mt-1">
                      <input type="text" autoFocus placeholder="Nayi category ka naam likhein..." value={customCatName} onChange={(e) => setCustomCatName(e.target.value)} className="flex-1 p-3 bg-white border border-indigo-300 rounded-xl text-sm font-bold text-gray-900 outline-none" />
                      <button type="button" onClick={handleAddNewCategory} className="px-5 bg-indigo-600 text-white rounded-xl text-sm font-black">Add</button>
                    </div>
                  ) : (
                    <select value={newProduct.category} onChange={(e) => setNewProduct({...newProduct, category: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none bg-white focus:ring-2 focus:ring-blue-500">
                      {shopCategories.map(c => (
                        <option key={c.id} value={c.name}>{c.name.toLowerCase().includes("beauty") ? "✨" : c.icon} {c.name}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-700">Opening Stock</label>
                  <input type="number" placeholder="0" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-bold text-gray-700">MRP (₹)</label>
                  <input type="number" placeholder="0" value={newProduct.mrp} onChange={e => setNewProduct({...newProduct, mrp: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-700">Selling Price (₹) *</label>
                  <input type="number" placeholder="0" value={newProduct.selling_price} onChange={e => setNewProduct({...newProduct, selling_price: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-bold text-gray-700">Max Stock Limit</label>
                  <input type="number" placeholder="Max allowed" value={newProduct.max_stock} onChange={e => setNewProduct({...newProduct, max_stock: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-700">GST (%)</label>
                  <input type="number" step="0.01" min="0" max="100" placeholder="e.g. 18 or 2.5" list="inv-gst-list" value={newProduct.tax_percentage} onChange={(e) => setNewProduct({...newProduct, tax_percentage: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none bg-white focus:ring-2 focus:ring-blue-500" />
                  <datalist id="inv-gst-list">
                    {[0, 0.25, 1, 1.5, 2, 2.5, 3, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
                  </datalist>
                </div>
                <div className="col-span-2">
                  <label className="text-sm font-bold text-gray-700">HSN Code (Optional)</label>
                  <input type="text" placeholder="Enter product HSN code..." value={newProduct.hsn_code || ""} onChange={(e) => setNewProduct({...newProduct, hsn_code: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none bg-white focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
            </div>

            <div>
                <label className="text-sm font-bold text-gray-700">Product Details / Description</label>
                <textarea rows={2} placeholder="Size, weight, expiry, ya item ki khas jankari likhein..." value={newProduct.description || ""} onChange={e => setNewProduct({...newProduct, description: e.target.value})} className="w-full p-3 border border-gray-300 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="pt-2">
              <label className="block text-sm font-bold text-gray-700 mb-1">
                Product Photos (Max 5 Photos)
              </label>
              <div className="flex flex-wrap gap-2 mb-2">
                {productImages.map((url, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                    <img src={url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setProductImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 bg-red-600 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {productImages.length < 5 && (
                  <label className="w-16 h-16 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 flex flex-col items-center justify-center cursor-pointer hover:bg-blue-100/50 transition">
                    <span className="text-lg text-blue-600 font-bold">+</span>
                    <span className="text-[9px] font-semibold text-blue-600">
                      {uploadingPhotos ? "..." : `${productImages.length}/5`}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingPhotos}
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex gap-3 pt-6">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 bg-gray-100 py-3 rounded-xl font-bold text-gray-700 hover:bg-gray-200 transition">Cancel</button>
              <button onClick={handleAddProduct} className="flex-1 bg-blue-600 py-3 rounded-xl font-bold text-white hover:bg-blue-700 shadow-md transition">Save Product</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}