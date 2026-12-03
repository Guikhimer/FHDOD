# Super Projeto — entrega da Fase 1

Data: 03/12/2026. Branch: `feature/super-project`.

## Escopo e preservação

Preparação e Fase 1 executadas somente no projeto principal. A linha de base está em [SUPER_PROJECT_BASELINE.md](SUPER_PROJECT_BASELINE.md), incluindo commit original, funcionalidades, rotas, dependências e contratos consultados. Nenhuma dependência foi adicionada ou atualizada. Nenhum endpoint foi criado na API externa, nenhum dos projetos de referência foi alterado e nenhum código foi copiado deles.

Mantidos: marca FHDOD, rotas públicas, modo tablet, Libras, voz, teclado numérico, ampliação do texto, notas opcionais, NPS obrigatório (inclusive zero), consentimento, elegibilidade da Ouvidoria por nota 1/2, perfis e escopo dos gestores, filtros atuais, exportações e TV agregada. Nenhuma rotina de exclusão no banco foi introduzida.

## Implementações e problemas corrigidos

### Sessão

- Uma única saída do proxy aplica cookies renovados tanto a respostas normais quanto a redirecionamentos.
- Cookies renovados são encaminhados à renderização do servidor; o navegador recebe o mesmo par.
- Primeiro acesso e exportação passam pela verificação/renovação, além do dashboard e login.
- Cookies continuam HttpOnly, SameSite=Lax e Secure em produção; respostas do proxy são privadas e sem cache.
- Falhas de rede/5xx em `/auth/me` não consomem um refresh automaticamente.
- Falha na renovação não apaga cookies que uma resposta concorrente pode ter acabado de renovar; logout explícito continua removendo ambos.
- Testes confirmam isolamento entre requisições simultâneas de usuários diferentes. Isso não resolve a corrida do mesmo refresh entre abas/instâncias (pendência abaixo).

### Configuração e demonstração

- Ausência de API não ativa mais demonstração nem fabrica um administrador.
- Demonstração requer `FHDOD_DEMO_MODE=true`, ausência de API e ambiente fora de produção.
- API configurada sempre tem precedência sobre a flag.
- Páginas públicas e login informam indisponibilidade. BFF de envio e Excel retornam 503, sem sucesso ou dados fictícios.
- A demonstração local continua disponível, identificada e sem persistência.
- Inicializador E2E define o ambiente dentro do Node, evitando que uma variável vazia removida pelo shell no Windows faça o Next carregar uma URL do `.env`. Arquivos de ambiente do usuário não foram editados.

### Envio e confirmação

- O contrato local conferido devolve `{id: UUID,repeated: boolean}` em 201/200. O BFF valida e repassa a referência persistida, sem inventar campos do backend.
- A tela só conclui após validar a confirmação do BFF. Resposta inesperada, rede ou timeout mantêm as escolhas e permitem reenvio com a mesma chave.
- A referência exibida é o ID recebido da API. Números aleatórios e fallback fixo de protocolo foram removidos.
- Não há funcionalidade de consulta pública de andamento. A interface não promete essa capacidade.
- Demonstração informa que nada foi armazenado/enviado e não exibe uma referência fictícia.
- O envio ao backend tem timeout de 15 segundos; o cliente mantém seu timeout de 20 segundos. Timeout não é tratado como confirmação de gravação nem como prova de que o servidor não gravou.

### Estado e privacidade da pesquisa

- Estado de negócio extraído para um redutor original: iniciar, notas, NPS, voltar, avançar, envio, falha, confirmação e reinício.
- A chave e o instante original são preservados em falhas e reenvios. Uma avaliação nova captura novos valores.
- Notas limpas são omitidas, não convertidas em zero. NPS zero continua válido.
- Corrigir a última nota baixa limpa o complemento local que perdeu elegibilidade, sem excluir ou alterar registros no servidor.
- Respostas, comentário, telefone, consentimento e chave ficam somente em memória e são limpos na conclusão/reinício.
- No tablet, 120 segundos sem interação abrem aviso com 30 segundos para continuar. Escape e o botão de continuar preservam o preenchimento; expiração ou reinício explícito limpam a tela.
- O aviso usa diálogo nativo, fundo indisponível, foco inicial, circulação de Tab/Shift+Tab e retorno ao título após reinício. A contagem é anunciada uma vez, sem fala repetida a cada segundo.
- O componente de inatividade não é montado durante submissão pendente. Não reinicia ou confirma um envio em andamento.
- Textos residuais de outra instituição/identificação fixa de totem foram corrigidos para preservar a identidade FHDOD.

