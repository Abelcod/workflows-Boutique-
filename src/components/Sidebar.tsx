import { 
  BarChart3, 
  Package, 
  ShoppingCart, 
  Settings 
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "../utils";

const navItems = [
  { name: "Dashboard", path: "/", icon: BarChart3 },
  { name: "Inventory", path: "/inventory", icon: Package },
  { name: "Record Sales", path: "/pos", icon: ShoppingCart },
  { name: "Settings", path: "/settings", icon: Settings },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <div className="w-64 bg-white border-r border-[#e5e1da] hidden md:flex flex-col h-screen sticky top-0">
      <div className="p-8">
        <h1 className="text-2xl font-serif font-bold tracking-tight text-[#8b8c7a]">
          Boutique <span className="text-[#c48d70]">Inventory</span>
        </h1>
        <p className="text-xs uppercase tracking-widest mt-1 opacity-60 text-[#8b8c7a]">Manager</p>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || 
                          (item.path !== "/" && location.pathname.startsWith(item.path));
          
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              to={item.path}
              className={cn(
                "flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors font-semibold",
                isActive 
                  ? "bg-[#f5f2ed] text-[#8b8c7a]" 
                  : "text-[#8b8c7a] opacity-80 hover:bg-[#f9f7f4] hover:opacity-100"
              )}
            >
              <Icon className={cn("w-5 h-5", !isActive && "opacity-40")} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-6 mt-auto">
        <div className="bg-[#f5f2ed] p-4 rounded-2xl">
          <p className="text-xs font-semibold opacity-50 uppercase mb-2 text-[#8b8c7a]">Store Profile</p>
          <p className="font-serif italic text-[#4a443f]">Admin Mode</p>
          <p className="text-xs opacity-50 text-[#c48d70] font-semibold mt-1">Full Access</p>
        </div>
      </div>
    </div>
  );
}
