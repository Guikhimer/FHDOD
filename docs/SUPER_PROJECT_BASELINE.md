# Super Projeto — estado inicial e limites da Fase 1

Data: 03/12/2026 (America/Sao_Paulo).

## Git e preservação

- Projeto principal: `C:/Users/Guilherme/Documents/HTML/Trabalho-ecommerce/FHDOD`.
- Branch original: `feat/refinamento_projeto`.
- Commit inicial: `4f6be811de23e9be667679bffd5feaf4b2adbaae`.
- `git status --porcelain=v1` inicial vazio: nenhuma alteração pendente.
- Branch de trabalho solicitada: `feature/super-project`, criada sobre o commit acima, preservando a versão atual em vez de trocar a base por outra branch.
- `.env` e `.env.local` existem, são ignorados e não foram lidos, copiados ou alterados. Apenas `.env.example` é versionado.
- Os dois projetos de referência não serão modificados. Não haverá fusão direta, merge nas branches principais, push ou deploy nesta fase.
- O build/servidor Next pode atualizar `next-env.d.ts`; qualquer alteração gerada será revisada antes do commit.

## Escopo autorizado

Somente preparação e Fase 1: sessão, demonstração explícita, confirmação real do envio, privacidade no abandono do totem e organização do estado da pesquisa. A Fase 2 exige nova aprovação. Regras de acesso, NPS, notas opcionais, elegibilidade da Ouvidoria, consentimento e retenção permanecem vigentes.

## Funcionalidades existentes

- Início público: setores publicados, links de pesquisa e modo tablet.
- Pesquisa: escala 1–5 opcional, NPS 0–10 obrigatório, voltar, limpar nota, comentário e contato somente com nota 1/2, consentimento, aumento do texto, leitura por voz, Libras global e teclado numérico no tablet.
- Envio: instante do aparelho capturado no início, UUID de idempotência preservado em reenvios e escolhas mantidas após falha.
- Sessão: login, cookies HttpOnly, refresh, logout e troca obrigatória de senha.
- Dashboard: métricas, distribuição, comparação por setor e filtros por setor/data.
- Gestão: criação de setor/pesquisa/pergunta/conta, arquivamento de pesquisa, desativação de pergunta, preferências de e-mail e atualização do status da Ouvidoria.
- Excel: paginação dos dados na API, respostas/notas históricas e aba de Ouvidoria conforme perfil; rejeição de exportação que atinge o limite.
- TV: somente agregados públicos e polling de 30 segundos.
- Demonstração anterior: ativada implicitamente quando falta a origem da API, sem persistência de avaliações.
- Artefatos Supabase: históricos, fora do runtime REST atual.

## Rotas iniciais

| Rota | Finalidade |
| --- | --- |
| `/` | Setores e acesso público |
| `/p/[slug]` | Pesquisa; `?tablet=1` ativa tablet |
| `/login` | Entrada da equipe |
| `/auth/first-access` | Troca de senha |
| `/dashboard` | Indicadores autorizados |
| `/dashboard/manage` | Pesquisas e gestão |
| `/dashboard/tv-wall` | Acesso da equipe à TV |
| `/tv-wall` | TV pública agregada |
| `POST /api/surveys/[slug]` | BFF de envio |
| `GET /api/reports` | Geração Excel |

## Dependências iniciais

Node disponível: 24.14.0. Nenhuma dependência instalada/atualizada para esta fase. As faixas permanecem em `package.json`; o lockfile permanece como referência das resoluções.

| Dependência de runtime | Faixa declarada | Instalada |
| --- | --- | --- |
| @radix-ui/react-slot | ^1.2.3 | 1.3.3 |
| class-variance-authority | ^0.7.1 | 0.7.1 |
| clsx | ^2.1.1 | 2.1.1 |
| exceljs | ^4.4.0 | 4.4.0 |
| lucide-react | ^0.563.0 | 0.563.0 |
| next | ^16.1.6 | 16.3.8 |
| react / react-dom | ^19.2.4 | 19.3.0 |
| server-only | ^0.0.1 | 0.0.1 |
| tailwind-merge | ^3.4.0 | 3.7.0 |
| zod | ^4.3.6 | 4.6.5 |

Ferramentas: TypeScript 5.9.3; ESLint 9.39.5; eslint-config-next 16.3.8; Vitest 4.1.11; Playwright 1.63.0; axe Playwright 4.13.0; PGlite 0.3.16; Tailwind/PostCSS 4.3.3; Prettier 3.9.9; @types/node 22.20.5; @types/react 19.3.0; @types/react-dom 19.3.0. O override de UUID transitivo do ExcelJS é preservado.

## Contratos disponíveis e verificados

A cópia da API principal foi localizada depois da análise comparativa, em `C:/Users/Guilherme/Documents/HTML/Trabalho-ecommerce/backend-FHDOD`, commit `ab38f3f803c90c07f6c82a9cdf644b91930dd6ea`. Leitura somente; nenhum teste, migração ou alteração executado nesse repositório. Isso permite verificar o contrato local, mas não confirma a versão implantada.

Fontes: `docs/API.md`, `src/config/openapi.ts`, `src/config/openapi-schemas.ts`, controlador/serviço de pesquisas e serviço de autenticação desse checkout. A especificação de respostas é parcialmente descritiva; a forma do sucesso de envio foi conferida também no código.

