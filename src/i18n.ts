import { useStore, Category } from "./store";

export interface BilingualEntry {
  en: string;
  am: string;
}

export const translations = {
  // Navigation
  navDashboard: { en: "Dashboard", am: "ዳሽቦርድ" },
  navInventory: { en: "Inventory", am: "ክምችት" },
  navSales: { en: "Sales", am: "ሽያጭ" },
  navRecordSales: { en: "Record Sales", am: "ሽያጭ መመዝገቢያ" },
  navSync: { en: "Sync", am: "ማመሳሰል" },
  navSettings: { en: "Settings", am: "ቅንብሮች" },

  // Header & Sidebar
  storeProfile: { en: "Store Profile", am: "የሱቅ መገለጫ" },
  adminMode: { en: "Admin Mode", am: "የባለቤት ሁኔታ" },
  salesMode: { en: "Sales Mode", am: "የሻጭ ሁኔታ" },
  fullAccess: { en: "Full Access", am: "ሙሉ ፍቃድ" },
  counterAccess: { en: "Counter Access", am: "የሽያጭ ፍቃድ" },
  selectShop: { en: "Select a Shop", am: "ሱቅ ይምረጡ" },
  addShop: { en: "Add Shop", am: "ሱቅ ጨምር" },
  appDevelopedBy: { en: "App Developed By", am: "መተግበሪያውን የሰራው" },
  developerInfo: { en: "Developer Info", am: "የአበልጻጊ መረጃ" },
  userGuide: { en: "User Guide", am: "የአጠቃቀም መመሪያ" },
  devSubtitle: { en: "App & Software Development", am: "የመተግበሪያ እና ሶፍትዌር ልማት" },
  devCta: {
    en: "Need a custom app for your business? Let's build it.",
    am: "ለንግድዎ ልዩ መተግበሪያ ይፈልጋሉ? አብረን እንስራው።",
  },
  phoneNo: { en: "Phone No.", am: "ስልክ ቁጥር" },
  email: { en: "Email", am: "ኢሜይል" },

  // Common Actions & States
  save: { en: "Save", am: "አስቀምጥ" },
  cancel: { en: "Cancel", am: "ሰርዝ" },
  close: { en: "Close", am: "ዝጋ" },
  delete: { en: "Delete", am: "አጥፋ" },
  edit: { en: "Edit", am: "አስተካክል" },
  add: { en: "Add", am: "ጨምር" },
  clear: { en: "Clear", am: "አጽዳ" },
  goBack: { en: "Go Back", am: "ተመለስ" },
  continue: { en: "Continue", am: "ቀጥል" },
  goToSettings: { en: "Go to Settings", am: "ወደ ቅንብሮች ሂድ" },
  noShopSelected: { en: "No Shop Selected", am: "ምንም ሱቅ አልተመረጠም" },
  active: { en: "Active", am: "ንቁ" },
  all: { en: "All", am: "ሁሉም" },
  allItems: { en: "All Items", am: "ሁሉም እቃዎች" },
  items: { en: "Items", am: "እቃዎች" },
  units: { en: "Units", am: "ብዛት" },
  unit: { en: "unit", am: "ፍሬ" },
  unitsLower: { en: "units", am: "ፍሬዎች" },
  sold: { en: "sold", am: "ተሽጧል" },
  affectedRecords: { en: "Affected Records", am: "የሚነኩ መረጃዎች" },
  finalSafetyCheck: { en: "Final Safety Check", am: "የመጨረሻ የደህንነት ማረጋገጫ" },

  // Dashboard
  dashboardOverview: { en: "Dashboard Overview", am: "የዳሽቦርድ አጠቃላይ እይታ" },
  welcomeTitle: { en: "Welcome to Bruktawit Boutique", am: "ወደ ብሩክታዊት ቡቲክ እንኳን ደህና መጡ" },
  welcomeDesc: {
    en: "Let's get started by creating your first shop location in the settings.",
    am: "በቅንብሮች ውስጥ የመጀመሪያውን ሱቅ በመፍጠር እንጀምር።",
  },
  addFirstShop: { en: "Add Your First Shop", am: "የመጀመሪያ ሱቅዎን ይጨምሩ" },
  totalStockItems: { en: "Total Stock Items", am: "ጠቅላላ የክምችት ብዛት" },
  inventoryValue: { en: "Inventory Value", am: "የክምችት ዋጋ" },
  salesCount: { en: "Sales Count", am: "የሽያጭ ቁጥር" },
  totalSoldItems: { en: "Total Sold Items", am: "ጠቅላላ የተሸጡ እቃዎች" },
  totalRevenue: { en: "Total Revenue", am: "ጠቅላላ ገቢ" },
  estimatedProfit: { en: "Estimated Profit", am: "የተገመተ ትርፍ" },
  recentTransactions: { en: "Recent Transactions", am: "የቅርብ ጊዜ ሽያጮች" },
  noRecentSales: {
    en: "No recent sales yet. Record your first sale in the Sales tab.",
    am: "እስካሁን የተመዘገበ ሽያጭ የለም። በሽያጭ ክፍል የመጀመሪያውን ሽያጭ ይመዝግቡ።",
  },
  dailySalesReport: { en: "Daily Sales Report", am: "ዕለታዊ የሽያጭ ሪፖርት" },
  presetToday: { en: "Today", am: "ዛሬ" },
  preset7d: { en: "7 Days", am: "7 ቀናት" },
  preset30d: { en: "30 Days", am: "30 ቀናት" },
  presetAll: { en: "All", am: "ሁሉም" },
  startDate: { en: "Start Date", am: "መነሻ ቀን" },
  endDate: { en: "End Date", am: "መጨረሻ ቀን" },
  invalidDateRange: {
    en: "Start date cannot be after end date.",
    am: "መነሻ ቀን ከመጨረሻ ቀን በኋላ ሊሆን አይችልም።",
  },
  revenue: { en: "Revenue", am: "ገቢ" },
  profit: { en: "Profit", am: "ትርፍ" },
  noItemsSoldPeriod: {
    en: "No items sold in this period.",
    am: "በዚህ ጊዜ ውስጥ የተሸጠ እቃ የለም።",
  },
  deletedItem: { en: "Deleted Item", am: "የተሰረዘ እቃ" },
  saleLabel: { en: "Sale", am: "ሽያጭ" },

  // Inventory
  inventoryEmptyShopDesc: {
    en: "Create or select a shop location first to manage inventory.",
    am: "ክምችት ለማስተዳደር መጀመሪያ ሱቅ ይፍጠሩ ወይም ይምረጡ።",
  },
  searchInventoryPlaceholder: {
    en: "Search inventory or SKU...",
    am: "እቃ ወይም ኮድ ይፈልጉ...",
  },
  registerItem: { en: "Register Item", am: "አዲስ እቃ መዝግብ" },
  showingItems: { en: "Showing", am: "የሚታዩት" },
  cost: { en: "Cost", am: "መግዣ" },
  base: { en: "Base", am: "ዝቅተኛ መሸጫ" },
  stock: { en: "Stock", am: "ክምችት" },
  outOfStock: { en: "Out of Stock", am: "ክምችት አልቋል" },
  pendingApproval: { en: "Pending Approval", am: "ማረጋገጫ በመጠባበቅ ላይ" },
  noItemsFound: { en: "No items found", am: "ምንም እቃ አልተገኘም" },
  noItemsFoundHint: {
    en: "Try adjusting your filters or register a new item.",
    am: "ፍለጋውን ይቀይሩ ወይም አዲስ እቃ ይመዝግቡ።",
  },
  salesEditNotice: {
    en: "Sales Mode: Edits apply immediately so sales can continue, and will be sent to Admin for approval on the next Sync.",
    am: "የሻጭ ሁኔታ፡ ለውጦች ሽያጭ ሳይቋረጥ ወዲያውኑ ይተገበራሉ፣ በሚቀጥለው ማመሳሰል ለባለቤት ማረጋገጫ ይላካሉ።",
  },

  // Add / Edit Item
  registerNewItem: { en: "Register New Item", am: "አዲስ እቃ መመዝገቢያ" },
  editItemTitle: { en: "Edit Item", am: "እቃ ማስተካከያ" },
  noImage: { en: "No Image", am: "ምስል የለም" },
  takePhoto: { en: "Take Photo", am: "ፎቶ አንሳ" },
  retakePhoto: { en: "Retake Photo", am: "ፎቶ እንደገና አንሳ" },
  category: { en: "Category", am: "ምድብ" },
  selectCategoryPlaceholder: { en: "Select category...", am: "ምድብ ይምረጡ..." },
  description: { en: "Description", am: "መግለጫ" },
  descriptionPlaceholder: {
    en: "e.g. Floral Summer Midi Dress",
    am: "ለምሳሌ፡ የአበባ ዲዛይን ቀሚስ",
  },
  costPriceETB: { en: "Cost Price (ETB)", am: "የመግዣ ዋጋ (ብር)" },
  costPriceHint: { en: "Price paid for item.", am: "እቃው የተገዛበት ዋጋ።" },
  basePriceETB: { en: "Base Price (ETB)", am: "ዝቅተኛ መሸጫ ዋጋ (ብር)" },
  basePriceHint: { en: "Minimum sale price.", am: "ዝቅተኛው የመሸጫ ዋጋ።" },
  stockQuantity: { en: "Stock", am: "የክምችት ብዛት" },
  saveItem: { en: "Save Item", am: "እቃውን አስቀምጥ" },
  saveChanges: { en: "Save Changes", am: "ለውጦችን አስቀምጥ" },
  deleteItem: { en: "Delete Item", am: "እቃውን አጥፋ" },
  addItemNeedShop: {
    en: "Please create or select a shop before registering new items.",
    am: "አዲስ እቃ ከመመዝገብዎ በፊት እባክዎ ሱቅ ይፍጠሩ ወይም ይምረጡ።",
  },
  errImageProcess: {
    en: "Failed to process image. Please choose a valid JPG or PNG photo.",
    am: "ፎቶውን ማስኬድ አልተቻለም። እባክዎ ትክክለኛ JPG ወይም PNG ፎቶ ይምረጡ።",
  },
  errNoShop: {
    en: "No active shop selected. Please create or select a shop in Settings.",
    am: "ምንም ሱቅ አልተመረጠም። እባክዎ በቅንብሮች ውስጥ ሱቅ ይምረጡ።",
  },
  errSelectCategory: { en: "Please select a category.", am: "እባክዎ ምድብ ይምረጡ።" },
  errRequiredFields: {
    en: "Please fill all required fields.",
    am: "እባክዎ ሁሉንም አስፈላጊ ቦታዎች ይሙሉ።",
  },
  errInvalidPrices: {
    en: "Cost price and base price must be valid non-negative numbers.",
    am: "የመግዣ እና የመሸጫ ዋጋ ትክክለኛ ቁጥር መሆን አለበት።",
  },
  errInvalidStock: {
    en: "Stock quantity must be zero or greater.",
    am: "የክምችት ብዛት ዜሮ ወይም ከዚያ በላይ መሆን አለበት።",
  },
  deleteItemDesc: {
    en: "Removing this item deletes it from your active shop inventory. Past sales revenue totals will remain in your history.",
    am: "ይህን እቃ ማጥፋት ከክምችት ዝርዝርዎ ያስወግደዋል። ያለፉ ሽያጮች ታሪክ ግን እንደተጠበቀ ይቆያል።",
  },
  continueToDelete: { en: "Continue to Delete", am: "ለማጥፋት ቀጥል" },
  permanentlyDeleteItem: { en: "Permanently Delete Item", am: "እቃውን እስከመጨረሻው አጥፋ" },

  // POS
  posEmptyShopDesc: {
    en: "Create or select a shop location first to record sales.",
    am: "ሽያጭ ለመመዝገብ መጀመሪያ ሱቅ ይፍጠሩ ወይም ይምረጡ።",
  },
  productsTab: { en: "Products", am: "እቃዎች" },
  cartTab: { en: "Cart", am: "ጋሪ" },
  searchPosPlaceholder: { en: "Search items or SKU...", am: "እቃ ወይም ኮድ ይፈልጉ..." },
  noPosMatch: {
    en: "No in-stock items match your filter.",
    am: "ከፍለጋዎ ጋር የሚዛመድ ክምችት ያለው እቃ የለም።",
  },
  salesToRecord: { en: "Sales to Record", am: "የሚመዘገቡ ሽያጮች" },
  cartEmptyTitle: { en: "Cart is empty.", am: "ጋሪው ባዶ ነው።" },
  cartEmptyHint: {
    en: "Add items from the products list.",
    am: "ከእቃዎች ዝርዝር ውስጥ ይጨምሩ።",
  },
  totalSales: { en: "Total Sales", am: "ጠቅላላ ሽያጭ" },
  recordIntoSystem: { en: "Record into System", am: "ሽያጩን መዝግብ" },
  salesRecorded: { en: "Sales Recorded", am: "ሽያጩ ተመዝግቧል" },
  total: { en: "Total", am: "ድምር" },
  recordAnotherSale: { en: "Record Another Sale", am: "ሌላ ሽያጭ መዝግብ" },
  editSalePrice: { en: "Edit Sale Price", am: "የመሸጫ ዋጋ አስተካክል" },
  applyPrice: { en: "Apply Price", am: "ዋጋውን ተግብር" },
  qty: { en: "Qty", am: "ብዛት" },
  belowCost: { en: "Below cost", am: "ከመግዣ ዋጋ በታች" },
  belowCostDetail: { en: "selling at a loss", am: "በኪሳራ መሸጥ" },
  belowBase: { en: "Below base", am: "ከዝቅተኛ ዋጋ በታች" },

  // Roles & PIN
  userRoleTitle: { en: "User Role & Access", am: "የተጠቃሚ ደረጃ እና ፍቃድ" },
  userRoleDesc: {
    en: "Switch between PIN-protected Admin mode and Sales counter mode.",
    am: "በፒን በተጠበቀ የባለቤት ሁኔታ እና በሻጭ ሁኔታ መካከል ይቀይሩ።",
  },
  switchToSales: { en: "Switch to Sales Mode", am: "ወደ ሻጭ ሁኔታ ቀይር" },
  switchToAdmin: { en: "Unlock Admin Mode", am: "የባለቤት ሁኔታ ክፈት" },
  setAdminPin: { en: "Set Admin PIN", am: "የባለቤት ፒን አዘጋጅ" },
  changeAdminPin: { en: "Change Admin PIN", am: "የባለቤት ፒን ቀይር" },
  enterAdminPin: { en: "Enter Admin PIN", am: "የባለቤት ፒን ያስገቡ" },
  createAdminPinDesc: {
    en: "Choose a 4 to 6 digit PIN to protect Admin cost prices, profits, and approvals.",
    am: "የመግዣ ዋጋ፣ ትርፍ እና ማረጋገጫዎችን ለመጠበቅ ከ4 እስከ 6 አሃዝ ፒን ይምረጡ።",
  },
  confirmAdminPin: { en: "Confirm Admin PIN", am: "የባለቤት ፒን ያረጋግጡ" },
  unlockAdminDesc: {
    en: "Enter your Admin PIN to switch back to full Admin access.",
    am: "ወደ ሙሉ የባለቤት ፍቃድ ለመመለስ ፒንዎን ያስገቡ።",
  },
  pinMismatch: {
    en: "PINs do not match. Please try again.",
    am: "ፒኖቹ አይመሳሰሉም። እባክዎ እንደገና ይሞክሩ።",
  },
  pinInvalid: {
    en: "Incorrect Admin PIN. Try again.",
    am: "የባለቤት ፒን ትክክል አይደለም። እንደገና ይሞክሩ።",
  },
  pinTooShort: {
    en: "PIN must be 4 to 6 digits.",
    am: "ፒን ከ4 እስከ 6 አሃዝ መሆን አለበት።",
  },
  adminOnlySection: {
    en: "Admin Only",
    am: "ለባለቤት ብቻ",
  },

  // Sync Center, Approvals & Schedule
  syncCenterTitle: { en: "Sync Center", am: "የማመሳሰያ ማዕከል" },
  syncCenterSubtitle: {
    en: "Exchange sales, approvals, and schedules via Hotspot, WhatsApp JSON, or QR.",
    am: "ሽያጮችን፣ ማረጋገጫዎችን እና የማመሳሰል ሰዓትን በሆትስፖት፣ በዋትስአፕ JSON ወይም በQR ያጋሩ።",
  },
  betweenSyncSummary: {
    en: "Sales Since Last Sync",
    am: "ከመጨረሻው ማመሳሰል ወዲህ ያለ ሽያጭ",
  },
  lastSyncedLabel: { en: "Last Sync", am: "የመጨረሻ ማመሳሰል" },
  neverSynced: { en: "Not synced yet", am: "እስካሁን አልተመሳሰለም" },
  transactions: { en: "Transactions", am: "ሽያጮች" },
  unitsSold: { en: "Units Sold", am: "የተሸጡ ፍሬዎች" },
  belowBaseAlerts: { en: "Below Base", am: "ከዝቅተኛ ዋጋ በታች" },
  noSalesSinceSync: {
    en: "No new sales recorded since the last sync.",
    am: "ከመጨረሻው ማመሳሰል ወዲህ የተመዘገበ አዲስ ሽያጭ የለም።",
  },
  approvalInboxTitle: { en: "Pending Approval Inbox", am: "ማረጋገጫ የሚጠብቁ ለውጦች" },
  salesQueuedChangesTitle: {
    en: "Changes Waiting for Admin Approval",
    am: "የባለቤት ማረጋገጫ የሚጠብቁ ለውጦች",
  },
  approveBtn: { en: "Approve", am: "አጽድቅ" },
  rejectBtn: { en: "Reject", am: "ውድቅ አድርግ" },
  optionalNotePlaceholder: {
    en: "Optional note for Sales device...",
    am: "ለሻጭ መሳሪያ አማራጭ ማስታወሻ...",
  },
  noPendingApprovals: {
    en: "All caught up — no pending stock or item edits.",
    am: "ሁሉም ተጠናቋል — ማረጋገጫ የሚጠብቅ የክምችት ለውጥ የለም።",
  },
  channelHotspot: { en: "Hotspot LAN", am: "ሆትስፖት ኔትወርክ" },
  channelWhatsApp: { en: "WhatsApp JSON", am: "ዋትስአፕ JSON" },
  channelQr: { en: "Offline QR", am: "QR ኮድ" },
  hotspotUrlLabel: { en: "Hotspot Host URL", am: "የሆትስፖት አድራሻ (URL)" },
  pairingCodeLabel: { en: "Pairing Code", am: "የማገናኛ ኮድ" },
  pushSyncBtn: { en: "Send Sync to Hotspot", am: "ወደ ሆትስፖት ላክ" },
  pullSyncBtn: { en: "Receive Sync from Hotspot", am: "ከሆትስፖት ተቀበል" },
  whatsappAccountLabel: {
    en: "Sharing WhatsApp Account",
    am: "የሚጋራበት የዋትስአፕ ቁጥር",
  },
  whatsappPlaceholder: {
    en: "e.g. +251 911 234 567",
    am: "ለምሳሌ፡ +251 911 234 567",
  },
  shareViaWhatsAppBtn: {
    en: "Export JSON & Open WhatsApp",
    am: "JSON አውርድ እና ዋትስአፕ ክፈት",
  },
  importSyncJsonBtn: {
    en: "Import Received JSON",
    am: "የደረሰውን JSON አስገባ",
  },
  generateQrBtn: { en: "Generate Sync QR", am: "የማመሳሰያ QR ፍጠር" },
  scanOrPasteQrBtn: { en: "Apply Sync Code", am: "የማመሳሰያ ኮድ ተግብር" },
  syncScheduleTitle: { en: "Sync Schedule & Reminders", am: "የማመሳሰል ፕሮግራም እና ማስታወሻ" },
  syncScheduleDesc: {
    en: "Set when both Admin and Sales devices remind users to sync.",
    am: "ሁለቱም መሳሪያዎች ማመሳሰል የሚያስታውሱበትን ጊዜ ያዘጋጁ።",
  },
  enableSyncReminder: { en: "Enable Sync Reminders", am: "የማመሳሰል ማስታወሻ አብራ" },
  scheduleDaily: { en: "Daily Time", am: "በየቀኑ" },
  scheduleInterval: { en: "Every N Hours", am: "በሰዓት ልዩነት" },
  scheduleWeekly: { en: "Selected Days", am: "በተመረጡ ቀናት" },
  syncDueNow: { en: "Sync Reminder: Time to sync devices", am: "የማመሳሰል ማስታወሻ፡ መሳሪያዎችን የማመሳሰያ ጊዜ ደርሷል" },
  syncNowBtn: { en: "Open Sync", am: "ማመሳሰያ ክፈት" },
  snooze30m: { en: "Snooze 30m", am: "ለ30 ደቂቃ አዘግይ" },
  nextSyncDueLabel: { en: "Next Scheduled Sync", am: "ቀጣይ የታቀደ ማመሳሰል" },
  reconciliationTitle: { en: "Latest Approval Updates", am: "የቅርብ ጊዜ የማረጋገጫ ውጤቶች" },
  syncHistoryTitle: { en: "Recent Sync Activity", am: "የቅርብ ጊዜ የማመሳሰል ታሪክ" },

  // Device Notifications & Organized Settings
  settingsGroupAccessSync: { en: "Access, Alerts & Sync", am: "ፍቃድ፣ ማሳወቂያዎች እና ማመሳሰል" },
  settingsGroupStoreCatalog: { en: "Store & Catalog", am: "ሱቅ እና ምድቦች" },
  settingsGroupAppData: { en: "App & Data", am: "መተግበሪያ እና መረጃ" },
  deviceNotificationsTitle: { en: "Device Notifications", am: "የመሳሪያ ማሳወቂያዎች" },
  deviceNotificationsDesc: {
    en: "Send real status-bar alerts on your phone for sync, approvals, and low stock.",
    am: "ለማመሳሰል፣ ለማረጋገጫ እና ለዝቅተኛ ክምችት በስልክዎ ላይ ቀጥተኛ ማሳወቂያ ይላኩ።",
  },
  enableDeviceNotifications: { en: "Enable Device Notifications", am: "የመሳሪያ ማሳወቂያዎችን አብራ" },
  permissionAllowed: { en: "Notifications Allowed", am: "ማሳወቂያ ተፈቅዷል" },
  permissionRequired: { en: "Permission Required", am: "ፍቃድ ያስፈልጋል" },
  permissionBlocked: { en: "Blocked in Device Settings", am: "በስልክ ቅንብር ታግዷል" },
  permissionUnsupported: { en: "In-App Alerts Only", am: "በመተግበሪያ ውስጥ ማሳወቂያ ብቻ" },
  allowNotificationsBtn: { en: "Allow Notifications", am: "ማሳወቂያ ፍቀድ" },
  notifySyncRemindersLabel: { en: "Scheduled Sync Reminders", am: "የታቀዱ የማመሳሰል ማስታወሻዎች" },
  notifyApprovalUpdatesLabel: { en: "Sales Approval & Rejection Updates", am: "የባለቤት ማረጋገጫ ውጤቶች (ሻጭ)" },
  notifyLowStockLabel: { en: "Low Stock & Out-of-Stock Alerts", am: "ዝቅተኛ እና ያለቀ ክምችት ማስጠንቀቂያ" },
  lowStockThresholdLabel: { en: "Low Stock Threshold", am: "ዝቅተኛ ክምችት ገደብ" },
  alertStyleLabel: { en: "Alert Style", am: "የማሳወቂያ ድምጽ እና ንዝረት" },
  soundLabel: { en: "Sound", am: "ድምጽ" },
  vibrationLabel: { en: "Vibration", am: "ንዝረት" },
  quietHoursLabel: { en: "Quiet Hours", am: "የጸጥታ ሰዓታት" },
  quietHoursHint: {
    en: "Deliver silent visual notifications during quiet hours.",
    am: "በጸጥታ ሰዓታት ውስጥ ያለ ድምጽ እና ንዝረት ይታያል።",
  },
  quietFromLabel: { en: "From", am: "ከ" },
  quietToLabel: { en: "To", am: "እስከ" },
  sendTestNotificationBtn: { en: "Send Test Notification", am: "የሙከራ ማሳወቂያ ላክ" },
  expandAll: { en: "Expand All", am: "ሁሉንም ክፈት" },
  collapseAll: { en: "Collapse All", am: "ሁሉንም ዝጋ" },

  // Settings
  settingsSubtitle: {
    en: "Manage roles, notifications, sync schedule, shops, and backups.",
    am: "የተጠቃሚ ደረጃ፣ ማሳወቂያ፣ ማመሳሰል፣ ሱቆች እና ቅጂዎችን ያስተዳድሩ።",
  },
  languageDisplayTitle: { en: "Language & Display", am: "ቋንቋ እና አቀራረብ" },
  languageDisplayDesc: {
    en: "Choose Dual mode (English + Amharic) or Single language mode.",
    am: "ድርብ ቋንቋ (እንግሊዝኛ + አማርኛ) ወይም ነጠላ ቋንቋ ይምረጡ።",
  },
  displayModeLabel: { en: "Display Mode", am: "የእይታ ሁኔታ" },
  dualModeLabel: { en: "Dual Mode", am: "ድርብ ሁኔታ" },
  dualModeHint: { en: "English + Amharic", am: "እንግሊዝኛ + አማርኛ" },
  singleModeLabel: { en: "Single Mode", am: "ነጠላ ሁኔታ" },
  singleModeHint: { en: "One language", am: "አንድ ቋንቋ ብቻ" },
  singleLanguageLabel: { en: "Active Language", am: "የተመረጠው ቋንቋ" },
  englishOption: { en: "English", am: "እንግሊዝኛ" },
  amharicOption: { en: "Amharic", am: "አማርኛ" },
  currencyInfo: { en: "Currency: ETB (Ethiopian Birr)", am: "ገንዘብ፡ ብር (ETB)" },

  yourShops: { en: "Your Shops", am: "የእርስዎ ሱቆች" },
  shopNamePlaceholder: {
    en: "Shop Name (e.g. Bole Branch)",
    am: "የሱቅ ስም (ለምሳሌ፡ ቦሌ ቅርንጫፍ)",
  },
  locationPlaceholder: { en: "Location", am: "አድራሻ / ቦታ" },
  noShopsYet: { en: "No shops created yet.", am: "እስካሁን የተፈጠረ ሱቅ የለም።" },
  errShopEmpty: {
    en: "Please enter both a shop name and location.",
    am: "እባክዎ የሱቅ ስም እና አድራሻ ያስገቡ።",
  },
  errShopDuplicate: {
    en: "A shop with that name already exists.",
    am: "በዚህ ስም የተመዘገበ ሱቅ አለ።",
  },
  deleteShopDesc: {
    en: "Deleting this shop will permanently erase the shop location along with all of its inventory items and recorded sales history.",
    am: "ይህን ሱቅ ማጥፋት ሱቁን፣ ሁሉንም እቃዎቹን እና የሽያጭ ታሪኩን እስከመጨረሻው ያጠፋል።",
  },
  permanentlyDeleteShop: { en: "Permanently Delete Shop", am: "ሱቁን እስከመጨረሻው አጥፋ" },

  categoriesTitle: { en: "Categories", am: "ምድቦች" },
  categoryNamePlaceholder: {
    en: "Category Name (e.g. Dresses)",
    am: "የምድብ ስም (ለምሳሌ፡ ቀሚሶች)",
  },
  prefixPlaceholder: { en: "Prefix (e.g. DRS)", am: "መለያ ኮድ (ለምሳሌ፡ DRS)" },
  errCatEmpty: {
    en: "Enter a category name and an alphanumeric prefix (e.g. DRS).",
    am: "የምድብ ስም እና መለያ ኮድ (ለምሳሌ DRS) ያስገቡ።",
  },
  errCatDuplicateName: {
    en: "A category with that name already exists.",
    am: "በዚህ ስም የተመዘገበ ምድብ አለ።",
  },
  errCatDuplicatePrefix: {
    en: "That prefix is already used by another category.",
    am: "ይህ መለያ ኮድ በሌላ ምድብ ተይዟል።",
  },

  backupTitle: { en: "Data Backup & Restore", am: "የመረጃ ቅጂ እና መመለሻ" },
  backupDesc: {
    en: "Save a copy of all shops, inventory, and sales to your device, or restore from an earlier backup.",
    am: "የሱቆች፣ ክምችት እና ሽያጭ መረጃዎችን ቅጂ ያስቀምጡ ወይም ከቀድሞ ቅጂ ይመልሱ።",
  },
  exportBackup: { en: "Export JSON Backup", am: "የመረጃ ቅጂ አውርድ (JSON)" },
  restoreBackup: { en: "Restore from Backup", am: "ከቅጂ መልስ" },
  restoreModalTitle: { en: "Restore Data Backup?", am: "የመረጃ ቅጂውን ይመልሱ?" },
  restoreModalDesc: {
    en: "Restoring this backup file will replace all current shops, categories, inventory items, and sales stored on this device.",
    am: "ይህን ቅጂ መመለስ አሁን በስልክዎ ላይ ያሉትን ሁሉንም ሱቆች፣ እቃዎች እና ሽያጮች ይተካል።",
  },
  restoreFinalWarning: {
    en: "Your current on-device data will be overwritten with the backup contents. Export a current backup first if you want to keep a copy.",
    am: "አሁን ያለው መረጃዎ በቅጂው ይተካል። የአሁኑን መረጃ ለማቆየት መጀመሪያ ቅጂ ያውርዱ።",
  },
  reviewAndContinue: { en: "Review & Continue", am: "ገምግም እና ቀጥል" },
  overwriteAndRestore: { en: "Overwrite & Restore", am: "ተካ እና መልስ" },
  errBackupInvalid: {
    en: "Invalid backup file format. Please select a valid JSON backup.",
    am: "ልክ ያልሆነ የቅጂ ፋይል። እባክዎ ትክክለኛ የJSON ቅጂ ይምረጡ።",
  },
} as const;

