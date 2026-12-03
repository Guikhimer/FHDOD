import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/surveys/[slug]/route";

const submission = {
  submissionId: "11111111-1111-4111-8111-111111111111",
  attendedAt: "2026-12-03T12:00:00.000Z",
  nps: 0,
  answers: [],
};
const id = "22222222-2222-4222-8222-222222222222";
const props = { params: Promise.resolve({ slug: "setor-ficticio" }) };
const request = () =>
  new NextRequest("http://localhost/api/surveys/setor-ficticio", {
    method: "POST",
    headers: { origin: "http://localhost", "content-type": "application/json" },
    body: JSON.stringify(submission),
  });
const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost");
  vi.stubEnv("FHDOD_DEMO_MODE", "false");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("public survey BFF", () => {
  it.each([201, 200])("forwards the persisted reference on upstream %s", async (status) => {
    fetchMock.mockResolvedValue(Response.json({ id, repeated: status === 200 }, { status }));
    const result = await POST(request(), props);
    expect(await result.json()).toEqual({
      ok: true,
      demonstration: false,
      id,
      repeated: status === 200,
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://api.example.test/api/v1/surveys/public/setor-ficticio/responses",
    );
    const init = fetchMock.mock.calls[0][1]!;
    expect(init.headers).toMatchObject({ "Idempotency-Key": submission.submissionId });
    expect(JSON.parse(init.body as string)).toEqual({
      attendedAt: submission.attendedAt,
      npsScore: 0,
      answers: [],
    });
  });
  it("does not confirm an undocumented or invalid success body", async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true }));
    expect((await POST(request(), props)).status).toBe(502);
  });
  it("keeps network failures retryable without generating a reference", async () => {
    fetchMock.mockRejectedValue(new Error("Synthetic network failure"));
    const result = await POST(request(), props);
    expect(result.status).toBe(502);
    expect(await result.json()).not.toHaveProperty("id");
  });
  it("rejects missing configuration even if production requests demo", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("FHDOD_DEMO_MODE", "true");
    expect((await POST(request(), props)).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("explicit local demo reports no persisted reference", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("FHDOD_DEMO_MODE", "true");
    expect(await (await POST(request(), props)).json()).toEqual({ ok: true, demonstration: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("rejects invalid origins", async () => {
    const req = request();
    req.headers.set("origin", "https://other.example.test");
    expect((await POST(req, props)).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
