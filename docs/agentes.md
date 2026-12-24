# Agentes, fontes de verdade e lacunas

Conferido em 24/12/2026 (AA-CLAUDE-SKILLS-001).

## Onde cada regra mora

| Assunto | Fonte única |
|---|---|
| Autorizações, comandos e catálogo | `CLAUDE.md` |
| Aviso do Next.js | `AGENTS.md`, bloco escrito pelo próprio Next.js |
| Estados e modelo de relatório | `.claude/skills/arcana-governance/` |
| Procedimento de cada área | `.claude/skills/arcana-<área>/SKILL.md` |
| Banco | `database/sql/` |

## Compatibilidade

| Agente | Lê sozinho | Skills do projeto |
|---|---|---|
| Claude Code | `CLAUDE.md`, que importa `AGENTS.md` | `.claude/skills/` |
| Codex | `AGENTS.md` | `.agents/skills/`, que não existe aqui |
| Outros | Conferir a documentação de cada um | Não presumir |

Hoje o Codex não recebe as regras da Academia, só o aviso do Next.js.

### Proposta, ainda não aplicada

Acrescentar ao `AGENTS.md`, fora do bloco do Next.js:

```
## Academia Arcana

Antes de agir, leia `CLAUDE.md`: ele traz as autorizações, os comandos e o catálogo.
Para cada área, leia `.claude/skills/arcana-<área>/SKILL.md`.
Uma Skill não autoriza nenhuma operação.
```

Assim há uma só cópia das regras. Copiar as Skills para `.agents/skills/` criaria duas versões, e atalhos de pasta do Git costumam falhar no Windows. Decisão da Fundadora.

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
| `SITE_URL` usada na recuperação de senha e ausente do `.env.example` | PARTIAL | Etapa própria |
| Sem cabeçalho CSP geral, lint ou integração contínua; TypeScript sem modo estrito | PARTIAL | Etapa própria |
| Hospedagem ainda aponta para comandos que não existem neste repositório | BLOCKED | Antes de publicar |
| Comportamento de agentes ao seguir cada Skill | NOT_RUN | Uso nas próximas etapas |