export type TranslationKey = keyof typeof translations;

const BUILTIN_CATEGORY_AMHARIC: Record<string, string> = {
  dresses: "ቀሚሶች",
  drs: "ቀሚሶች",
  "tops & shirts": "ሸሚዞች እና ቶፖች",
  shirts: "ሸሚዞች",
  top: "ሸሚዞች እና ቶፖች",
  skirts: "ጉርዶች",
  skt: "ጉርዶች",
  "pants & jeans": "ሱሪዎች እና ጂንሶች",
  pants: "ሱሪዎች",
  pnt: "ሱሪዎች እና ጂንሶች",
  shoes: "ጫማዎች",
  shoe: "ጫማዎች",
  accessories: "ጌጣጌጦች",
  acc: "ጌጣጌጦች",
};

export function getCategoryAmharic(
  category: Pick<Category, "name" | "prefix">
): string | null {
  const byName = BUILTIN_CATEGORY_AMHARIC[category.name.trim().toLowerCase()];
  if (byName) return byName;
  const byPrefix = BUILTIN_CATEGORY_AMHARIC[category.prefix.trim().toLowerCase()];
  return byPrefix ?? null;
}

export function useI18n() {
  const languageMode = useStore((s) => s.languageMode);
  const singleLanguage = useStore((s) => s.singleLanguage);

  const resolvePair = (en: string, am?: string | null) => {
    if (!am) {
      return { primary: en, secondary: null as string | null };
    }
    if (languageMode === "dual") {
      return { primary: en, secondary: am };
    }
    return {
      primary: singleLanguage === "am" ? am : en,
      secondary: null as string | null,
    };
  };

  const t = (key: TranslationKey) => {
    const entry = translations[key];
    return resolvePair(entry.en, entry.am);
  };

  const tPlain = (key: TranslationKey) => {
    const entry = translations[key];
    if (languageMode === "dual") {
      return `${entry.en} / ${entry.am}`;
    }
    return singleLanguage === "am" ? entry.am : entry.en;
  };

  const formatCategory = (cat: Pick<Category, "name" | "prefix">) => {
    const am = getCategoryAmharic(cat);
    return resolvePair(cat.name, am);
  };

  const formatCategoryPlain = (cat: Pick<Category, "name" | "prefix">) => {
    const am = getCategoryAmharic(cat);
    if (!am) return cat.name;
    if (languageMode === "dual") return `${cat.name} / ${am}`;
    return singleLanguage === "am" ? am : cat.name;
  };

  return {
    languageMode,
    singleLanguage,
    resolvePair,
    t,
    tPlain,
    formatCategory,
    formatCategoryPlain,
  };
}
