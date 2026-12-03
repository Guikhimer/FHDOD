// Inicializa o servidor E2E com ambiente explícito, inclusive no Windows, onde
// atribuir uma string vazia pelo shell pode remover a variável e reativar o .env.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

if (process.env.NODE_ENV === "production")
  throw new Error("O servidor de demonstração E2E não pode executar em produção.");
const port = Number(process.argv[2] || 3000);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error("Porta de testes inválida.");
process.env.NEXT_PUBLIC_API_URL = "";
process.env.FHDOD_DEMO_MODE = "true";
process.env.NEXT_PUBLIC_SITE_URL = `http://127.0.0.1:${port}`;
const cli = resolve("node_modules/next/dist/bin/next");
process.argv = [process.execPath, cli, "dev", "--hostname", "127.0.0.1", "--port", String(port)];
await import(pathToFileURL(cli).href);
