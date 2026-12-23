'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function CustomerShopPage() {
  const supabase = createClient();
  const router = useRouter();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCartCount(cart.length);

    const fetchData = async () => {
      try {
        const cachedCats = localStorage.getItem('vs_shop_cats');
        const cachedProds = localStorage.getItem('vs_shop_prods');
        if (cachedCats) setCategories(JSON.parse(cachedCats));
        if (cachedProds) {
          setProducts(JSON.parse(cachedProds));
          setLoading(false);
        }
      } catch (e) {}

      const { data: cats } = await supabase.from('shop_categories').select('*').eq('is_active', true);
      if (cats) {
        setCategories(cats);
        try { localStorage.setItem('vs_shop_cats', JSON.stringify(cats)); } catch (e) {}
      }

      const { data: prods } = await supabase.from('products').select('*, businesses(name, city, id)').eq('is_active', true);
      if (prods) {
        setProducts(prods);
        try { localStorage.setItem('vs_shop_prods', JSON.stringify(prods)); } catch (e) {}
      }
      setLoading(false);
    };
    fetchData();
  }, [supabase]);

  const addToCart = (product: any) => {
    const availStock = Number(product.stock) || 0;
    if (availStock <= 0) return alert("Yeh item Out of Stock hai!");
    let cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const existing = cart.find((item: any) => item.id === product.id);
    const currentQty = existing ? existing.qty : 0;
    if (currentQty + 1 > availStock) {
      return alert(`Stock me sirf ${availStock} items hi available hain!`);
    }
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ ...product, qty: 1 });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    setCartCount(cart.length);
    alert(`${product.name} added to cart!`);
  };

  const filteredProducts = products.filter(p => {
    const matchCat = !selectedCat || (p.category || "").toLowerCase() === selectedCat.toLowerCase();
    const q = searchQuery.trim().toLowerCase();
    const matchSearch = !q ||
      (p.name || "").toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q) ||
      (p.businesses?.name || "").toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-4 pt-5 pb-6 rounded-b-3xl shadow-xl sticky top-0 z-20 space-y-3.5">
        <div className="flex justify-between items-center max-w-2xl mx-auto">
          <div className="flex items-center gap-2.5">
            <button onClick={() => router.back()} className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white font-bold active:scale-95">
              &#8592;
            </button>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">VyapaarSetu Store</h1>
              <p className="text-[11px] text-amber-300 font-medium">Best Local Deals &bull; Fast Delivery</p>
            </div>
          </div>
          <Link href="/customer/cart" className="bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-extrabold text-xs px-3.5 py-2 rounded-xl shadow-md flex items-center gap-1.5 active:scale-95 transition">
            <span>Cart</span>
            <span className="bg-slate-900 text-amber-400 px-1.5 py-0.5 rounded-md text-[10px]">{cartCount}</span>
          </Link>
        </div>

        <div className="relative flex items-center max-w-2xl mx-auto">
          <span className="absolute left-3.5 text-slate-400 text-xs font-bold">SEARCH</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Product, category, ya shop khojein..."
            className="w-full pl-16 pr-9 py-2.5 bg-white text-slate-900 placeholder-slate-400 rounded-xl shadow-inner outline-none text-sm font-semibold focus:ring-2 focus:ring-amber-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 text-slate-500 hover:text-slate-900 text-sm font-black"
            >
              &#10005;
            </button>
          )}
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4">
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            onClick={() => setSelectedCat(null)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shadow-sm transition ${!selectedCat ? "bg-slate-900 text-amber-400 border border-slate-900" : "bg-white text-slate-700 border border-slate-200"}`}
          >
            All Products
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCat(c.name)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5 shadow-sm transition ${selectedCat === c.name ? "bg-slate-900 text-amber-400 border border-slate-900" : "bg-white text-slate-700 border border-slate-200"}`}
            >
              <span>{c.icon}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          {loading ? (
            <p className="col-span-2 text-center py-12 text-indigo-700 font-bold text-sm">Products load ho rahe hain...</p>
          ) : filteredProducts.length === 0 ? (
            <div className="col-span-2 bg-white rounded-2xl p-8 text-center border border-slate-200 shadow-sm">
              <p className="text-slate-600 font-bold text-sm">Is category ya search me abhi koi product nahi hai.</p>
            </div>
          ) : (
            filteredProducts.map((prod) => {
              const mrp = Number(prod.mrp) || 0;
              const sp = Number(prod.selling_price) || 0;
              const off = mrp > sp ? Math.round(((mrp - sp) / mrp) * 100) : 0;
              const imgUrl = prod.image_url || (Array.isArray(prod.images) ? prod.images[0] : null);
              return (
                <div key={prod.id} className="bg-white rounded-2xl shadow-sm hover:shadow-md border border-slate-200/80 overflow-hidden flex flex-col justify-between transition">
                  <div className="relative h-32 bg-gradient-to-br from-indigo-50 via-slate-100 to-amber-50 flex items-center justify-center overflow-hidden">
                    {off > 0 && (
                      <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-lg shadow">
                        {off}% OFF
                      </span>
                    )}
                    <span className="absolute top-2 right-2 bg-white/90 text-slate-700 text-[9px] font-bold px-2 py-0.5 rounded-md border border-slate-200">
                      {prod.category || "Item"}
                    </span>
                    {imgUrl ? (
                      <img src={imgUrl} alt={prod.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-800 to-indigo-900 text-amber-400 flex items-center justify-center text-2xl font-black shadow-md">
                        {(prod.name || "P").charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm line-clamp-2 leading-snug">{prod.name}</h3>
                      <p className="text-[11px] font-semibold text-indigo-700 mt-1 truncate">
                        {prod.businesses?.name || "Verified Store"}{prod.businesses?.city ? ` • ${prod.businesses.city}` : ""}
                      </p>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-100">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <p className="text-base font-black text-slate-900">₹{sp}</p>
                        {off > 0 && (
                          <span className="text-xs text-slate-400 line-through font-medium">₹{mrp}</span>
                        )}
                      </div>
                      <p className="text-[10px] text-emerald-700 font-bold mt-0.5 mb-2">
                        {Number(prod.stock) > 0 ? `In Stock (${prod.stock})` : "Out of Stock"}
                      </p>
                      <button
                        onClick={() => addToCart(prod)}
                        className="w-full bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-indigo-900 hover:to-slate-900 text-amber-400 py-2 rounded-xl font-extrabold text-xs shadow-sm active:scale-95 transition"
                      >
                        + Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
