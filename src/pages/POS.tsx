import React, { useState } from "react";
import { useStore, Item } from "../store";
import { Search, ShoppingCart, X, Plus, Minus, CreditCard, Receipt, Image as ImageIcon } from "lucide-react";
import { cn } from "../utils";

interface CartItem extends Item {
  cartQuantity: number;
  salePrice: number;
}

export function POS() {
  const { items, activeShopId, addSale } = useStore();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showInvoice, setShowInvoice] = useState(false);
  const [lastSaleId, setLastSaleId] = useState("");

  const shopItems = items.filter(i => i.shopId === activeShopId && i.stockQuantity > 0);
  
  const filteredItems = shopItems.filter(item => 
    item.description.toLowerCase().includes(search.toLowerCase()) || 
    item.itemNumber.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 20); // show top 20 matches

  const addToCart = (item: Item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        if (existing.cartQuantity >= item.stockQuantity) return prev; // can't exceed stock
        return prev.map(i => i.id === item.id ? { ...i, cartQuantity: i.cartQuantity + 1 } : i);
      }
      return [...prev, { ...item, cartQuantity: 1, salePrice: item.basePrice || item.price || 0 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQ = item.cartQuantity + delta;
        if (newQ > 0 && newQ <= item.stockQuantity) {
          return { ...item, cartQuantity: newQ };
        }
      }
      return item;
    }));
  };

  const updateSalePrice = (id: string, newPrice: string) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
         return { ...item, salePrice: parseFloat(newPrice) || 0 };
      }
      return item;
    }));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(i => i.id !== id));
  };

  const total = cart.reduce((acc, item) => acc + (item.salePrice * item.cartQuantity), 0);

  const handleCheckout = () => {
    if (!activeShopId || cart.length === 0) return;
    
    // Process Sale
    const saleItems = cart.map(item => ({
      itemId: item.id,
      quantity: item.cartQuantity,
      priceAtSale: item.salePrice
    }));

    addSale({
      shopId: activeShopId,
      customerId: null, // Basic version: no customer tied
      items: saleItems,
      totalAmount: total,
    });

    setLastSaleId(Math.random().toString(36).substr(2, 9).toUpperCase());
    setShowInvoice(true);
  };

  const resetPOS = () => {
    setCart([]);
    setShowInvoice(false);
    setSearch("");
  };

  if (!activeShopId) return <div className="text-center text-[#8b8c7a] mt-10">Please select or create a shop first.</div>;

  if (showInvoice) {
    return (
      <div className="max-w-md mx-auto bg-white p-10 rounded-3xl border border-[#ede9e1] text-center shadow-sm mt-10">
         <div className="w-16 h-16 bg-[#f5f2ed] rounded-full flex items-center justify-center mx-auto mb-6">
           <Receipt className="w-8 h-8 text-[#c48d70]" />
         </div>
         <h2 className="font-serif text-3xl font-bold text-[#8b8c7a] mb-2">Sales Recorded</h2>
         <p className="text-[#8b8c7a] mb-8 text-xs uppercase tracking-widest font-bold">Record #{lastSaleId}</p>
         
         <div className="border-t border-b border-dashed border-[#e5e1da] py-6 mb-8 text-left space-y-3">
           {cart.map(item => (
             <div key={item.id} className="flex justify-between text-sm text-[#4a443f]">
               <span className="font-medium">{item.cartQuantity}x {item.description}</span>
               <span className="font-bold">${(item.salePrice * item.cartQuantity).toFixed(2)}</span>
             </div>
           ))}
           <div className="flex justify-between mt-6 pt-6 border-t border-[#ede9e1] font-bold text-lg text-[#4a443f]">
             <span>Total</span>
             <span>${total.toFixed(2)}</span>
           </div>
         </div>

         <button 
           onClick={resetPOS}
           className="w-full py-4 bg-[#8b8c7a] text-white rounded-full font-bold hover:bg-[#7a7b6a] transition-colors"
         >
           Record Another Sale
         </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 min-h-[calc(100vh-8rem)] lg:h-[calc(100vh-8rem)]">
      {/* Products Section */}
      <div className="flex-1 flex flex-col bg-white rounded-3xl border border-[#ede9e1] overflow-hidden">
        <div className="p-6 border-b border-[#ede9e1] bg-[#fcfaf7]">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-4 flex items-center">
              <Search className="w-5 h-5 text-[#8b8c7a]" />
            </span>
            <input 
              type="text" 
              placeholder="Search items to sales list..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-[#e5e1da] rounded-full text-sm focus:outline-none focus:ring-1 focus:ring-[#8b8c7a] focus:border-[#8b8c7a] text-[#4a443f]"
            />
          </div>
        </div>
        <div className="flex-1 p-4 lg:p-6 lg:overflow-y-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
            {filteredItems.map(item => (
              <button 
                key={item.id}
                onClick={() => addToCart(item)}
                className="flex flex-col text-left group bg-white border border-[#ede9e1] rounded-3xl overflow-hidden hover:border-[#c48d70] hover:shadow-sm transition-all active:scale-95"
              >
                <div className="h-32 bg-[#f5f2ed] w-full overflow-hidden flex items-center justify-center p-2">
                  {item.photoUrl ? (
                    <img src={item.photoUrl} alt="" className="w-auto h-full object-contain rounded drop-shadow-sm" />
                  ) : (
                    <div className="w-16 h-20 bg-[#e5e1da] rounded shadow-sm border border-white flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-[#8b8c7a]/30" />
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="text-[10px] uppercase font-bold tracking-tighter text-[#8b8c7a] mb-1">SKU: {item.itemNumber}</div>
                  <h3 className="font-serif font-bold text-sm text-[#4a443f] truncate mb-2">{item.description}</h3>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-bold text-[#c48d70]">${(item.basePrice || item.price || 0).toFixed(2)}</span>
                    <span className="text-[#8b8c7a] text-[10px] uppercase tracking-wider font-bold">Qty: {item.stockQuantity}</span>
                  </div>
                </div>
              </button>
            ))}
            {filteredItems.length === 0 && (
              <div className="col-span-full py-10 text-center text-[#8b8c7a] opacity-60 italic">
                No items match your search or have stock.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cart Section */}
      <div className="w-full lg:w-[400px] flex flex-col bg-white rounded-3xl border border-[#ede9e1] overflow-hidden flex-shrink-0 lg:h-full">
        <div className="p-6 bg-[#fcfaf7] border-b border-[#ede9e1] flex items-center justify-between">
          <h3 className="font-serif font-bold text-xl text-[#8b8c7a] flex items-center">
            <ShoppingCart className="w-5 h-5 mr-3 text-[#c48d70]" />
            Sales to Record
          </h3>
          <span className="bg-[#f5f2ed] text-[#8b8c7a] text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full border border-[#e5e1da]">
            {cart.reduce((a,c) => a + c.cartQuantity, 0)} items
          </span>
        </div>
        
        <div className="flex-1 lg:overflow-y-auto p-4 lg:p-6 space-y-4 max-h-[50vh] lg:max-h-none overflow-y-auto">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[#8b8c7a] opacity-50">
              <ShoppingCart className="w-12 h-12 mb-4" />
              <p className="text-center italic">Scan or search items<br/>to begin checkout</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="flex gap-4 items-center bg-[#fcfaf7] border border-[#e5e1da] p-3 rounded-2xl">
                <div className="w-14 h-14 bg-white rounded-xl overflow-hidden flex-shrink-0 p-1 border border-[#e5e1da]">
                  {item.photoUrl ? (
                    <img src={item.photoUrl} className="w-full h-full object-contain rounded" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-6 h-6 text-[#8b8c7a]/30" />
                    </div>
                  )}
                </div>
                <div className="flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm font-serif font-bold leading-tight max-w-[140px] truncate text-[#4a443f]">{item.description}</span>
                    <button onClick={() => removeFromCart(item.id)} className="text-[#8b8c7a] hover:text-red-400">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-1">
                      <span className="text-xs font-bold text-[#c48d70]">$</span>
                      <input 
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.salePrice || ''}
                        onChange={(e) => updateSalePrice(item.id, e.target.value)}
                        className="w-16 bg-white border border-[#e5e1da] rounded px-1 py-0.5 text-sm font-bold text-[#c48d70] focus:outline-none focus:border-[#c48d70]"
                      />
                    </div>
                    <div className="flex items-center bg-white border border-[#e5e1da] rounded-full px-2 py-0.5">
                      <button onClick={() => updateQuantity(item.id, -1)} className="p-1 text-[#8b8c7a] hover:text-[#c48d70] disabled:opacity-30" disabled={item.cartQuantity <= 1}>
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-6 text-center text-[#4a443f]">{item.cartQuantity}</span>
                      <button onClick={() => updateQuantity(item.id, 1)} className="p-1 text-[#8b8c7a] hover:text-[#c48d70] disabled:opacity-30" disabled={item.cartQuantity >= item.stockQuantity}>
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-[#fcfaf7] border-t border-[#ede9e1] space-y-4">
          <div className="flex justify-between text-xl font-serif font-bold text-[#4a443f] pt-4 border-t border-[#e5e1da]">
            <span>Total Sales</span>
            <span className="text-[#c48d70]">${total.toFixed(2)}</span>
          </div>
          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0}
            className="w-full mt-2 flex items-center justify-center space-x-2 py-4 bg-[#8b8c7a] hover:bg-[#7a7b6a] disabled:bg-[#e5e1da] disabled:text-[#8b8c7a] disabled:cursor-not-allowed text-white rounded-full font-bold transition-colors"
          >
            <CreditCard className="w-5 h-5" />
            <span>Record into System</span>
          </button>
        </div>
      </div>
    </div>
  );
}
