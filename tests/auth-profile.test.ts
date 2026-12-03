import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requireProfile } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/api", () => ({ apiRequest: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_API_URL", "");
  vi.stubEnv("FHDOD_DEMO_MODE", "false");
});
afterEach(() => vi.unstubAllEnvs());

describe("profile access", () => {
  it("does not manufacture an admin profile without configuration", async () => {
    await expect(requireProfile()).rejects.toThrow("redirect:/login");
    expect(apiRequest).not.toHaveBeenCalled();
  });
  it("keeps the explicit local demo available", async () => {
    vi.stubEnv("FHDOD_DEMO_MODE", "true");
    await expect(requireProfile()).resolves.toMatchObject({ id: "demo-profile", role: "admin" });
    expect(apiRequest).not.toHaveBeenCalled();
  });
  it("never creates a production demo admin", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FHDOD_DEMO_MODE", "true");
    await expect(requireProfile()).rejects.toThrow("redirect:/login");
    expect(apiRequest).not.toHaveBeenCalled();
  });
  it("still requires the first-access password change", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
    vi.mocked(apiRequest).mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      full_name: "Equipe fictícia",
      role: "sector_manager",
      active: true,
      mustChangePassword: true,
    });
    await expect(requireProfile()).rejects.toThrow("redirect:/auth/first-access");
  });
});
