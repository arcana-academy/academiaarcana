# Agentes, fontes de verdade e lacunas

Conferido em 26/12/2026 (AA-CLAUDE-SETUP-001).

## Onde cada regra mora

| Assunto | Fonte única |
|---|---|
| Autorizações, comandos e catálogo | `CLAUDE.md` |
| Aviso do Next.js | `AGENTS.md`, bloco escrito pelo próprio Next.js |
| Estados e modelo de relatório | `.claude/skills/arcana-governance/` |
| Procedimento de cada área | `.claude/skills/arcana-<área>/SKILL.md` |
| Banco | `database/sql/` |
| Exclusão de conta a pedido | `docs/exclusao-de-conta.md` |
| Publicação e versão no ar | `docs/publicacao.md` |

## Compatibilidade

| Agente | Lê sozinho | Skills do projeto |
|---|---|---|
| Claude Code | `CLAUDE.md`, que importa `AGENTS.md` | `.claude/skills/` |
| Codex | `AGENTS.md` | `.agents/skills/`, que não existe aqui |
| Outros | Conferir a documentação de cada um | Não presumir |

O `AGENTS.md` traz, fora do bloco do Next.js, um aviso curto que manda ler o `CLAUDE.md` e a Skill da área. Assim há uma só cópia das regras. Copiar as Skills para `.agents/skills/` criaria duas versões, e atalhos de pasta do Git costumam falhar no Windows.

Os comandos com `/` são do Claude Code. No Codex, pedir para ler `.claude/skills/<comando>/SKILL.md`.

## Registros de continuidade

Cada registro tem um só lugar. Não criar cópia com outro nome.

| Registro | Onde está |
|---|---|
| Estado do projeto e atividade atual | Git e PRs, lidos por `/arcana-status` |
| Decisões | Mensagem do commit e descrição do PR da etapa |
| Bloqueios e lacunas | Tabela no fim deste documento |
| Identidade visual | `.claude/skills/arcana-design-system/identidade.md` |
| Passagem entre agentes | `/arcana-handoff` |
| Skills e ferramentas | `docs/continuity/SKILLS_REGISTRY.md` |

## Skills anteriores

| Antes | Agora |
|---|---|
| `arcana-continuidade` | `arcana-continuity`, `arcana-git` |
| `arcana-banco` | `arcana-supabase` |
| `arcana-cadernos-editor` | `arcana-editor`, `arcana-grimorios`, `arcana-backend` |
| `arcana-validacao` | `arcana-testing`, `arcana-debugging` |
| `arcana-visual` | `arcana-design-system`, `arcana-flonts`, `arcana-accessibility` |

## Lacunas

| Lacuna | Estado | Quem resolve |
|---|---|---|
| Significado operacional de STOP, HOLD, BLOCKED e NO-GO, redigido nesta etapa | UNVERIFIED | Fundadora confirma |
| AA-BB-002 traz "proposta para aprovação" na capa; AA-IDV-011 o registra como aprovado e encerrado | UNVERIFIED | Fundadora confirma |
| Paleta e fontes oficiais diferentes das usadas no site | HOLD | Fundadora decide |
| Artes do Flonts e da marca fora do repositório; uso no site por autorizar | HOLD | Fundadora |
| Área livre e tamanho mínimo da marca | HOLD | Fundadora |
| Valores de XP, níveis, conquistas e missões | HOLD | Fundadora |
| Intervalos de revisão, rubricas e conteúdo das trilhas | HOLD | Fundadora |
| Backup completo sem botão na tela e sem leitor na main | PARTIAL | Etapa própria |
| Hospedagem ainda aponta para comandos que não existem neste repositório | BLOCKED | Antes de publicar |
| Roteiro de exclusão de conta sem ensaio com conta fictícia | NOT_RUN | Fundadora, antes do primeiro pedido real |
| Comportamento de agentes ao seguir cada Skill | NOT_RUN | Uso nas próximas etapas |