## Arquivos modificados

### Runtime e fronteiras

- `.env.example` (somente exemplo, sem segredos).
- `src/lib/runtime-config.ts` — modo explícito.
- `src/proxy.ts` — renovação e cookies.
- `src/lib/auth.ts`, `src/lib/api.ts`, `src/lib/dashboard.ts` — configuração coerente.
- `src/lib/survey-receipt.ts` — confirmação validada.
- `src/app/api/surveys/[slug]/route.ts`, `src/app/api/reports/route.ts` — BFF fechado por ausência de configuração.
- `src/components/ServiceUnavailable.tsx` — mensagem institucional de indisponibilidade.
- `src/app/page.tsx`, `src/app/login/page.tsx`, `src/app/p/[slug]/page.tsx`, `src/app/tv-wall/page.tsx`, `src/app/dashboard/layout.tsx`, `src/app/dashboard/manage/page.tsx` — modo explícito, sem fallback implícito.

### Pesquisa

- `src/lib/survey-flow.ts` — redutor e composição das etapas.
- `src/components/SurveyForm.tsx` — integração do redutor e recibo real.
- `src/components/TabletInactivity.tsx` — aviso e limpeza.
- `src/app/globals.css` — estilos do novo aviso e referência longa.

### Verificação e documentação

- `tests/proxy.test.ts`, `tests/runtime-config.test.ts`, `tests/auth-profile.test.ts`, `tests/survey-route.test.ts`, `tests/survey-flow.test.ts` — testes novos.
- `tests/home-page.test.ts`, `tests/e2e/survey.spec.ts` — atualização dos contratos de demonstração/recibo.
- `tests/e2e/phase-one.spec.ts` — regressões novas de navegador.
- `playwright.config.ts`, `scripts/test-server.mjs` — servidor isolado explícito, sem reaproveitar servidor desconhecido.
- `scripts/verify-unconfigured.mjs`, `package.json` — build e smoke test local de configuração de produção.
- `README.md`, `docs/ARCHITECTURE.md`, `docs/API_MIGRATION_GAPS.md`, `docs/VALIDATION.md`, este relatório e a linha de base.

`next-env.d.ts` é gerado pelo Next durante build/dev; sua diferença automática foi retirada antes da entrega, preservando a versão inicial. Imagens/traces/resultados de testes permanecem ignorados pelo Git. `package-lock.json`, `.env`, `.env.local`, migrações e recursos da marca permanecem sem alteração.

## Testes e evidências reais

| Verificação | Resultado |
| --- | --- |
| Baseline: Vitest | 5 arquivos, 29 testes aprovados |
| Baseline: TypeScript, lint e build | Aprovados |
| Baseline: E2E com inicializador antigo | Inconclusivo no encerramento; interrompido, saída 1. Não contado como aprovado |
| Fase 1: `npm test` | 10 arquivos, 67 testes aprovados |
| Fase 1: `npm run typecheck` | Aprovado, saída 0, também após restaurar o arquivo gerado `next-env.d.ts` |
| Fase 1: `npm run lint` | Aprovado, saída 0, incluindo scripts de verificação |
| E2E completo com servidor local explicitamente controlado | 11 cenários aprovados, saída 0 |
| E2E padrão com encerramento permitido fora do sandbox | 11 cenários aprovados, saída 0; o sandbox do Windows restringia a limpeza dos processos |
| E2E adicional do aviso em 390×844 | 1 cenário aprovado, saída 0; captura visual inspecionada |
| `npm run test:configuration` | Build de produção aprovado e 7 verificações HTTP reais locais aprovadas, saída 0 |
| `npm run build` final com configuração habitual | Aprovado, saída 0, Next 16.3.8; todas as rotas preservadas |

O smoke test de configuração constrói sem origem de API e com a flag demo ligada em produção, inicia um servidor local e verifica quatro páginas, bloqueio do dashboard, rejeição do envio e rejeição do Excel. Ele não usa backend nem pacientes. Seu artefato não deve ser implantado; executar `npm run build` novamente recompõe o artefato com a configuração habitual.

Os testes de navegador cobrem: NPS zero, notas opcionais, consentimento, retorno após falha, preservação do instante/chave, reinício após conclusão, abandono e continuação do tablet, envio pendente, confirmação inválida, referência real simulada no contrato, zoom, teclado, axe, painel, TV, Excel e Libras. O serviço externo de Libras e a resposta confirmada da API são simulados nos testes correspondentes, explicitamente: não comprovam integração real ou persistência externa.

