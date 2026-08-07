import { Outlet, Link, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { useStore } from "../store";
import { BarChart3, Package, ShoppingCart, Settings as SettingsIcon } from "lucide-react";
import { cn } from "../utils";

const navItems = [
  { name: "Dashboard", path: "/", icon: BarChart3 },
  { name: "Inventory", path: "/inventory", icon: Package },
  { name: "Sales", path: "/pos", icon: ShoppingCart },
  { name: "Settings", path: "/settings", icon: SettingsIcon },
];

export function Layout() {
  const { shops, activeShopId, setActiveShopId } = useStore();
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-[#fdfbf7] text-[#4a443f] font-sans">
      <Sidebar />
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <header className="h-20 bg-white border-b border-[#e5e1da] sticky top-0 z-10 px-4 md:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center md:hidden">
             <h1 className="font-serif text-lg font-bold tracking-tight text-[#8b8c7a] leading-tight">
               Boutique<br/><span className="text-[#c48d70]">Inventory</span>
             </h1>
          </div>
          <div className="ml-auto flex items-center space-x-4">
            {shops.length > 0 ? (
              <select 
                className="bg-[#f5f2ed] border-none text-[#4a443f] text-sm font-semibold rounded-full px-4 py-2 outline-none focus:ring-1 focus:ring-[#8b8c7a] max-w-[140px] md:max-w-none"
                value={activeShopId || ""}
                onChange={(e) => setActiveShopId(e.target.value)}
              >
                <option value="" disabled>Select a Shop</option>
                {shops.map(s => (
                  <option key={s.id} value={s.id} className="truncate">{s.name}</option>
                ))}
              </select>
            ) : (
              <span className="text-xs md:text-sm font-semibold text-[#8b8c7a] bg-[#f5f2ed] px-3 md:px-4 py-2 rounded-full whitespace-nowrap">
                Add a shop →
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-20 md:pb-8">
          <Outlet />
        </main>
        
        {/* Mobile Navigation */}
        <nav 
          className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[#e5e1da] flex justify-around items-center z-50 transition-all shadow-[0_-2px_10px_rgba(0,0,0,0.02)]"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)', height: 'calc(4.5rem + env(safe-area-inset-bottom))' }}
        >
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || 
                            (item.path !== "/" && location.pathname.startsWith(item.path));
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={cn(
                  "flex flex-col items-center justify-center w-full h-full transition-all duration-200",
                  isActive ? "text-[#c48d70]" : "text-[#8b8c7a] hover:text-[#4a443f] active:scale-95"
                )}
              >
                <div className={cn(
                  "p-1.5 rounded-full mb-0.5 transition-all duration-300",
                  isActive ? "bg-[#c48d70]/10 scale-110" : "bg-transparent"
                )}>
                  <Icon className={cn("w-[22px] h-[22px]", isActive && "fill-[#c48d70]/20")} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                <span className={cn(
                  "text-[10px] uppercase tracking-wider transition-all duration-300",
                  isActive ? "font-extrabold" : "font-bold opacity-70"
                )}>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
