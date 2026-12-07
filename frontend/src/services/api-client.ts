import { API_URL } from "@/config/env";
import { useAuthStore } from "@/store/auth.store";

/** Every failed call becomes an ApiError with the server's code and message. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;
interface Options {
  query?: Query;
  body?: unknown;
  form?: FormData;
  signal?: AbortSignal;
}

export const buildUrl = (path: string, query?: Query) => {
  const url = new URL(`${API_URL}/api/v1${path}`);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  return url.toString();
};

const authHeader = (): Record<string, string> => {
  const token = useAuthStore.getState().token;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

async function send(method: string, path: string, opts: Options = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method,
      signal: opts.signal,
      headers: { ...authHeader(), ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "NETWORK", "Cannot reach the server. Check your connection and try again.");
  }
  if (res.ok) return res;

  let code = "HTTP_ERROR";
  let message = `Request failed (${res.status})`;
  let details: unknown;
  try {
    const data = (await res.json()) as { error?: { code?: string; message?: string; details?: unknown } };
    code = data.error?.code ?? code;
    message = data.error?.message ?? message;
    details = data.error?.details;
  } catch {
    /* not JSON */
  }
  // A dead session anywhere signs the user out (the login form handles its own 401).
  if (res.status === 401 && path !== "/auth/login" && useAuthStore.getState().token) {
    useAuthStore.getState().signOut("expired");
  }
  throw new ApiError(res.status, code, message, details);
}

const json = async <T>(res: Response) => (await res.json()) as T;

export const api = {
  get: <T>(path: string, query?: Query, signal?: AbortSignal) => send("GET", path, { query, signal }).then(json<T>),
  post: <T>(path: string, body?: unknown) => send("POST", path, { body: body ?? {} }).then(json<T>),
  patch: <T>(path: string, body: unknown) => send("PATCH", path, { body }).then(json<T>),
  delete: <T>(path: string) => send("DELETE", path).then(json<T>),
  upload: <T>(method: "POST" | "PATCH", path: string, form: FormData) => send(method, path, { form }).then(json<T>),
  /** Downloads a file (CSV export) with the user's token and saves it under the server's file name. */
  download: async (path: string, query?: Query) => {
    const res = await send("GET", path, { query });
    const name = /filename="?([^"]+)"?/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "export.csv";
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

/** A message to show for any thrown value. */
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
