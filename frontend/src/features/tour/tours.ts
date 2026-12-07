/**
 * Page tours. Each step points at an element (a CSS selector, usually a data-tour attribute)
 * or, with no target, shows in the middle of the screen. Steps whose element is not on the
 * screen right now (an empty list, the phone layout) are skipped.
 */
export interface TourStep {
  target?: string | string[];
  title: string;
  body: string;
}

export interface Tour {
  id: string;
  /** Route pattern; ":id" matches one path segment. */
  path: string;
  steps: TourStep[];
}

const tag = (name: string) => `[data-tour="${name}"]`;
const HEADER = tag("page-header");
const ACTIONS = tag("page-actions");
const FILTERS = tag("filters");
const LIST = tag("list");

const help: TourStep = {
  target: tag("help"),
  title: "Replay this tour anytime",
  body: "Every page has its own short tour. Press the ? button to see it again.",
};

const nav: TourStep = {
  target: [tag("sidebar"), tag("menu-button")],
  title: "Everything is one click away",
  body: "The menu is grouped the way a shop works: selling, the stock room, and running the shop. On a phone it opens from the menu button.",
};

export const TOURS: Tour[] = [
  {
    id: "dashboard",
    path: "/app/dashboard",
    steps: [
      { title: "Welcome to your shop", body: "This dashboard is the owner's morning check: how today is going, what is running out and what sells. It refreshes every minute." },
      { target: tag("kpis"), title: "Today at a glance", body: "Sales, money collected, profit and the average basket, each compared with yesterday at the same point." },
      { target: tag("sales-chart"), title: "The last 14 days", body: "Revenue and profit per day. Hover a bar for the exact numbers." },
      { target: tag("low-stock"), title: "Running low", body: "Products at or below their low-stock level. Open one to receive a delivery." },
      { target: tag("top-products"), title: "Best sellers", body: "What sold the most units over the last 30 days, with the profit each one made." },
      { target: tag("recent-sales"), title: "Latest sales", body: "Every sale from every till, newest first. Open one to see the receipt or refund it." },
      nav,
      help,
    ],
  },
  {
    id: "pos",
    path: "/app/pos",
    steps: [
      { title: "The till", body: "This is where sales happen. Tap products to build the basket, take payment, print the receipt." },
      { target: tag("pos-search"), title: "Search or scan", body: "Type a name or SKU, or scan a barcode: an exact barcode adds the product straight away. Press / to jump here from anywhere." },
      { target: tag("pos-categories"), title: "Browse by category", body: "Narrow the grid to one aisle." },
      { target: tag("pos-grid"), title: "Tap to add", body: "Each tap adds one. Low stock shows in amber, sold-out items are greyed out and cannot be added." },
      { target: [tag("pos-cart"), tag("pos-cart-bar")], title: "The basket", body: "Change quantities or remove lines. The till never lets you sell more than is on the shelf." },
      { target: tag("pos-discount"), title: "Discounts", body: "Take an amount or a percentage off the whole sale. Tax is charged on what is left." },
      { target: tag("pos-checkout"), title: "Take payment", body: "Choose cash or card. For cash, enter what the customer hands over and the till works out the change." },
      { target: tag("my-day"), title: "Your day", body: "Your own sales today, split into cash and card, for cashing up at closing time." },
      help,
    ],
  },
  {
    id: "sales",
    path: "/app/sales",
    steps: [
      { target: HEADER, title: "Every sale", body: "Owners see all tills; cashiers see only their own sales." },
      { target: FILTERS, title: "Find a sale", body: "Search by sale number or filter by date, payment and status." },
      { target: LIST, title: "Open a sale", body: "Click a row for the full receipt, to print it again or to refund it." },
      { target: ACTIONS, title: "Export", body: "Download the filtered sales as a CSV for your accountant or a spreadsheet." },
      help,
    ],
  },
  {
    id: "sale-detail",
    path: "/app/sales/:id",
    steps: [
      { target: tag("receipt"), title: "The receipt", body: "Exactly what the customer got: prices at the time of sale, discount, tax, cash and change." },
      { target: tag("print"), title: "Print again", body: "Prints an 80 mm thermal receipt. Any printer works; the layout fits a receipt roll." },
      { target: tag("refund"), title: "Refunds", body: "A refund puts every item back in stock and is recorded in the audit log. Cashiers can refund only their own sales of today." },
      help,
    ],
  },
  {
    id: "products",
    path: "/app/products",
    steps: [
      { target: HEADER, title: "Your catalogue", body: "Every product, its price, stock level and category." },
      { target: tag("status-chips"), title: "Stock at a glance", body: "Jump to products that are low or sold out. The numbers update after every sale." },
      { target: FILTERS, title: "Search and sort", body: "Find by name, SKU or barcode; filter by category; sort by stock to see what to reorder first." },
      { target: LIST, title: "Open a product", body: "See its sales, profit and stock history, and receive deliveries." },
      { target: ACTIONS, title: "Add and export", body: "Add a product with a photo, or download the whole catalogue as CSV." },
      help,
    ],
  },
  {
    id: "product-new",
    path: "/app/products/new",
    steps: [
      { target: tag("product-basics"), title: "Name and codes", body: "The SKU is your own short code; the barcode is the number printed on the pack, so scanning finds it at the till." },
      { target: tag("product-pricing"), title: "Price and cost", body: "The cost is what you pay the supplier. The margin updates as you type, so you can price with confidence." },
      { target: tag("product-stock"), title: "Opening stock", body: "How many you have now. It is recorded as the first delivery in the stock history." },
      { target: tag("product-image"), title: "A photo helps the cashier", body: "Optional. Photos are resized and compressed automatically." },
      help,
    ],
  },
  {
    id: "product-edit",
    path: "/app/products/:id/edit",
    steps: [
      { target: tag("product-pricing"), title: "Change prices safely", body: "Past sales keep the price and cost they had, so reports stay correct after a price change." },
      { target: tag("product-active"), title: "Stop selling without deleting", body: "Switch a product off to hide it from the till while keeping its history." },
      help,
    ],
  },
  {
    id: "product-detail",
    path: "/app/products/:id",
    steps: [
      { target: tag("product-stats"), title: "How it performs", body: "Units sold and revenue over 30 days, margin, and stock value." },
      { target: tag("adjust-stock"), title: "Receive and correct stock", body: "Record a delivery, a customer return, breakage or a stock-count correction. Every change keeps who, when and why." },
      { target: tag("movements"), title: "Stock history", body: "Every unit in and out of this product, from sales and adjustments alike." },
      help,
    ],
  },
  {
    id: "categories",
    path: "/app/categories",
    steps: [
      { target: tag("category-form"), title: "Add a category", body: "Categories become the tabs at the till and the groups in your reports." },
      { target: LIST, title: "Rename or remove", body: "A category can be removed only when no product uses it." },
      help,
    ],
  },
  {
    id: "stock",
    path: "/app/stock",
    steps: [
      { target: HEADER, title: "The stock ledger", body: "Every movement of every product: deliveries, sales, refunds, damage and corrections. Stock always equals the sum of these lines." },
      { target: FILTERS, title: "Filter by type", body: "For example, show only damage to see what is being lost." },
      help,
    ],
  },
  {
    id: "reports",
    path: "/app/reports",
    steps: [
      { target: tag("range"), title: "Pick a period", body: "Presets or your own dates, up to a year. Every number is compared with the period just before." },
      { target: tag("kpis"), title: "The numbers that matter", body: "Revenue after discounts, profit after the cost of goods, margin, and refunds kept apart." },
      { target: tag("trend"), title: "Day by day", body: "Revenue against profit for every day of the period." },
      { target: tag("breakdowns"), title: "Where it comes from", body: "Cash against card, each cashier, each category, and the busiest hours to plan shifts." },
      { target: tag("top-products"), title: "Best sellers", body: "Ranked by units, with the profit each product brought in." },
      help,
    ],
  },
  {
    id: "staff",
    path: "/app/staff",
    steps: [
      { target: ACTIONS, title: "Add a cashier", body: "Give them an email and a strong password. Cashiers can use the till and see their own sales only." },
      { target: LIST, title: "Manage access", body: "Suspend a cashier at once (their open session stops working), reset a password, or remove someone who never sold anything." },
      help,
    ],
  },
  {
    id: "inbox",
    path: "/app/inbox",
    steps: [
      { target: FILTERS, title: "Messages from your website", body: "The contact form on the public site lands here. New messages are counted in the menu." },
      { target: LIST, title: "Read, archive, reply", body: "Reply by email straight from a message; archive it when done." },
      help,
    ],
  },
  {
    id: "audit",
    path: "/app/audit",
    steps: [
      { target: HEADER, title: "Who did what", body: "Sign-ins, sales, refunds, price and stock changes, staff changes, each with the person, time and IP address." },
      { target: FILTERS, title: "Narrow it down", body: "Filter by action or by the kind of record." },
      help,
    ],
  },
  {
    id: "settings",
    path: "/app/settings",
    steps: [
      { target: tag("shop-profile"), title: "Your shop", body: "Name, address and phone print at the top of every receipt." },
      { target: tag("shop-money"), title: "Currency and tax", body: "Tax is added to every sale after discounts. Change it here and the next sale uses the new rate." },
      { target: tag("shop-logo"), title: "Logo", body: "Shown on receipts and in the menu." },
      { target: tag("receipt-preview"), title: "Receipt preview", body: "See how a receipt will look before you print one." },
      help,
    ],
  },
  {
    id: "account",
    path: "/app/account",
    steps: [
      { target: tag("profile"), title: "Your name", body: "Shown on receipts you ring up and in the audit log." },
      { target: tag("password"), title: "Your password", body: "At least 10 characters with upper case, lower case and a digit." },
      help,
    ],
  },
];

const matches = (pattern: string, path: string) => {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  return a.length === b.length && a.every((seg, i) => seg.startsWith(":") ? b[i] !== "new" : seg === b[i]);
};

export const findTour = (pathname: string) => TOURS.find((t) => matches(t.path, pathname));
