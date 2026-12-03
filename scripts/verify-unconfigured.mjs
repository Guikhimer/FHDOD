// Smoke test local de produção, sem API e sem dados de pacientes. O build gerado
// serve apenas para esta verificação e não deve ser implantado.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const cli = resolve("node_modules/next/dist/bin/next");
const origin = "http://127.0.0.1:3102";
const env = {
  ...process.env,
  NODE_ENV: "production",
  NEXT_PUBLIC_API_URL: "",
  NEXT_PUBLIC_SITE_URL: origin,
  FHDOD_DEMO_MODE: "true", // Mesmo com opt-in, produção precisa falhar fechada.
};
function run(args) {
  return spawn(process.execPath, [cli, ...args], { env, stdio: "inherit", windowsHide: true });
}
function exited(child) {
  return new Promise((resolveExit, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => resolveExit(code));
  });
}

console.log("Build de produção para smoke test sem API (não implantar este artefato).");
const build = run(["build"]);
assert.equal(await exited(build), 0, "Build de produção precisa passar");
const server = run(["start", "--hostname", "127.0.0.1", "--port", "3102"]);
const completion = exited(server);
try {
  let ready = false;
  for (let attempt = 0; attempt < 30; attempt++) {
    if (server.exitCode !== null) throw new Error("Servidor de teste não iniciou.");
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(2000) });
      if (response.ok) { ready = true; break; }
    } catch { /* Aguarda apenas este servidor local. */ }
    await delay(1000);
  }
  assert.ok(ready, "Servidor precisa estar disponível");
  for (const path of ["/", "/login", "/p/pronto-atendimento", "/tv-wall"]) {
    const response = await fetch(`${origin}${path}`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Serviço temporariamente indisponível/);
    console.log(`OK ${path}: indisponibilidade explícita, sem demonstração`);
  }
  const dashboard = await fetch(`${origin}/dashboard`, { redirect: "manual" });
  assert.equal(dashboard.status, 307);
  assert.equal(new URL(dashboard.headers.get("location"), origin).pathname, "/login");
  console.log("OK /dashboard: sem perfil demonstrativo de administrador");
  const submission = await fetch(`${origin}/api/surveys/pronto-atendimento`, {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: "{}",
  });
  assert.equal(submission.status, 503);
  assert.equal((await submission.json()).ok, undefined);
  console.log("OK POST pesquisa: 503, nenhuma confirmação fictícia");
  assert.equal((await fetch(`${origin}/api/reports`)).status, 503);
  console.log("OK Excel: 503, nenhum relatório fictício em produção");
  console.log("7 verificações de configuração em produção aprovadas.");
} finally {
  server.kill();
  await completion;
}
