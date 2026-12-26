# Registro de Skills e ferramentas

Conferido em 26/12/2026 (AA-CLAUDE-SETUP-001 e AA-CLAUDE-STACK-002). Estar aqui não autoriza instalar, ativar nem usar em operação externa.

| Classe | Significado neste registro |
|---|---|
| APPROVED | Do próprio projeto ou nativo do Claude Code |
| AVAILABLE | Já ativo na conta, com conteúdo comparado à fonte oficial |
| OPTIONAL | Útil, mas não instalado. Exige análise e autorização |
| HOLD | Parada até avaliação complementar ou decisão da Fundadora |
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
| 17 agentes, `.claude/agents/arcana-agente-*` | APPROVED |
| Skill `ponytail`, cópia sem alteração do commit c018488, licença MIT na pasta | APPROVED |

## Catálogos avaliados

Commit da fonte na data da conferência. Leitura dos arquivos, sem executar nada.

| Fonte | Commit | Licença | Classe | Observação |
|---|---|---|---|---|
| NVIDIA/SkillSpector | 507556b | Apache-2.0 | APPROVED | Versão 2.14.0, fora do repositório. Ver abaixo |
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
| rtk-ai/rtk | 71ee889 | Apache-2.0 | HOLD | Altera os comandos por hook e resume a saída, o que pode esconder um erro. Ganho não medido aqui. O proxy é programa separado, com licença BUSL-1.1: BLOCKED |
| NVIDIA/skills | 6082b69 | Apache-2.0 e CC-BY-4.0 | INCOMPATIBLE | 739 Skills de outra área |

## Avaliação AA-CLAUDE-STACK-002

SkillSpector 2.14.0 com `--no-llm`, mais leitura de hooks, licença e envio de dados. Nenhum instalador ou hook foi executado. A nota vai de 0 a 100, e 100 é o maior risco.

| Fonte | Commit | Nota | Classe | Motivo |
|---|---|---|---|---|
| DietrichGebert/ponytail | c018488 | 0 em 7 Skills | APPROVED | Só a Skill principal. O plugin fica fora: tem hooks em toda sessão e em toda mensagem |
| mksglu/context-mode | 8733ce4 | 0 em 3 Skills | HOLD | A nota não cobre o servidor e os hooks, que executam código e podem barrar comandos. Licença Elastic 2.0 |
| thedotmack/claude-mem | f4c4646 | até 100 | BLOCKED | Telemetria ligada de fábrica, atualização automática, captura de telas e IA extra para resumir a sessão. `MEMORIA.md` atende |
| tashfeenahmed/freellmapi | cba628f | NOT_RUN | BLOCKED | Encaminha as mensagens a modelos externos. O autor diz que não é para produção |
| affaan-m/ECC | 88e768f | 32 de 329 analisadas | DUPLICATE | Plugin em HOLD por análise incompleta e hooks. As Skills úteis ao projeto deram nota baixa, mas repetem as `arcana-*` |
| obra/superpowers | 522986d | até 100 | AVAILABLE | Os alertas altos lidos são exemplos do próprio texto, sem ação maliciosa. Já ativo na conta |
| Panniantong/Agent-Reach | af15a76 | 100 | BLOCKED | Lê redes sociais com a conta da pessoa. Sem uso no projeto |
| heydamir/unslop | 7b01aa9 | 58, incompleta | HOLD | A identidade oficial e `arcana-design-system` prevalecem |
| elvarofficial/teardown | a91262a | 73 | INCOMPATIBLE | Cria simulador 3D de máquinas |
| pbakaus/impeccable | c4038df | 100, incompleta | HOLD | Hooks que rodam um programa a cada edição |
| pierridotite/mobile-agent-testers | 5d7ccc9 | 100 | INCOMPATIBLE | Testa aplicativo de celular, com vários agentes. Aqui é site |
| pierridotite/web-agent-testers | af82597 | 100 | HOLD | Vários agentes ao mesmo tempo. O agente `usuario-iniciante` e o Playwright atendem |
| microsoft/playwright-cli | e21cc1f | 95, incompleta | DUPLICATE | O projeto já tem Playwright |
| yamadashy/repomix | c29f84a | só as Skills | INCOMPATIBLE | Junta o repositório inteiro no contexto, o contrário de busca seletiva |
| vercel-labs/skills | cf40f6e | 20 | DUPLICATE | Instalador de Skills. Aqui cada uma entra por cópia conferida |
| vercel-labs/agent-skills | 18e8440 | até 100 | HOLD | A de React deu 59. `arcana-frontend` e a documentação do Next.js instalado atendem |
| supabase/agent-skills | c9be0e9 | 0 e 64 | AVAILABLE | Os alertas da nota 64 são menções a chaves no texto. Já ativo na conta |
| anthropics/skills | 719bc4d | 13 e 49 | OPTIONAL | Só `frontend-design` e `webapp-testing` analisadas |
| trailofbits/skills | c8b8821 | de 0 a 100 | OPTIONAL | `differential-review`, `fp-check` e `variant-analysis` completas e com nota baixa. CC BY-SA 4.0 |
| semgrep/skills | 68177b8 | até 100 | HOLD | Licença própria da Semgrep. O CodeQL já roda no GitHub |
| gitleaks/gitleaks | 5f6ec56 | Não é Skill | APPROVED | 8.30.1, soma conferida. Uso avulso, fora do repositório |
| VoltAgent/claude-code-skills | ce4763d | 100 | INCOMPATIBLE | Lista de links, sem Skill própria |
| cisco-ai-defense/skill-scanner | 8ca4e5a | NOT_RUN | OPTIONAL | Segunda opinião, sem necessidade agora |
| NVIDIA/skills | 6082b69 | NOT_RUN | INCOMPATIBLE | Sem Skill para React, Next.js, TypeScript, PostgreSQL ou segurança de aplicação web. Assinaturas: NOT_RUN |

