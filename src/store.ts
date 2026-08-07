import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Shop = {
  id: string;
  name: string;
  location: string;
};

export type Category = {
  id: string;
  name: string;
  prefix: string; // e.g. 'SH' for Shirts
  counter: number; // for auto-incrementing item numbers
};

export type Item = {
  id: string;
  shopId: string;
  categoryId: string;
  itemNumber: string; // e.g. SH-001
  description: string;
  price?: number; // legacy
  costPrice: number;
  basePrice: number;
  stockQuantity: number;
  photoUrl: string; // base64
  dateAdded: number;
};

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
};

export type ProcessedItem = {
  itemId: string;
  quantity: number;
  priceAtSale: number;
};

export type Sale = {
  id: string;
  shopId: string;
  customerId: string | null;
  items: ProcessedItem[];
  totalAmount: number;
  date: number;
};

interface AppState {
  shops: Shop[];
  categories: Category[];
  items: Item[];
  customers: Customer[];
  sales: Sale[];
  activeShopId: string | null;
  setActiveShopId: (id: string | null) => void;
  
  // Actions
  addShop: (shop: Omit<Shop, 'id'>) => void;
  updateShop: (id: string, shop: Partial<Shop>) => void;
  deleteShop: (id: string) => void;
  
  addCategory: (category: Omit<Category, 'id' | 'counter'>) => void;
  
  addItem: (item: Omit<Item, 'id' | 'itemNumber' | 'dateAdded'>) => void;
  updateItem: (id: string, item: Partial<Item>) => void;
  deleteItem: (id: string) => void;
  
  addCustomer: (customer: Omit<Customer, 'id'>) => void;
  
  addSale: (sale: Omit<Sale, 'id' | 'date'>) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      shops: [],
      categories: [],
      items: [],
      customers: [],
      sales: [],
      activeShopId: null,

      setActiveShopId: (id) => set({ activeShopId: id }),

      addShop: (shop) => set((state) => ({ 
        shops: [...state.shops, { ...shop, id: crypto.randomUUID() }] 
      })),
      
      updateShop: (id, shop) => set((state) => ({
        shops: state.shops.map(s => s.id === id ? { ...s, ...shop } : s)
      })),

      deleteShop: (id) => set((state) => ({
        shops: state.shops.filter(s => s.id !== id),
        items: state.items.filter(i => i.shopId !== id),
        sales: state.sales.filter(s => s.shopId !== id),
        activeShopId: state.activeShopId === id ? null : state.activeShopId
      })),

      addCategory: (category) => set((state) => ({
        categories: [...state.categories, { ...category, id: crypto.randomUUID(), counter: 0 }]
      })),

      addItem: (itemData) => set((state) => {
        // Find category to generate item number
        const category = state.categories.find(c => c.id === itemData.categoryId);
        if (!category) return state;

        const nextCounter = category.counter + 1;
        const itemNumber = `${category.prefix}-${nextCounter.toString().padStart(3, '0')}`;

        // Update category counter
        const updatedCategories = state.categories.map(c => 
          c.id === category.id ? { ...c, counter: nextCounter } : c
        );

        const newItem: Item = {
          ...itemData,
          id: crypto.randomUUID(),
          itemNumber,
          dateAdded: Date.now()
        };

        return {
          categories: updatedCategories,
          items: [...state.items, newItem]
        };
      }),
      
      updateItem: (id, item) => set((state) => ({
        items: state.items.map(i => i.id === id ? { ...i, ...item } : i)
      })),

      deleteItem: (id) => set((state) => ({
        items: state.items.filter(i => i.id !== id)
      })),

      addCustomer: (customer) => set((state) => ({
        customers: [...state.customers, { ...customer, id: crypto.randomUUID() }]
      })),

      addSale: (saleData) => set((state) => {
        const newSale: Sale = {
          ...saleData,
          id: crypto.randomUUID(),
          date: Date.now()
        };

        // Deduct inventory
        const updatedItems = state.items.map(item => {
          const soldItem = saleData.items.find(si => si.itemId === item.id);
          if (soldItem) {
            return { ...item, stockQuantity: Math.max(0, item.stockQuantity - soldItem.quantity) };
          }
          return item;
        });

        return {
          sales: [...state.sales, newSale],
          items: updatedItems
        };
      })
    }),
    {
      name: 'boutique-inventory-storage',
    }
  )
);
