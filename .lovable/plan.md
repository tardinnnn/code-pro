## Arsenal Tech — Planos, Limites e Pagamentos

Objetivo: transformar o app em SaaS com plano Free limitado, trial de 7 dias do Pro sem cartão, e assinatura paga via Paddle.

### Planos (valores propostos — ajuste se quiser)

| | Free | Pro — R$ 29/mês ou R$ 290/ano | Premium — R$ 79/mês ou R$ 790/ano |
|---|---|---|---|
| Análises de código / mês | 15 | 150 | ilimitado |
| Conjuntos de questões / mês | 10 | 100 | ilimitado |
| Pesquisas (estudos) / mês | 10 | 100 | ilimitado |
| Git Doctor / mês | 10 | ilimitado | ilimitado |
| Upload .zip | 5 MB / 40 arquivos | 25 MB / 200 arquivos | 100 MB / 500 arquivos |
| Publicar no GitHub | não | sim | sim |

Novo usuário entra em **trial Pro de 7 dias, sem cartão**. Ao expirar, cai automaticamente para Free (limites acima), sem perder histórico nem dicionário.

### Banco de dados

- `subscriptions` — um registro por usuário: plano (`free`/`pro`/`premium`), status (`trialing`/`active`/`canceled`/`expired`), fim do trial, período atual, IDs do Paddle. Criado automaticamente no cadastro já em trial de 7 dias.
- `usage_events` — registro de cada ação cobrável (tipo, usuário, mês de referência), usado para contar consumo do mês.
- Função no banco `current_plan(user_id)` e `check_and_consume(user_id, feature)` que valida o limite e registra o uso de forma atômica.
- Acesso: cada pessoa só enxerga a própria assinatura e o próprio consumo; escrita apenas pelo servidor.

### Backend

- Middleware de cota aplicado em `analyzeCode`, `generateQuestionSet`, `researchTopic`, `gitDoctor` e `generateQuiz`: antes de chamar a IA, consome a cota; se estourou, retorna erro claro com o plano atual e quanto falta para o reset.
- Validação de tamanho/quantidade de arquivos no upload conforme plano.
- Server functions novas: `getMySubscription` (plano, status, dias de trial restantes, consumo x limite de cada recurso) e `createCheckout` (gera link de checkout Paddle do plano/ciclo escolhido).
- Webhook Paddle em `src/routes/api/public/webhooks/paddle.ts` com verificação de assinatura, atualizando `subscriptions` em criação, renovação, cancelamento e falha de pagamento.

### Frontend

- Página `/planos`: tabela dos 3 planos, alternância mensal/anual, botão de assinar (checkout Paddle) e destaque do plano atual.
- Widget na sidebar: plano atual, aviso de trial ("faltam X dias") e barra de consumo do mês.
- Página `/conta`: assinatura, uso detalhado por recurso, gerenciar/cancelar assinatura.
- Quando a cota estoura: diálogo explicando o limite atingido com CTA para upgrade (em vez de erro cru).
- Páginas públicas de **Termos de Uso** e **Política de Privacidade** (LGPD), linkadas no rodapé e no checkout.

### Ordem de execução

1. Migração do banco (subscriptions, usage_events, funções, trial automático no cadastro).
2. Camada de cota no backend + server functions de assinatura.
3. UI: /planos, /conta, widget de uso, diálogos de limite.
4. Ativar Paddle, criar os produtos/preços e ligar checkout + webhook.
5. Termos e Política de Privacidade.

### Observações técnicas

- Pagamentos exigem plano Pro do Lovable; a ativação do Paddle abre um formulário para você preencher (email, nome, empresa).
- O ambiente de teste (sandbox) é criado na hora; cobrança real só após verificação do Paddle.
- Contagem de uso é por mês-calendário para Free e por ciclo de cobrança para assinantes.