Falhas encontradas durante a validação foram corrigidas: o primeiro teste novo detectou que Shift+Tab podia sair dos botões do diálogo; foi acrescentada circulação explícita e a suíte passou. Uma tentativa de servidor manual pelo shell perdeu a variável vazia e mostrou 404; foi interrompida e substituída pelo inicializador Node, com modo demo confirmado antes dos testes. Não houve envio de avaliação à API externa nessa tentativa.

## Critérios de aceitação

| Critério | Estado |
| --- | --- |
| Estado inicial preservado e branch exclusiva criada | Atendido |
| Cookies novos também no redirect de login | Atendido por teste específico |
| Nenhum perfil/sucesso demo automático sem API | Atendido em unitários e produção local |
| Nenhum protocolo fabricado | Atendido no BFF e navegador |
| Reenvio preserva chave/instante; NPS 0 continua válido | Atendido |
| Totem permite continuar e limpa dados ao abandonar | Atendido, incluindo teclado, axe e tela estreita |
| Envio pendente não reinicia pelo aviso | Atendido no redutor e navegador |
| Recursos existentes, marca e Libras preservados | Sem regressão detectada nas verificações executadas; serviço externo não validado |
| Refresh simultâneo da mesma sessão entre instâncias | Parcial: depende de contrato/coordenação backend; não apresentado como resolvido |
| Integração com backend implantado | Pendente de ambiente isolado; fonte local conferida |

## Impedimentos e contratos necessários

### Concorrência da mesma sessão

O serviço local da API bloqueia a sessão, revoga o refresh apresentado e emite outro par. Duas instâncias com o mesmo token podem produzir um sucesso e um 401. O frontend não possui armazenamento compartilhado autorizado para coordenar essas instâncias. Cache global de credenciais no proxy não foi introduzido.

Contrato necessário, ainda NÃO disponível: manter a operação existente `POST /api/v1/auth/refresh` e seu corpo/resposta, mas definir uma garantia de concorrência. Opções a serem decididas no backend: coalescer pedidos concorrentes ou reconhecer repetição limitada da mesma rotação e devolver o mesmo par já emitido, com janela definida e testada pelo responsável da API. Isso precisa preservar revogação/logout, expiração, isolamento de usuário e rejeição de replay fora da política. Alternativamente, prover coordenação distribuída aprovada. Nenhum novo endpoint foi presumido ou implementado.

Aceite pendente: duas requisições realmente simultâneas da mesma sessão não derrubam um acesso legítimo; não emitem pares incompatíveis; logout impede recuperação posterior; usuários distintos permanecem isolados. Exige teste de integração da API em ambiente fictício e múltiplas instâncias.

### Versão implantada e persistência

A origem consultada foi o checkout local da API, não produção. Antes de liberar esta fase para implantação, confirmar no ambiente de testes que o sucesso público devolve `{id,repeated}`, que reenvio preserva o ID e que os cookies renovados funcionam no fluxo completo. Um corpo incompatível agora gera falha de confirmação, preservando a chave para nova tentativa, em vez de afirmar uma gravação sem evidência.

### Funcionalidades posteriores

Revelação auditada de contato, histórico operacional completo, edição/reordenação de perguntas, pareamento de TV, exportação assíncrona e worker de e-mail continuam nas dependências do baseline. Não foram simulados nem implementados nesta fase. Nenhuma URL/coluna nova foi tratada como contrato existente.

## Regressões possíveis e próximos passos

- Ambientes que dependiam de demo implícita precisam optar explicitamente em desenvolvimento. Em produção, configuração ausente bloqueia o serviço intencionalmente.
- Um backend implantado com resposta diferente do checkout exige alinhamento; não flexibilizar a validação para voltar a inventar confirmação.
- Navegadores de tablet precisam oferecer `<dialog>`; houve validação em Chromium, não em todos os aparelhos físicos. Validar os dispositivos do hospital antes de liberar.
- O relógio do aparelho continua sendo a origem do instante da avaliação, conforme regra atual; não foi convertido em horário verificado de atendimento.
- Sem regressões detectadas nos cenários aprovados; isso não equivale a comprovação de produção, carga, entrega de e-mail ou conformidade integral.

Recomendação: revisar esta fase e validar o backend de testes. Somente após aprovação, iniciar a Fase 2 (paginação da Ouvidoria, erros estruturados, atalhos/ajuda dos indicadores e compartilhamento da pesquisa). Não houve avanço funcional para a Fase 2, merge, push ou deploy.
