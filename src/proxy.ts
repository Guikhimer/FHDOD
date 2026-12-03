import { NextResponse, type NextRequest } from "next/server";
import { tokenPairSchema } from "@/lib/api-schemas";
import { getApiUrl } from "@/lib/runtime-config";
export async function proxy(request: NextRequest) {
  const protectedPath =
    request.nextUrl.pathname.startsWith("/dashboard") ||
    request.nextUrl.pathname === "/auth/first-access" ||
    request.nextUrl.pathname === "/api/reports";
  const api = getApiUrl();
  let access = request.cookies.get("fhdod_access")?.value;
  let refresh = request.cookies.get("fhdod_refresh")?.value;
  const tokenRotation: {
    value: { accessToken: string; refreshToken: string; expiresIn: number } | null;
  } = { value: null };
  const refreshSession = async () => {
    if (!api || !refresh) return false;
    const result = await fetch(`${api}/api/v1/auth/refresh`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: refresh }),
    }).catch(() => null);
    if (!result?.ok) return false;
    try {
      const rotated = tokenPairSchema.parse(await result.json());
      tokenRotation.value = rotated;
      access = rotated.accessToken;
      refresh = rotated.refreshToken;
      request.cookies.set("fhdod_access", access);
      request.cookies.set("fhdod_refresh", refresh);
      return true;
    } catch {
      return false;
    }
  };
  const checkSession = async () => {
    if (!api || !access) return "invalid";
    const result = await fetch(`${api}/api/v1/auth/me`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${access}` },
    }).catch(() => null);
    return result?.ok ? "valid" : result?.status === 401 ? "invalid" : "unavailable";
  };
  let destination: "/login" | "/dashboard" | undefined;
  if (api && (protectedPath || request.nextUrl.pathname === "/login")) {
    let status = await checkSession();
    if (status === "invalid" && (await refreshSession())) status = await checkSession();
    if (protectedPath && status !== "valid") destination = "/login";
    if (request.nextUrl.pathname === "/login" && status === "valid") destination = "/dashboard";
  }
  const response = destination
    ? NextResponse.redirect(new URL(destination, request.url))
    : NextResponse.next({ request: { headers: new Headers(request.headers) } });
  response.headers.set("Cache-Control", "private, no-store");
  // Uma única saída aplica cookies também ao redirecionamento. Estado por requisição.
  if (tokenRotation.value) {
    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };
    response.cookies.set("fhdod_access", tokenRotation.value.accessToken, {
      ...options,
      maxAge: tokenRotation.value.expiresIn,
    });
    response.cookies.set("fhdod_refresh", tokenRotation.value.refreshToken, {
      ...options,
      maxAge: 30 * 24 * 3600,
    });
  }
  // Falhas não apagam cookies: outra resposta concorrente pode já ter renovado a
  // sessão. Logout explícito continua removendo ambos. Coordenação entre instâncias
  // exige garantia adicional da API; não usamos cache global de credenciais no proxy.
  return response;
}
export const config = { matcher: ["/dashboard/:path*", "/login", "/auth/:path*", "/api/reports"] };
