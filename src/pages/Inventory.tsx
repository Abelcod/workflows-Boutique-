import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { Search, Package, Image as ImageIcon, Edit2 } from "lucide-react";
import { cn } from "../utils";

export function Inventory() {
  const { items, categories, activeShopId } = useStore();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const shopItems = items.filter(i => i.shopId === activeShopId);
  
  const filteredItems = shopItems.filter(item => {
    const matchesSearch = item.description.toLowerCase().includes(search.toLowerCase()) || 
                          item.itemNumber.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!activeShopId) return <div className="text-center text-[#8b8c7a] mt-10">Please select or create a shop first.</div>;

  return (
    <div className="space-y-8 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full max-w-md">
          <span className="absolute inset-y-0 left-0 pl-4 flex items-center">
            <Search className="h-5 w-5 text-[#8b8c7a]" />
          </span>
          <input 
            type="text" 
            placeholder="Search inventory or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="block w-full pl-12 pr-4 py-2.5 border border-[#e5e1da] rounded-full leading-5 bg-[#fcfaf7] focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a] sm:text-sm text-[#4a443f]"
          />
        </div>
        <Link 
          to="/inventory/new" 
          className="bg-[#8b8c7a] text-white text-sm font-semibold px-6 py-2.5 rounded-full hover:bg-[#7a7b6a] transition-colors whitespace-nowrap"
        >
          Register Item
        </Link>
      </div>

      <div className="flex items-center justify-between mb-2 overflow-x-auto pb-2">
        <div className="flex space-x-2">
          <button 
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors",
              selectedCategory === "all" ? "bg-[#8b8c7a] text-white" : "bg-white border border-[#e5e1da] text-[#8b8c7a] hover:bg-[#fcfaf7]"
            )}
          >
            All Items
          </button>
          {categories.map(c => (
            <button 
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors",
                selectedCategory === c.id ? "bg-[#8b8c7a] text-white" : "bg-white border border-[#e5e1da] text-[#8b8c7a] hover:bg-[#fcfaf7]"
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
        <p className="text-sm italic opacity-50 whitespace-nowrap ml-4 text-[#8b8c7a]">
          Showing {filteredItems.length} items
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 overflow-y-auto pb-8">
        {filteredItems.length > 0 ? (
          filteredItems.map(item => (
             <div key={item.id} className="bg-white rounded-3xl border border-[#ede9e1] overflow-hidden group flex flex-row md:flex-col h-32 md:h-auto">
               <div className="w-32 md:w-full h-full md:h-48 bg-[#f5f2ed] flex items-center justify-center relative p-2 md:p-4 shrink-0">
                 {item.photoUrl ? (
                   <img src={item.photoUrl} alt={item.description} className="w-full h-full object-contain rounded md:rounded-lg shadow-sm" />
                 ) : (
                   <div className="w-16 h-20 md:w-24 md:h-32 bg-[#e5e1da] rounded md:rounded-lg shadow-sm border border-white flex items-center justify-center text-[#8b8c7a]/30">
                     <ImageIcon className="w-6 h-6 md:w-8 md:h-8" />
                   </div>
                 )}
                 <span className="absolute top-2 left-2 md:top-3 md:left-3 bg-white px-2 py-0.5 md:py-1 rounded-full text-[8px] md:text-[10px] font-bold uppercase tracking-tighter text-[#4a443f] shadow-sm">
                   {item.itemNumber}
                 </span>
               </div>
               <div className="p-3 md:p-5 flex-1 flex flex-col justify-center md:block">
                 <div className="flex justify-between items-start mb-1 md:mb-2">
                   <h4 className="font-serif font-bold text-sm md:text-lg leading-tight text-[#4a443f] line-clamp-2 md:truncate pr-2" title={item.description}>{item.description}</h4>
                   <Link to={`/inventory/edit/${item.id}`} className="p-2 -mt-2 -mr-2 bg-[#fcfaf7] rounded-full border border-[#ede9e1] md:p-0 md:bg-transparent md:border-none md:mt-0 md:mr-0 text-[#8b8c7a] hover:text-[#c48d70] flex-shrink-0">
                     <Edit2 className="w-4 h-4 md:w-5 md:h-5" />
                   </Link>
                 </div>
                 <div className="flex flex-col md:flex-row md:justify-between md:items-center text-[10px] md:text-xs mb-2 md:mb-4 space-y-1 md:space-y-0">
                   <div>
                     <span className="text-[#8b8c7a]">Cost: </span>
                     <span className="font-bold text-[#4a443f]">${(item.costPrice || 0).toFixed(2)}</span>
                   </div>
                   <div>
                     <span className="text-[#8b8c7a] md:ml-2">Base: </span>
                     <span className="font-bold text-[#c48d70]">${(item.basePrice || item.price || 0).toFixed(2)}</span>
                   </div>
                 </div>
                 <div className="flex justify-between items-center mt-auto md:mt-0">
                   <span className={cn(
                     "px-2 py-1 text-[8px] md:text-[10px] font-bold uppercase tracking-tighter rounded",
                     item.stockQuantity > 5 ? "bg-[#f5f2ed] text-[#8b8c7a]" : 
                     item.stockQuantity > 0 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"
                   )}>
                     Stock: {item.stockQuantity}
                   </span>
                 </div>
               </div>
             </div>
          ))
        ) : (
          <div className="col-span-full py-20 text-center text-[#8b8c7a]">
            <Package className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-serif font-bold text-[#4a443f]">No items found</p>
            <p className="text-sm opacity-80">Try adjusting your filters or add a new item.</p>
          </div>
        )}
      </div>
    </div>
  );
}
