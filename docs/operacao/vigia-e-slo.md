# Vigia de disponibilidade e meta (SLO) — RASCUNHO

> GAP-F6-11 · Etapa 5, lote L3 · 19/12/2026. Ainda **não está rodando**: workflows agendados só rodam a partir do `main`, e a mesclagem depende do sim da Fundadora.

## O que a vigia faz

- **Quando roda:** a cada 60 minutos, no minuto 17 (`.github/workflows/uptime-check.yml`). Também pode ser rodada à mão pela aba Actions.
- **O que confere:** faz só leitura (`GET`) em dois endereços do site:
  - `/api/health`: o servidor responde;
  - `/api/ready`: o servidor fala com o banco (Supabase).
- **Como espera o site acordar:** o Render gratuito dorme depois de 15 minutos parado e leva de 35 s a 1 min para acordar.
  - Cada tentativa espera até 90 s.
  - A página "Application loading" do Render conta como "ainda acordando", não como "fora do ar".
  - Cada endereço tem até 3 tentativas, com 30 s entre elas.
- **Quando avisa:** só se **duas rodadas seguidas** falharem, com 2 minutos entre elas.
  - O aviso é uma issue `[INCIDENTE] Vigia: site sem resposta`, no canal definido na L2.
  - Se já houver uma issue aberta com esse título, a vigia só comenta nela, para não criar repetidas.
  - A vigia não cria rótulos. A Fundadora coloca o rótulo `incidente` quando os rótulos existirem.
- **O que fica registrado:** cada rodada grava no resumo da execução o tempo de resposta de cada endereço. Essa é a série de dados, sem serviço pago.
- **Segurança:**
  - Usa só o `GITHUB_TOKEN` automático, com permissão de ler o repositório e escrever issues.
  - Não faz checkout e não usa actions de terceiros.
  - Não fala com nenhum outro endereço.

## Meta de disponibilidade (SLO)

- **Meta aceita pela Fundadora em 18/12/2026:** **99%** de disponibilidade mensal, medida pela vigia. Isso dá cerca de 7 h fora do ar por mês.
- Uma hora conta como "fora do ar" quando a execução da vigia daquela hora termina com falha, ou seja, duas rodadas sem resposta.
- O tempo de acordar do plano gratuito **não** conta como fora do ar.
- **Prazos de primeira resposta (L2):** SEV-1 no mesmo dia; SEV-2 em 2 dias úteis; SEV-3 na mesma semana. A responsável é a Fundadora. Não há plantão 24 h.

## Custo [WEB, 19/12/2026]

| Serviço | Custo | Observação |
| --- | --- | --- |
| GitHub Actions | R$ 0 | Executores padrão são gratuitos e ilimitados em repositório **público**. Se o repositório virar privado, refazer a conta (cota de US$ 12/mês do plano Free). |
| Render (gratuito) | R$ 0 | São 750 h/mês somadas entre os serviços gratuitos do workspace. Ao esgotar, os serviços ficam suspensos até o dia 1º. A vigia de hora em hora deixa o site acordado cerca de 1/4 do tempo (perto de 190 h/mês), mais o tráfego real. |

**Conferência do Render (feita em 19/12/2026, só leitura, pela API do Render) [WEB]:**
- O workspace `arcana.academy` tem 2 serviços, os dois no plano gratuito:
  - `academiaarcana` (produção): ativo, com deploy automático desligado;
  - `academiaarcana PR #850` (prévia antiga): suspenso pela usuária, então não gasta horas.
- Com um só serviço ativo, o máximo possível num mês é 24 h × 31 dias = 744 h, abaixo das 750 h grátis. A vigia cabe mesmo que deixe o site acordado o mês inteiro, com intervalo de 60 ou de 30 minutos.
- Cuidado: se a prévia da PR #850 for reativada, os dois serviços passam a dividir as 750 h, e aí a conta pode estourar. Ela deve continuar suspensa enquanto a vigia estiver ligada.
- A API não mostra as horas já usadas no mês [UNKNOWN]. Pela conta acima, isso não muda a conclusão.
- A vigia não dispara builds, então não gasta minutos de build.

## Como ensaiar o aviso sem tocar em produção

Só depois da mesclagem e com o sim da Fundadora:

1. Aba **Actions → Academia Arcana Uptime Check → Run workflow**.
2. Escolher `alvo = teste-falha`. Esse alvo é um endereço `.invalid`, que não existe por definição (RFC 2606).
3. Esperar perto de 5 minutos: são duas rodadas, com esperas entre elas.
4. Conferir que apareceu a issue `[INCIDENTE] Vigia: ensaio de aviso (teste-falha)`.
5. Fechar a issue, anotando que foi um ensaio.

## Limites conhecidos

- O GitHub pode atrasar execuções agendadas em horários de pico. Por isso a medição é aproximada, de hora em hora.
- Em repositório público, o GitHub desliga workflows agendados depois de 60 dias sem atividade. Religar pela aba Actions é gratuito.
- Painéis e métricas HTTP detalhadas ficam fora: precisariam de serviço pago ou de avaliação LGPD.

## Como desfazer

- Apagar `.github/workflows/uptime-check.yml`, com autorização da Fundadora, ou desligar o workflow na aba Actions.
- Nada mais depende dele.
