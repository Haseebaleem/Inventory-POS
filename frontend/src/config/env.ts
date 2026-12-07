/** API origin, without a trailing slash. */
export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

/** Images are stored as absolute (Blob) URLs or as /uploads/... paths on the API. */
export const assetUrl = (url: string | null | undefined) => (!url ? null : /^https?:\/\//.test(url) ? url : `${API_URL}${url}`);

export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || "hello@inventory-pos.app";
