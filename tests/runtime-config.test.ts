import { afterEach, describe, expect, it, vi } from "vitest";
import { getApiUrl, isAppConfigured, isDemoMode } from "@/lib/runtime-config";

afterEach(() => vi.unstubAllEnvs());
describe("explicit runtime mode", () => {
  it.each(["development", "test", "production"])(
    "fails closed without configuration in %s",
    (mode) => {
      vi.stubEnv("NODE_ENV", mode);
      vi.stubEnv("NEXT_PUBLIC_API_URL", "");
      vi.stubEnv("FHDOD_DEMO_MODE", "false");
      expect(isDemoMode()).toBe(false);
      expect(isAppConfigured()).toBe(false);
    },
  );
  it("allows local demonstration only after explicit opt-in", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("FHDOD_DEMO_MODE", "true");
    expect(isDemoMode()).toBe(true);
    expect(isAppConfigured()).toBe(true);
  });
  it("never enables demonstration in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("FHDOD_DEMO_MODE", "true");
    expect(isDemoMode()).toBe(false);
    expect(isAppConfigured()).toBe(false);
  });
  it("prefers the connected API even with a demo flag", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", " https://api.example.test/ ");
    vi.stubEnv("FHDOD_DEMO_MODE", "true");
    expect(getApiUrl()).toBe("https://api.example.test");
    expect(isAppConfigured()).toBe(true);
    expect(isDemoMode()).toBe(false);
  });
});