| Operação da API principal, prefixo `/api/v1` | Contrato confirmado |
| --- | --- |
| POST `/auth/login` | `{email,password}` → `{accessToken,refreshToken,tokenType:"Bearer",expiresIn,mustChangePassword}` |
| POST `/auth/refresh` | `{refreshToken}` → novo par; rotação transacional, sem reaproveitamento concorrente confirmado |
| POST `/auth/logout` | `{refreshToken}` → 204 |
| PATCH `/auth/password` | `{currentPassword,newPassword}` → 204 |
| GET `/auth/me` | Perfil ativo e `mustChangePassword` |
| GET `/sectors/public` | Setores públicos |
| GET `/surveys/public/{slug}` | Pesquisa publicada, setor, perguntas e intervalo de reinício |
| POST `/surveys/public/{slug}/responses` | `Idempotency-Key` UUID; corpo com `attendedAt`, `npsScore`, `answers`, ocorrência opcional; sucesso `{id: UUID,repeated: boolean}`; 201 novo, 200 repetido |
| GET `/dashboard/metrics` | Agregados autorizados, datas ISO; sem respostas individuais |
| GET `/tv/metrics` | Agregados públicos globais, `sectors:[]` |
| GET/POST `/sectors` | Listagem autorizada/criação |
| GET/POST `/surveys`, DELETE `/surveys/{id}` | Listagem/publicação/arquivamento com histórico preservado |
| GET/POST `/questions`, PATCH `/questions/{id}` | Listagem/criação/desativação; não há edição completa contratada |
| GET/PUT `/settings/notifications` | Preferências, sem entrega de e-mail operacional confirmada |
| GET/POST `/users` | Administração de contas pelo Admin |
| GET `/complaints`, PATCH `/complaints/{id}` | `{items,limit,offset}` sem total; atualização de status |
| GET `/reports/responses` | `{items,limit,offset}`, limit 1–100 e offset até 100000 |

As capacidades documentadas da API não ampliam automaticamente a autorização de negócio do frontend. Exemplo: a API documenta algumas operações de perguntas para gestores; o principal continua restringindo gestores à consulta do dashboard, conforme decisão vigente.

### Fronteira frontend/backend

| Melhoria | Executável no principal? | Limite/dependência |
| --- | --- | --- |
| Cookies renovados nos redirecionamentos | Sim | Contrato atual de refresh; concorrência entre instâncias/abas requer garantias adicionais na API |
| Demonstração explícita e bloqueio por configuração ausente | Sim | Não precisa de novo endpoint |
| Referência verdadeira após envio | Sim | `{id,repeated}` já existe; não há consulta pública de protocolo |
| Inatividade e limpeza do tablet | Sim | Política de interface local, sem mudar o envio/retenção do banco |
| Redutor e separação do fluxo | Sim | Preservar validações e payload atuais |
| Paginação da Ouvidoria (Fase 2) | Sim | Contrato não fornece total; não inventar esse campo |
| Revelação auditada de telefone | Não integralmente | Falta operação específica e listagem sem contato completo |
| Histórico operacional, responsável e prazo | Não integralmente | Faltam campos/operações contratadas |
| Edição/reordenação segura de perguntas | Não integralmente | Rotas atuais só criam/desativam |
| Pareamento/revogação de TV | Não | API atual oferece apenas métricas públicas |
| Worker de e-mail/exportação assíncrona | Não | Serviço/backend operacional indisponível neste escopo |
| Pesquisa multissetor/escalas/novos perfis | Não autorizado | Mudança de negócio e contrato separado |

Não haverá cópia de código dos projetos de referência. A implementação da Fase 1 será original, aproveitando conceitos aprovados e as dependências já existentes.

## Resultados antes da implementação

| Comando | Resultado inicial |
| --- | --- |
| `npm test` | 5 arquivos, 29 testes aprovados |
| `npm run typecheck` | Aprovado |
| `npm run lint` | Aprovado |
| `npm run build` | Aprovado, Next 16.3.8; rotas geradas sem erro |
| `npm run test:e2e` com CI=1 | Sete cenários chegaram ao marcador de término sem falha reportada, mas o processo ficou preso no encerramento e foi interrompido com saída 1. Resultado global inconclusivo, não considerado aprovado. |

Os testes de banco usam PGlite em memória e o SQL histórico Supabase: não comprovam o backend REST vigente. E2E usa demonstração local e mock para Libras; não grava dados reais e não comprova o serviço externo de tradução nem produção.

## Riscos de regressão a observar

- Demonstração precisa continuar disponível de forma explícita e inequivocamente sem gravação.
- NPS zero, notas puladas e comentários elegíveis precisam manter seus resultados.
- Reenvio precisa preservar chave e instante do aparelho.
- Reinício não pode deixar dados do paciente anterior, nem confirmar um envio que falhou.
- Renovação precisa alcançar tanto a resposta do navegador quanto a renderização do servidor.
- O contrato de sucesso não deve ser substituído por UUID produzido no navegador.
- Alterações do fluxo não devem remover Libras, áudio, teclado numérico ou ampliação do texto.
