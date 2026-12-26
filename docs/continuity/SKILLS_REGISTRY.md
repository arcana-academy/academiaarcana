# Registro de Skills e ferramentas

Conferido em 26/12/2026 (AA-CLAUDE-SETUP-001). Estar aqui não autoriza instalar, ativar nem usar em operação externa.

| Classe | Significado neste registro |
|---|---|
| APPROVED | Do próprio projeto ou nativo do Claude Code |
| AVAILABLE | Já ativo na conta, com conteúdo comparado à fonte oficial. Análise do SkillSpector: NOT_RUN |
| OPTIONAL | Útil, mas não instalado. Exige análise e autorização |
| DUPLICATE | O projeto já tem equivalente |
| INCOMPATIBLE | Não serve a este projeto |
| UNVERIFIED | Conteúdo ou origem sem conferência completa |
| BLOCKED | Não usar |

## Do projeto e nativos

| Recurso | Classe |
|---|---|
| 25 Skills de área, `.claude/skills/arcana-*` | APPROVED |
| 16 comandos novos, com `/arcana-security` atendido pela Skill de mesmo nome | APPROVED |
| `/code-review`, `/simplify`, `/context`, `/usage`, `/compact`, `/doctor`, `/model` | APPROVED |
| Playwright do projeto, com axe-core | APPROVED |

## Catálogos avaliados

Commit da fonte na data da conferência. Leitura dos arquivos, sem executar nada.

| Fonte | Commit | Licença | Classe | Observação |
|---|---|---|---|---|
| NVIDIA/SkillSpector | c41a67a | Apache-2.0 | OPTIONAL | Versão 2.14.0. Não instalado. Ver abaixo |
| cisco-ai-defense/skill-scanner | 8ca4e5a | Apache-2.0 | OPTIONAL | Segunda opinião, só se o SkillSpector deixar dúvida |
| obra/superpowers | 522986d | MIT | AVAILABLE | 7.1.0, Skills idênticas à fonte. Traz hook que injeta texto no início da sessão |
| supabase/agent-skills | c9be0e9 | MIT | AVAILABLE | Só o histórico de mudanças difere da fonte |
| anthropics/skills: frontend-design | 719bc4d | Própria, em `LICENSE.txt` | AVAILABLE | Idêntica à fonte. A identidade oficial prevalece |
| anthropics/skills: demais | 719bc4d | Varia por Skill | OPTIONAL | Sem necessidade atual |
| anthropics/claude-plugins-official | c9308d8 | Apache-2.0 | OPTIONAL | Sem necessidade atual |
| vercel-labs/agent-skills: React e interface | 18e8440 | Sem arquivo na raiz | UNVERIFIED | A cópia ativa na conta vem de outro autor e difere da fonte |
| vercel-labs/agent-skills: publicação | 18e8440 | Sem arquivo na raiz | INCOMPATIBLE | Publica na Vercel. A hospedagem é a Campos Cloud |
| vercel-labs/web-interface-guidelines | 434b7f9 | MIT | OPTIONAL | Texto de consulta. `arcana-accessibility` cobre o essencial |
| upstash/context7 | 3925157 | MIT | UNVERIFIED | Já conectado na conta. Serviço externo: enviar só a dúvida, nunca código do projeto |
| rtk-ai/rtk | bfdbcec | Apache-2.0 | OPTIONAL | Só filtro local. O proxy é programa separado, com licença BUSL-1.1: BLOCKED |
| NVIDIA/skills | 6082b69 | Apache-2.0 e CC-BY-4.0 | INCOMPATIBLE | 739 Skills de outra área |

## Ferramentas indicadas pela Fundadora

Avaliadas em 26/12/2026 só pela documentação e por páginas públicas. Nada foi instalado, e o código não foi analisado.

| Fonte | Licença | Classe | Motivo |
|---|---|---|---|
| Twigpine/openclaude | MIT só nas modificações | BLOCKED | O projeto declara ter partido do código do Claude Code, que é da Anthropic. Risco jurídico, sem uso no site |
| iv-org/invidious | AGPL-3.0 | INCOMPATIBLE | O YouTube notificou o projeto em 2023 e bloqueia servidores dele. Os vídeos falhariam para os alunos |
| THU-MAIC/OpenMAIC | MIT, com um pacote LGPL-3.0 | INCOMPATIBLE | Sistema separado que depende de modelo de IA, em geral pago por uso. Serve de inspiração para `arcana-learning` |
| Imbad0202/academic-research-skills | CC BY-NC 4.0 | OPTIONAL | Só para uso pessoal não comercial, fora do site. Traz hooks. As citações ainda exigem conferência humana |
| jingyaogong/minimind | Apache-2.0 | INCOMPATIBLE | Material para aprender a treinar IA. Exige placa de vídeo, e o modelo sabe pouco para ensinar |

## SkillSpector

Comando da documentação oficial: `uv tool install --python 3.13 skillspector`, depois `skillspector scan CAMINHO --no-llm`.

- `uv` e Python 3.13 existem no ambiente da nuvem. Falta a autorização para instalar.
- Mesmo com `--no-llm`, a análise pode enviar nomes e versões de dependências ao OSV.dev. A documentação oferece modo sem rede.
- O ambiente da nuvem é temporário: a instalação se perde e precisa ser refeita.

## Não ativar

- Equipes nativas experimentais (Agent Teams): HOLD, consumo adicional.
- Plugins de publicação, vendas, jogos, telefonia ou engenharia civil: INCOMPATIBLE com este projeto.
