import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Inventory } from "./pages/Inventory";
import { AddItem } from "./pages/AddItem";
import { EditItem } from "./pages/EditItem";
import { POS } from "./pages/POS";
import { Sync } from "./pages/Sync";
import { Settings } from "./pages/Settings";
import { DeviceNotificationBridge } from "./components/DeviceNotificationBridge";
import React, { useEffect } from "react";
import { useStore } from "./store";

function AppInitializer({ children }: { children: React.ReactNode }) {
  const { shops, activeShopId, setActiveShopId, categories, addCategory } = useStore();

  useEffect(() => {
    // Set first shop as active if none selected
    if (shops.length > 0 && !activeShopId) {
      setActiveShopId(shops[0].id);
    }
  }, [shops, activeShopId, setActiveShopId]);

  useEffect(() => {
    // Seed default categories if none exist
    if (categories.length === 0) {
      addCategory({ name: "Dresses", prefix: "DRS" });
      addCategory({ name: "Tops & Shirts", prefix: "TOP" });
      addCategory({ name: "Skirts", prefix: "SKT" });
      addCategory({ name: "Pants & Jeans", prefix: "PNT" });
      addCategory({ name: "Shoes", prefix: "SHOE" });
      addCategory({ name: "Accessories", prefix: "ACC" });
    }
  }, [categories.length, addCategory]);

  return (
    <>
      <DeviceNotificationBridge />
      {children}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppInitializer>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="inventory/new" element={<AddItem />} />
            <Route path="inventory/edit/:id" element={<EditItem />} />
            <Route path="pos" element={<POS />} />
            <Route path="sync" element={<Sync />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AppInitializer>
    </BrowserRouter>
  );
}
