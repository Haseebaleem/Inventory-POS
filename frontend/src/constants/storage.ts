/** Every key this app writes to the browser's storage. */
export const STORAGE = {
  auth: "inv:auth",
  theme: "inv:theme",
  cart: "inv:cart",
  sidebar: "inv:sidebar",
  tourSeen: "inv:tour:seen:",
  toursOff: "inv:tour:off",
  demoCycle: "inv:demo-cycle",
} as const;
