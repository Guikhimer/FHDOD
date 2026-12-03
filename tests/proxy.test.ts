import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

const tokens = {
  accessToken: "access-ficticio-renovado-123456",
  refreshToken: "refresh-ficticio-renovado-123456",
  expiresIn: 900,
  tokenType: "Bearer",
  mustChangePassword: false,
};
const request = (path: string, cookie = "fhdod_access=expirado; fhdod_refresh=refresh-ficticio") =>
  new NextRequest(`http://localhost${path}`, { headers: { cookie } });
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("session renewal", () => {
  it.each(["/login", "/dashboard", "/auth/first-access", "/api/reports"])(
    "returns rotated cookies on %s",
    async (path) => {
      fetchMock
        .mockResolvedValueOnce(new Response(null, { status: 401 }))
        .mockResolvedValueOnce(Response.json(tokens))
        .mockResolvedValueOnce(new Response(null, { status: 200 }));
      const result = await proxy(request(path));
      expect(result.cookies.get("fhdod_access")?.value).toBe(tokens.accessToken);
      expect(result.cookies.get("fhdod_refresh")?.value).toBe(tokens.refreshToken);
      expect(result.cookies.get("fhdod_access")?.httpOnly).toBe(true);
      expect(result.headers.get("cache-control")).toBe("private, no-store");
      if (path === "/login")
        expect(result.headers.get("location")).toBe("http://localhost/dashboard");
      else expect(result.headers.get("x-middleware-request-cookie")).toContain(tokens.accessToken);
      expect(fetchMock.mock.calls[2][1]?.headers).toEqual({
        Authorization: `Bearer ${tokens.accessToken}`,
      });
    },
  );
  it("renews when the access cookie has already expired", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json(tokens))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    const result = await proxy(request("/dashboard", "fhdod_refresh=refresh-ficticio"));
    expect(result.cookies.get("fhdod_access")?.value).toBe(tokens.accessToken);
    expect(fetchMock.mock.calls[0][0]).toContain("/auth/refresh");
  });
  it("does not rotate a token due to an API outage", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    const result = await proxy(request("/dashboard"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.cookies.getAll()).toEqual([]);
  });
  it("redirects invalid sessions without deleting cookies a concurrent response might renew", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }));
    const result = await proxy(request("/dashboard"));
    expect(result.headers.get("location")).toBe("http://localhost/login");
    expect(result.cookies.getAll()).toEqual([]);
  });
  it("rejects malformed refresh payloads", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ accessToken: "invalid" }));
    const result = await proxy(request("/dashboard"));
    expect(result.headers.get("location")).toBe("http://localhost/login");
    expect(result.cookies.getAll()).toEqual([]);
  });
  it("marks rotated cookies Secure in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(Response.json(tokens))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    expect((await proxy(request("/login"))).cookies.get("fhdod_refresh")?.secure).toBe(true);
  });
  it("keeps concurrent users' rotated credentials isolated", async () => {
    const otherTokens = {
      ...tokens,
      accessToken: "outro-access-ficticio-123456789",
      refreshToken: "outro-refresh-ficticio-123456789",
    };
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input).endsWith("/auth/refresh")) {
        const { refreshToken } = JSON.parse(init?.body as string);
        return Response.json(refreshToken === "refresh-B" ? otherTokens : tokens);
      }
      return new Response(null, {
        status: new Headers(init?.headers).get("Authorization")?.includes("expirado") ? 401 : 200,
      });
    });
    const [first, second] = await Promise.all([
      proxy(request("/dashboard", "fhdod_access=expirado-A; fhdod_refresh=refresh-A")),
      proxy(request("/dashboard", "fhdod_access=expirado-B; fhdod_refresh=refresh-B")),
    ]);
    expect(first.cookies.get("fhdod_access")?.value).toBe(tokens.accessToken);
    expect(second.cookies.get("fhdod_access")?.value).toBe(otherTokens.accessToken);
  });
});
