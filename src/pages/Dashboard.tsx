import { useStore } from "../store";
import { format } from "date-fns";
import { Store } from "lucide-react";

export function Dashboard() {
  const { items, sales, activeShopId } = useStore();

  const shopItems = items.filter(i => i.shopId === activeShopId);
  const shopSales = sales.filter(s => s.shopId === activeShopId);

  const totalStock = shopItems.reduce((acc, item) => acc + item.stockQuantity, 0);
  const totalValue = shopItems.reduce((acc, item) => acc + ((item.basePrice || item.price || 0) * item.stockQuantity), 0);
  const totalRevenue = shopSales.reduce((acc, sale) => acc + sale.totalAmount, 0);
  
  const recentSales = [...shopSales].sort((a, b) => b.date - a.date).slice(0, 5);

  if (!activeShopId) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto">
        <div className="bg-[#f5f2ed] p-6 rounded-3xl text-[#c48d70] mb-6 border border-[#ede9e1]">
          <Store className="w-12 h-12" />
        </div>
        <h2 className="text-3xl font-serif font-bold text-[#8b8c7a] mb-2">Welcome</h2>
        <p className="text-[#8b8c7a] opacity-80">Let's get started by creating your first shop location in the settings.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h2 className="font-serif text-3xl font-bold text-[#8b8c7a]">Dashboard Overview</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard title="Total Revenue" value={`$${totalRevenue.toFixed(2)}`} />
        <StatCard title="Total Stock Items" value={totalStock.toString()} />
        <StatCard title="Inventory Value" value={`$${totalValue.toFixed(2)}`} />
        <StatCard title="Sales Count" value={shopSales.length.toString()} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-[#ede9e1] p-4 sm:p-8">
           <h3 className="font-serif text-xl font-bold text-[#4a443f] mb-6">Recent Transactions</h3>
           {recentSales.length > 0 ? (
             <div className="space-y-4">
               {recentSales.map(sale => (
                 <div key={sale.id} className="flex items-center justify-between p-4 rounded-2xl bg-[#fcfaf7] border border-[#ede9e1] hover:bg-[#f5f2ed] transition-colors">
                   <div className="flex flex-col">
                     <span className="font-bold text-[#4a443f] text-sm">Sale #{sale.id.slice(0,8)}</span>
                     <span className="text-xs text-[#8b8c7a] mt-1 pr-2">{format(sale.date, 'MMM dd, yyyy - h:mm a')}</span>
                   </div>
                   <div className="text-right">
                     <div className="font-serif font-bold text-[#c48d70]">${sale.totalAmount.toFixed(2)}</div>
                     <div className="text-[10px] uppercase tracking-widest font-bold text-[#8b8c7a] mt-1">{sale.items.length} items</div>
                   </div>
                 </div>
               ))}
             </div>
           ) : (
             <div className="text-center py-12 text-[#8b8c7a] opacity-60">
                No recent sales. Time to make some magic! ✨
             </div>
           )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value }: { title: string, value: string }) {
  return (
    <div className="bg-white p-5 rounded-3xl border border-[#ede9e1] flex flex-col justify-center">
      <p className="text-xs font-bold text-[#c48d70] uppercase mb-1 tracking-wider">{title}</p>
      <h3 className="text-3xl font-serif font-bold text-[#4a443f]">{value}</h3>
    </div>
  );
}
