# FHDOD — Pesquisa de satisfação

Interface web para coleta de avaliações de satisfação hospitalar e acompanhamento de indicadores por período e setor. Inclui pesquisas públicas, modo totem e gestão de pesquisas para a equipe autorizada. Desenvolvida com Next.js, React e TypeScript. A aplicação usa a API REST independente FHDOD; o navegador não acessa PostgreSQL e não usa credenciais Supabase. A API é a única camada que se conecta ao PostgreSQL hospedado.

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

Abra `http://localhost:3000`. Sem `NEXT_PUBLIC_API_URL`, as páginas usam dados demonstrativos e nenhuma avaliação é persistida. Consulte [API.md do backend](../backend-FHDOD/docs/API.md) e [SECURITY.md](../backend-FHDOD/docs/SECURITY.md) para contratos e configuração da API.

## Executar com Docker Compose

Docker Compose inicia o frontend, a API e um PostgreSQL local. O volume `fhdod-postgres` preserva o banco entre reinicializações. A migração da API roda antes de iniciar o backend. A configuração usa uma conta PostgreSQL separada para execução e outra para migrações.

```powershell
Copy-Item .env.docker.example .env.docker
```

Edite `.env.docker` e substitua todos os valores de exemplo por segredos fortes. Para gerar valores seguros com OpenSSL, use `openssl rand -hex 32`; credenciais do PostgreSQL usam formato hexadecimal para evitar caracteres reservados em URLs. Não versione `.env.docker`.

```powershell
docker compose --env-file .env.docker up -d --build
docker compose --env-file .env.docker ps
```

Acesse `http://localhost:3000`. Para acompanhar a inicialização: `docker compose --env-file .env.docker logs -f`. Para reconstruir após atualizar o código: `docker compose --env-file .env.docker up -d --build`. Para encerrar preservando os dados: `docker compose --env-file .env.docker down`. O comando `down -v` apaga o volume local do PostgreSQL e os dados armazenados.

O compose é destinado ao desenvolvimento e à execução local. A configuração de Next.js permanece compatível com a Vercel; o frontend hospedado pode continuar apontando `NEXT_PUBLIC_API_URL` ao backend Render. O compose não publica PostgreSQL na rede do host. Crie o primeiro Admin por procedimento controlado no backend e entregue a senha temporária por canal seguro. Faça backups do volume conforme a política operacional do hospital. Ao atualizar, publique primeiro o backend e aplique a migration; depois atualize o frontend.

| Rota | Uso |
| --- | --- |
| `/` | Lista pública de setores com pesquisa publicada e acesso para responder |
| `/p/{slug}` | Pesquisa pública por setor |
| `/p/{slug}?tablet=1` | Pesquisa com reinício automático |
| `/login` | Acesso da equipe por e-mail e senha |
| `/auth/first-access` | Troca obrigatória da senha temporária |
| `/dashboard` | Indicadores e filtros por período/setor |
| `/dashboard/manage` | Administração para Admin e Ouvidoria |
| `/dashboard/audit` | Histórico de ações para Admin |
| `/tv-wall` | Painel público somente com indicadores agregados |

Na tela inicial, `GET /api/v1/sectors/public` fornece os setores ativos com pesquisa publicada, sem exigir login. Cada cartão permite responder à pesquisa ou abrir o modo totem. Se a API falhar ou não houver pesquisas disponíveis, a página exibe uma mensagem correspondente.

## Sessão e dados

O Next.js atua como BFF para chamadas autenticadas: access e refresh tokens ficam em cookies `HttpOnly`, `Secure` em produção e `SameSite=Lax`; as chamadas bearer são feitas no servidor. Configure CORS da API com as origens necessárias ao ambiente. Não coloque URL de banco, segredo JWT ou credenciais privadas em variáveis `NEXT_PUBLIC_*`.

A pesquisa pública usa `GET /api/v1/surveys/public/{slug}` e envia para o backend por um Route Handler do Next.js. A chave UUID de idempotência segue no cabeçalho `Idempotency-Key`. NPS de 0 a 10 é obrigatório; notas de 1 a 5 são opcionais. O PostgreSQL grava `attended_at` e `created_at` usando o relógio do servidor, em UTC; horários enviados pelo dispositivo não definem filtros nem relatórios. A interface mostra datas em `America/Sao_Paulo`. Contato só é enviado com consentimento. Tags vinculadas às perguntas aparecem quando a nota está dentro do limite configurado e são opcionais.

O painel público `/tv-wall` recebe somente agregados e não mostra relatos, telefones ou linhas de respostas. A equipe de Ouvidoria e Admin consultam dados individuais da Ouvidoria; gestores têm somente o dashboard dos setores autorizados e não podem exportar dados brutos.

## Gestão de pesquisas

Admin e Ouvidoria encontram as pesquisas, perguntas e tags em `/dashboard/manage`. A equipe pode associar tags a perguntas e definir a nota máxima que as exibe. A Ouvidoria filtra manifestações pelas tags; os indicadores e a exportação também aceitam esse filtro. A opção **Excluir pesquisa** solicita confirmação e retira a pesquisa da tela inicial e dos acessos públicos. As avaliações recebidas permanecem nos indicadores, relatórios e Ouvidoria. O setor fica disponível para publicar outra pesquisa. No modo de demonstração, a exclusão fica desativada.

Somente Admin consulta `/dashboard/audit`. A API registra ações administrativas nos módulos de perguntas, tags, setores, pesquisas, usuários, configurações e mudanças de status da Ouvidoria. O histórico evita armazenar senhas, contatos e textos de manifestação.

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

Consulte [Arquitetura](docs/ARCHITECTURE.md), [lacunas de migração](docs/API_MIGRATION_GAPS.md), [validação](docs/VALIDATION.md) e [Gitflow](docs/GITFLOW.md). O frontend não provisiona Aiven nem implanta serviços externos.
