import React, { useState } from "react";
import { useStore } from "../store";
import { Store, Tag, Plus, Trash2 } from "lucide-react";

export function Settings() {
  const { shops, categories, addShop, deleteShop, addCategory, activeShopId } = useStore();
  
  const [newShopName, setNewShopName] = useState("");
  const [newShopLocation, setNewShopLocation] = useState("");
  
  const [newCatName, setNewCatName] = useState("");
  const [newCatPrefix, setNewCatPrefix] = useState("");

  const handleAddShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShopName || !newShopLocation) return;
    addShop({ name: newShopName, location: newShopLocation });
    setNewShopName("");
    setNewShopLocation("");
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName || !newCatPrefix) return;
    addCategory({ name: newCatName, prefix: newCatPrefix.toUpperCase() });
    setNewCatName("");
    setNewCatPrefix("");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      <div>
        <h2 className="font-serif text-3xl font-bold text-[#8b8c7a] mb-2">Settings</h2>
        <p className="text-[#8b8c7a] opacity-70">Manage your shops and item categories.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        
        {/* Shops Section */}
        <section className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden">
          <div className="p-6 border-b border-[#ede9e1] flex items-center space-x-3 bg-[#fcfaf7]">
             <Store className="w-5 h-5 text-[#c48d70]" />
             <h3 className="font-serif text-lg font-bold text-[#4a443f]">Your Shops</h3>
          </div>
          
          <div className="p-6">
            <form onSubmit={handleAddShop} className="mb-8 space-y-3">
              <div>
                <input 
                  type="text" placeholder="Shop Name (e.g. Downtown Boutique)" required
                  value={newShopName} onChange={e => setNewShopName(e.target.value)}
                  className="w-full px-4 py-2 border border-[#e5e1da] rounded-xl text-sm mb-3 bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                />
                <input 
                  type="text" placeholder="Location" required
                  value={newShopLocation} onChange={e => setNewShopLocation(e.target.value)}
                  className="w-full px-4 py-2 border border-[#e5e1da] rounded-xl text-sm bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                />
              </div>
              <button type="submit" className="w-full flex items-center justify-center py-2.5 bg-[#f5f2ed] text-[#8b8c7a] border border-[#e5e1da] rounded-xl text-sm font-bold hover:bg-[#e5e1da] transition">
                <Plus className="w-4 h-4 mr-2" /> Add Shop
              </button>
            </form>

            <div className="space-y-4">
              {shops.map(shop => (
                <div key={shop.id} className="flex items-center justify-between p-4 border border-[#e5e1da] bg-[#fcfaf7] rounded-2xl">
                  <div>
                    <div className="font-bold text-[#4a443f]">{shop.name} {shop.id === activeShopId && <span className="ml-2 text-[10px] bg-[#f5f2ed] border border-[#e5e1da] text-[#c48d70] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">Active</span>}</div>
                    <div className="text-xs text-[#8b8c7a] mt-1">{shop.location}</div>
                  </div>
                  <button 
                    onClick={() => {
                      if(window.confirm('Delete shop and all its items/sales?')) deleteShop(shop.id);
                    }}
                    className="p-2 text-[#8b8c7a] hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {shops.length === 0 && <p className="text-sm text-[#8b8c7a] italic text-center">No shops created yet.</p>}
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden">
          <div className="p-6 border-b border-[#ede9e1] flex items-center space-x-3 bg-[#fcfaf7]">
             <Tag className="w-5 h-5 text-[#c48d70]" />
             <h3 className="font-serif text-lg font-bold text-[#4a443f]">Categories</h3>
          </div>
          
          <div className="p-6">
            <form onSubmit={handleAddCategory} className="mb-8 space-y-3 flex gap-3 items-start">
              <div className="flex-1 space-y-3">
                <input 
                  type="text" placeholder="Cat Name (e.g. Dresses)" required
                  value={newCatName} onChange={e => setNewCatName(e.target.value)}
                  className="w-full px-4 py-2 border border-[#e5e1da] rounded-xl text-sm bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                />
                <input 
                  type="text" placeholder="Prefix (e.g. DRS)" required maxLength={4}
                  value={newCatPrefix} onChange={e => setNewCatPrefix(e.target.value)}
                  className="w-full px-4 py-2 border border-[#e5e1da] rounded-xl text-sm uppercase bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a]"
                />
              </div>
              <button type="submit" className="h-[92px] px-5 flex flex-col items-center justify-center bg-[#f5f2ed] border border-[#e5e1da] text-[#8b8c7a] rounded-2xl text-sm font-bold hover:bg-[#e5e1da] transition whitespace-nowrap">
                <Plus className="w-5 h-5 mb-1" /> Add
              </button>
            </form>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {categories.map(cat => (
                <div key={cat.id} className="flex items-center justify-between p-4 border border-[#e5e1da] rounded-2xl bg-[#fcfaf7]">
                  <div className="font-bold text-sm text-[#4a443f]">{cat.name}</div>
                  <div className="text-[10px] uppercase font-bold tracking-wider bg-white border border-[#e5e1da] px-2 py-1 rounded-md text-[#c48d70]">{cat.prefix}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
