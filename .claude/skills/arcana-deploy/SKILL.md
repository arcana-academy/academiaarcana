---
name: arcana-deploy
description: Use quando for avaliar se a Academia Arcana está pronta para publicar, preparar build de produção, conferir Render, Campos Cloud ou variáveis de ambiente, ou planejar deploy e volta atrás.
---

# Publicação

## 1. Objetivo

Deixar a publicação preparada e reversível, com decisão final da Fundadora.

## 2. Condições de ativação

Pedido ligado a deploy, hospedagem, domínio, ambiente ou prontidão.

## 3. Escopo

Build, configuração, prontidão e plano de volta. Não executa deploy sem autorização.

## 4. Pré-requisitos

Main testada, banco compatível e acesso de leitura à hospedagem.

## 5. Fontes de verdade

Configuração atual do serviço, conferida na hora, `package.json` e `.env.example`.

## 6. Procedimento operacional

1. Escrever qual commit seria publicado.
2. Rodar as verificações de `arcana-testing` nesse commit, com `npm run build`.
3. Conferir a prontidão:

| Item | Exigência |
|---|---|
| Node | 24.x |
| Variáveis | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `SITE_URL` com o endereço público |
| Supabase Auth | Endereço do site e retornos permitidos iguais ao endereço público |
| Banco | Todos os SQL que o código exige, já aplicados |
| Comandos | Build e início existentes neste repositório |
| Verificação de saúde | Rota que exista |
| Custo | Zero |

4. Escrever como voltar: commit anterior e efeito no banco.
5. Pedir a decisão GO, com commit, efeito e volta.
6. Depois de autorizado e publicado: abrir o site, entrar, salvar, recarregar e recuperar senha.

Campos Cloud, hospedagem em uso:

- Configuração, passo a passo, volta atrás e versões publicadas: `docs/publicacao.md`.
- Plano, limites e cobrança: conferir no painel, com a data.
- Conferir: Node 24, memória, CPU, disco, GitHub, Docker, variáveis no build e na execução, porta, domínio, HTTPS, registros, reinício, volta de versão e o que gera cobrança.
- Render e Dado Cloud ficam como estão. Não alterar, desligar nem apagar.
- Dockerfile só se o provedor exigir.

O que a aplicação precisa, em qualquer provedor:

| Item | Valor |
|---|---|
| Instalar, construir, iniciar | `npm ci`, `npm run build`, `npm start` |
| Porta | Variável `PORT`, lida pelo Next.js |
| Variáveis `NEXT_PUBLIC_*` | Presentes já no build; mudou o valor, novo build |
| Verificação de saúde | `/`, que não depende do banco |
| Memória do servidor | Cerca de 175 MB após 50 acessos sem login; uso real será maior |
| Memória no build | Pico de cerca de 570 MB |
| Disco | Cerca de 433 MB de dependências e 29 MB de build |

Medidas de 25/12/2026, na nuvem, com Next.js 16.5.3. Repetir antes de decidir.

## 7. Restrições

- Nunca publicar automaticamente nem ligar o deploy automático.
- Merge não é autorização de publicação.
- Não contratar nem aumentar plano, nem criar serviço pago.
- Não mostrar valor de variável em relatório.
- A versão no ar está em `docs/publicacao.md`. Toda versão nova é NO-GO até a Fundadora autorizar aquele commit.

## 8. Critérios de aceitação

Todos os itens da tabela conferidos, plano de volta escrito e GO da Fundadora.

## 9. Validações obrigatórias

Build do commit exato e conferência da configuração por leitura.

## 10. Tratamento de erros

Falha após publicar: voltar ao commit anterior conforme o plano autorizado, guardar o registro e investigar com `arcana-debugging`.

## 11. Condições de interrupção

- Item da tabela sem resposta.
- Serviço que exija plano pago.

## 12. Evidências esperadas

Commit, saída do build e tabela de prontidão preenchida.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), terminando em GO recomendado ou NO-GO, com motivos.

## 14. Relação com outras Skills

Depende de `arcana-testing`, `arcana-git`, `arcana-security` e `arcana-cost-control`.
