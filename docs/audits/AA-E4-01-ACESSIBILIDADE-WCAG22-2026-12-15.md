# AA-E4-01 — Revisão de acessibilidade WCAG 2.2 AA (Etapa 4, lote 1)

> Data: 15/12/2026 · Estado do projeto: DRAFT/NO-GO · QA oficial: NOT_RUN.
> Esta revisão é **técnica e automatizada com inspeção manual por script**. Ela **não** substitui
> o QA oficial nem um teste com pessoas usando leitor de tela (NVDA, VoiceOver), que segue pendente.

## Escopo e método

- [EXEC] Build de produção local (`npm run build` + `npm run start`), dados de Supabase **sintéticos**
  (URL e chave publicável fictícias). Nenhum dado real, nenhum serviço pago.
- Páginas públicas abertas no navegador: `/`, `/login`, `/cadastro`, `/recuperar-senha`,
  `/privacidade`, `/termos` e uma rota inexistente (404).
- Páginas que exigem sessão (`/academia`, `/grimorios` com e sem grimórios): renderizadas no
  servidor com dados sintéticos e abertas no navegador com o CSS real do site (o layout da
  barra lateral foi simulado). [UNKNOWN] o cabeçalho autenticado real não foi auditado neste lote.
- Ferramentas: axe-core (regras WCAG 2.0/2.1/2.2 A e AA) em 320, 390 e 1366 px; percurso só com
  teclado (Tab); largura mínima de 320 px (equivale a zoom de 400%); movimento reduzido;
  tamanho de alvo; medição de contraste **pixel a pixel** do texto sobre imagens de fundo
  (o axe não decide esses casos) em 320–1600 px.

## Resultado

**Problemas encontrados:** 1 · **Corrigidos neste lote:** 1 · **Críticos em aberto:** 0

| # | Problema | Critério | Gravidade | Situação |
|---|----------|----------|-----------|----------|
| 1 | Em `/grimorios`, entre 769 e 1279 px, a frase abaixo do título ficava sobre a parte clara da ilustração da biblioteca (contraste 2,2–4,3; mínimo 4,5). | 1.4.3 Contraste | 🔴 Alta | **Corrigido**: até 960 px vale o degradê vertical do celular; de 961 a 1279 px o degradê escuro cobre a coluna de texto. Depois: mínimo 6,31 em todas as larguras de 320 a 1600 px. |

### Verificações que passaram

| Verificação | Resultado |
|---|---|
| axe-core WCAG 2.2 A/AA (9 rotas públicas + 3 estados autenticados, 2–3 larguras) | 0 violações |
| Idioma da página | `pt-BR` em todas |
| Largura de 320 px (zoom 400%) | sem rolagem horizontal em nenhuma rota |
| Movimento reduzido | nenhuma animação rodando com `prefers-reduced-motion` |
| Imagens | decorativas com `alt=""`; nenhuma imagem quebrada |
| Teclado: login | Email → Senha → Mostrar senha → Entrar → Esqueci minha senha → Criar conta |
| Teclado: cadastro | Email → Senha → Mostrar senha → Confirmar senha → "Tenho 16 anos ou mais" → Criar conta → Entrar |
| Teclado: recuperar senha | Email → Enviar instruções → Voltar ao Login |
| Foco visível | presente em todos os elementos percorridos |
| Contraste de texto (após a correção) | todos ≥ 4,5 (texto normal) / ≥ 3 (texto grande) nas larguras medidas |

### Casos revisados e considerados conformes

- Botões "Entrar", "Explorar a Academia", "Já tenho uma conta" (página inicial): a medição
  automática pegou a borda dourada como fundo. Medido só o interior do botão: 12,6–13,9.
- Losangos "◆" da página inicial (contraste ~4,1): marcados `aria-hidden`, puramente decorativos
  (fora do 1.4.3).
- "Academia Arcana" e "✧" no painel lateral de login/cadastro/recuperar senha em telas largas
  (3,2–3,9): painel `aria-hidden`, texto de marca (exceção de logotipo do 1.4.3).
  **Recomendação** (não obrigatória): clarear esse texto para ≥ 4,5 por conforto de leitura.
- Links da jornada em `/academia` com 20 px de altura: cumprem o 2.5.8 (WCAG 2.2) pela exceção
  de espaçamento (nenhum outro alvo a menos de 24 px). **Recomendação** (2.5.5, nível AAA):
  área de toque de 44 px no celular.

## Pendências

- Teste com leitor de tela real (NVDA/VoiceOver) e com pessoas: não executado. [UNKNOWN]
- Páginas autenticadas além de Academia e Grimórios: fora deste lote.
- `npm run test:e2e` não roda neste ambiente (versão do navegador de testes diferente); fica com a CI.
