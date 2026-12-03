# FHDOD · Pesquisa de satisfação

Frontend Next.js para pesquisas de satisfação hospitalar. A aplicação usa a API REST independente FHDOD; o navegador não acessa PostgreSQL e não usa credenciais Supabase. A API é a única camada que se conecta ao PostgreSQL hospedado.

## Executar localmente

Requisitos: Node.js 22.12 ou superior e o backend FHDOD em execução.

```powershell
npm ci
Copy-Item .env.example .env.local
```

Configure `NEXT_PUBLIC_API_URL` para a origem HTTP da API (por exemplo, `http://localhost:3001`) e execute:

```powershell
npm run dev
```

Abra `http://localhost:3000`. Sem `NEXT_PUBLIC_API_URL`, o serviço fica indisponível: nenhuma avaliação é confirmada e nenhum acesso administrativo demonstrativo é liberado. Consulte [API.md do backend](../backend-FHDOD/docs/API.md) e [SECURITY.md](../backend-FHDOD/docs/SECURITY.md) para contratos e configuração da API.

Para explorar a demonstração **somente em desenvolvimento**, deixe `NEXT_PUBLIC_API_URL` vazia e defina `FHDOD_DEMO_MODE=true` no ambiente local. Nenhuma avaliação é armazenada ou enviada ao hospital. Em produção, a demonstração permanece desabilitada mesmo com essa variável. Com uma API configurada, ela sempre tem precedência. Não altere arquivos de ambiente existentes sem revisar sua configuração.

| Rota | Uso |
| --- | --- |
| `/` | Lista pública de setores com pesquisa publicada e acesso para responder |
| `/p/{slug}` | Pesquisa pública por setor |
| `/p/{slug}?tablet=1` | Pesquisa com reinício automático |
| `/login` | Acesso da equipe por e-mail e senha |
| `/auth/first-access` | Troca obrigatória da senha temporária |
| `/dashboard` | Indicadores e filtros por período/setor |
| `/dashboard/manage` | Administração para Admin e Ouvidoria |
| `/tv-wall` | Painel público somente com indicadores agregados |

Na tela inicial, `GET /api/v1/sectors/public` fornece os setores ativos com pesquisa publicada, sem exigir login. Cada cartão permite responder à pesquisa ou abrir o modo totem. Se a API falhar ou não houver pesquisas disponíveis, a página exibe uma mensagem correspondente.

No tablet, após dois minutos sem interação, um aviso oferece 30 segundos para continuar. Expirar ou escolher recomeçar remove as escolhas, o contato e a chave de envio da memória da tela. Durante uma submissão pendente esse aviso não é exibido; a requisição tem timeout e não é apresentada como sucesso se a confirmação falhar. O reinício após a conclusão continua usando o intervalo configurado pela pesquisa.

A confirmação real mostra a referência UUID devolvida pela API, inclusive em reenvios idempotentes. Essa referência identifica o registro; não existe consulta pública de andamento/protocolo. A demonstração não gera referência fictícia.

## Sessão e dados

O Next.js atua como BFF para chamadas autenticadas: access e refresh tokens ficam em cookies `HttpOnly`, `Secure` em produção e `SameSite=Lax`; as chamadas bearer são feitas no servidor. Configure CORS da API com as origens necessárias ao ambiente. Não coloque URL de banco, segredo JWT ou credenciais privadas em variáveis `NEXT_PUBLIC_*`.

A pesquisa pública usa `GET /api/v1/surveys/public/{slug}` e envia para o backend por um Route Handler do Next.js. A chave UUID de idempotência segue no cabeçalho `Idempotency-Key`. NPS de 0 a 10 é obrigatório; notas de 1 a 5 são opcionais. A data e a hora são capturadas automaticamente do aparelho ao iniciar a avaliação e enviadas em `attendedAt` como ISO UTC, sem digitação. Esse instante é preservado nas tentativas de reenvio e renovado a cada nova avaliação; o horário de recebimento no servidor continua separado. Contato só é enviado com consentimento. A API decide os registros de Ouvidoria e grava os dados.

O painel público `/tv-wall` recebe somente agregados e não mostra relatos, telefones ou linhas de respostas. A equipe de Ouvidoria e Admin consultam dados individuais da Ouvidoria; gestores têm somente o dashboard dos setores autorizados e não podem exportar dados brutos.

## Gestão de pesquisas

Admin e Ouvidoria encontram as pesquisas criadas em `/dashboard/manage`. A opção **Excluir pesquisa** solicita confirmação e retira a pesquisa da tela inicial e dos acessos públicos. As avaliações recebidas permanecem nos indicadores, relatórios e Ouvidoria. O setor fica disponível para publicar outra pesquisa. No modo de demonstração, a exclusão fica desativada.

Esse fluxo exige o backend com `GET /api/v1/surveys` e `DELETE /api/v1/surveys/{id}`. Publique a atualização do backend antes do frontend; o arquivamento usa a estrutura existente e não exige migration.

## Notificações

A tela salva destinatários e a preferência de notificação na API. O backend documenta a fila, mas o worker de envio de e-mails ainda precisa ser configurado; não considere o envio operacional até publicar e validar esse serviço. Não inclua comentário ou telefone em notificações.

## Dados históricos Supabase

O diretório `supabase/` e os testes de banco relacionados são mantidos como histórico da primeira implementação. Eles não são usados pelo frontend em runtime e não devem ser executados para configurar esta arquitetura. Não apague migrations/histórico sem um plano separado de arquivamento.

## Verificação

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm exec playwright install chromium
npm run test:e2e
```

O E2E padrão inicia uma demonstração local explícita e não reaproveita um servidor já aberto. Se o ambiente restringir o encerramento de processos, inicie `node scripts/test-server.mjs 3101` e execute os testes em outro terminal com `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3101`; encerre o servidor depois. Use essa opção somente com um servidor de testes controlado.

`npm run test:configuration` faz um build de produção sem API, inicia um servidor local e verifica que demonstração, envio e acesso administrativo ficam bloqueados. Ele não acessa a API externa. **Depois desse smoke test, execute `npm run build` para recompor o artefato com sua configuração habitual; não implante o build de configuração ausente.**

A preparação, os contratos verificados e os resultados desta evolução estão em [Estado inicial](docs/SUPER_PROJECT_BASELINE.md) e [Fase 1](docs/SUPER_PROJECT_PHASE_1.md).

Consulte [Arquitetura](docs/ARCHITECTURE.md), [lacunas de migração](docs/API_MIGRATION_GAPS.md), [validação](docs/VALIDATION.md) e [Gitflow](docs/GITFLOW.md). O frontend não provisiona Aiven nem implanta serviços externos.
