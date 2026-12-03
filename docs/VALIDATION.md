# Validação da aplicação

## Comandos

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm exec playwright install chromium
npm run test:e2e
```

Na Fase 1 do Super Projeto: 67 testes em 10 arquivos e 11 cenários E2E aprovados. O inicializador E2E usa demonstração explícita e não reaproveita servidores desconhecidos. Em ambientes que restringem o encerramento de processos no Windows, é possível iniciar `node scripts/test-server.mjs 3101` e executar com `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101`, encerrando esse servidor ao terminar. O comando padrão também foi aprovado fora dessa restrição.

`npm run test:configuration` executa build e sete verificações locais de produção sem API, inclusive com flag demo ligada: páginas indisponíveis, sem administrador demo, envio/Excel com 503. Depois, execute `npm run build` para restaurar o artefato com a configuração habitual. Consulte [a entrega da Fase 1](SUPER_PROJECT_PHASE_1.md) para evidências, limites e pendências.

## Escopo de testes

- Unitários: validação de submissão, filtros e mapeamento do modelo de tela para o contrato da API.
- Banco legado: `tests/database.test.ts` executa as migrations históricas do diretório `supabase/` em PGlite. Esse teste valida a primeira implementação e não configura nem representa o runtime atual baseado na API.
- HTTP/E2E: autenticação, troca obrigatória de senha, pesquisa pública com idempotência, envio de notas opcionais, autorização por papel, exportação e estados de falha devem ser exercitados com backend isolado e dados descartáveis.
- A TV Wall deve ser acessível sem sessão e conter apenas indicadores agregados; conferir no DOM que não há texto livre, contato ou identificador de respostas.

## Limites da validação local

Execuções de demonstração exigem `FHDOD_DEMO_MODE=true`, ausência de `NEXT_PUBLIC_API_URL` e ambiente fora de produção; não comprovam integração. Sem configuração explícita, o serviço fica indisponível. Use exclusivamente dados fictícios em backend e banco de teste dedicados, nunca produção. A aplicação não verifica provisionamento de Aiven, deploy, entrega de e-mail ou configuração de domínio.