Gitleaks em 68 commits de todas as branches: 2 ocorrências, ambas a chave publicável do Supabase em `.env.example`, que é pública por natureza. Nenhum segredo.

## Integrações

| Assunto | O que usar | Escrita externa |
|---|---|---|
| GitHub, GitHub Actions | `gh api` e os fluxos em `.github/workflows/` | Só com autorização |
| Supabase, PostgreSQL | Supabase local descartável nos testes. Conector da conta só para leitura | Só com autorização |
| Next.js, React, TypeScript | Documentação em `node_modules/next/dist/docs/` e `npm run typecheck` | Não |
| TipTap e outras bibliotecas | Context7 da conta, sem enviar código do projeto | Não |
| Playwright, Docker, acessibilidade | Testes do projeto, com axe-core | Não |
| Campos Cloud | API descrita em `docs/publicacao.md`. Nenhum conector oficial verificado | Só com autorização |
| Desempenho, SEO e OWASP | `arcana-performance`, `arcana-frontend`, `arcana-security` e CodeQL | Não |

Nenhum servidor MCP foi acrescentado: o projeto não precisa de `.mcp.json`.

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

- Instalar sempre com a versão fixada, `skillspector==2.14.0`. O pacote é igual ao código da NVIDIA na etiqueta v2.14.0. Ele não traz atestado de origem no PyPI.
- Controle: reprovou a Skill maliciosa de exemplo com 100 e aprovou a limpa com 0. Nas 41 Skills do projeto e na `ponytail`: nota 0, sem alerta. Nos 17 agentes: nota 21, por um alerta lido e descartado, a ferramenta `Write` seguida da linha `skills:` no cabeçalho do `programador`.
- Pasta com muitas Skills: analisar uma a uma, porque o lote para no limite sem reprovar.
- Mesmo com `--no-llm`, a análise pode enviar nomes e versões de dependências ao OSV.dev. A documentação oferece modo sem rede. Nesta nuvem o OSV.dev está bloqueado: a conferência de dependências usou só a lista embutida.
- O ambiente da nuvem é temporário: a instalação se perde e precisa ser refeita.

## Não ativar

- Equipes nativas experimentais (Agent Teams): HOLD, consumo adicional.
- Plugins de publicação, vendas, jogos, telefonia ou engenharia civil: INCOMPATIBLE com este projeto.
