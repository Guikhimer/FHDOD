import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

export type ApiError = { error?: { code?: string; message?: string; requestId?: string } };

const apiErrorSchema = z.object({
  error: z.object({ code: z.string().optional(), requestId: z.string().optional() }),
});

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly method: string,
    public readonly path: string,
    public readonly code?: string,
    public readonly requestId?: string,
  ) {
    super(`Falha na API: ${method} ${path} retornou HTTP ${status}${code ? ` (${code})` : ""}${requestId ? ` [requestId: ${requestId}]` : ""}.`);
    this.name = "ApiRequestError";
  }
}

async function request<T>(path: string, init: RequestInit, authenticated: boolean, schema?: z.ZodType<T>): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (!baseUrl) throw new Error("API não configurada.");
  const jar = await cookies();
  const accessToken = jar.get("fhdod_access")?.value;
  const response = await fetch(`${baseUrl}/api/v1${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(authenticated && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(await response.json().catch(() => null));
    const details = parsed.success ? parsed.data.error : undefined;
    throw new ApiRequestError(response.status, init.method ?? "GET", path.split("?")[0], details?.code, details?.requestId);
  }
  if (response.status === 204) return undefined as T;
  const payload: unknown = await response.json();
  return schema ? schema.parse(payload) : payload as T;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, schema?: z.ZodType<T>): Promise<T> {
  return request(path, init, true, schema);
}

export async function publicApi<T>(path: string, init?: RequestInit, schema?: z.ZodType<T>): Promise<T> {
  return request(path, init ?? {}, false, schema);
}
