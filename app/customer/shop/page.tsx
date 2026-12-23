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
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white p-4 sticky top-0 z-20 shadow-sm space-y-3">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-800">Shopping Store</h1>
          <Link href="/customer/cart" className="bg-indigo-600 text-white font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1">
            🛒 Cart ({cartCount})
          </Link>
        </div>
        <div className="relative flex items-center">
          <span className="absolute left-3.5 text-gray-400 text-sm">🔍</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search product, category, or shop..."
            className="w-full pl-9 pr-9 py-2.5 bg-gray-50 border border-gray-300 focus:border-indigo-500 focus:bg-white rounded-xl outline-none text-sm text-gray-800 font-medium transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 text-gray-400 hover:text-gray-700 text-sm font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto p-4 no-scrollbar">
        <button onClick={() => setSelectedCat(null)} className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap ${!selectedCat ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>All Products</button>
        {categories.map(c => (
          <button key={c.id} onClick={() => setSelectedCat(c.name)} className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1 ${selectedCat === c.name ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
            {c.icon} {c.name}
          </button>
        ))}
      </div>

      <div className="p-4 grid grid-cols-2 gap-3 max-w-2xl mx-auto">
        {loading ? <p className="col-span-2 text-center text-indigo-600 font-bold">Loading Products...</p> : 
         filteredProducts.length === 0 ? <p className="col-span-2 text-center text-gray-500 font-bold py-10">Is category me abhi koi product nahi hai.</p> :
         filteredProducts.map(prod => (
          <div key={prod.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
            <div className="h-32 bg-gray-50 flex items-center justify-center text-gray-400">
              {prod.name.charAt(0)}
            </div>
            <div className="p-3 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-gray-800 text-sm line-clamp-2">{prod.name}</h3>
                <p className="text-xs text-gray-500 mt-1 truncate">{prod.businesses?.name}</p>
              </div>
              <div className="mt-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-lg font-black text-gray-900">₹{prod.selling_price}</p>
                        {Number(prod.mrp) > Number(prod.selling_price) && (
                          <>
                            <span className="text-xs text-gray-400 line-through">₹{prod.mrp}</span>
                            <span className="text-[10px] font-bold text-green-700 bg-green-100 px-1.5 py-0.5 rounded">
                              {Math.round(((Number(prod.mrp) - Number(prod.selling_price)) / Number(prod.mrp)) * 100)}% OFF
                            </span>
                          </>
                        )}
                      </div>
                <p className="text-[10px] text-green-600 font-bold mb-2">In Stock ({prod.stock})</p>
                <button onClick={() => addToCart(prod)} className="w-full bg-indigo-600 text-white py-2 rounded-lg font-bold text-xs active:scale-95 transition">Add to Cart</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}