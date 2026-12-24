---
name: arcana-security
description: Use quando a mudança envolver login, sessão, senha, permissão, RLS, segredo, upload, conteúdo de usuário, dependência, cabeçalho HTTP, XSS ou CSRF, ou ao revisar a segurança da Academia Arcana.
---

# Segurança

## 1. Objetivo

Impedir acesso indevido, vazamento e execução de conteúdo malicioso.

## 2. Condições de ativação

Mudança nas áreas citadas, revisão antes de publicar ou suspeita de falha.

## 3. Escopo

Revisão e regras de segurança da aplicação. A criação de políticas segue `arcana-supabase`.

## 4. Pré-requisitos

Saber quem pode fazer o quê e qual entrada vem de fora.

## 5. Fontes de verdade

`src/proxy.ts`, `src/lib/supabase/config.ts`, `src/app/auth/`, `src/lib/editor/*-security.ts`, `database/sql/` e `next.config.ts`.

## 6. Procedimento operacional

1. **Sessão:** `src/proxy.ts` só renova. Cada página, ação e rota confere com `getUser()`.
2. **Isolamento:** filtro por `user_id` no código e RLS no banco. Os dois.
3. **Entrada:** tipo, tamanho e formato conferidos no servidor. JSON recusa chaves como `__proto__`.
4. **XSS:** sem `dangerouslySetInnerHTML`. Conteúdo passa pelo esquema do editor.
5. **CSRF:** alteração só por POST, PUT ou Server Action, nunca por GET. As rotas de gravação usam PUT, que o navegador só envia a partir do próprio site enquanto não houver CORS liberado: não liberar.
6. **Redirecionamento:** só para caminhos internos conhecidos.
7. **Arquivos:** conferir assinatura, dimensões e tamanho, não a extensão. Servir com `nosniff` e sem cache público.
8. **Mensagens:** não revelar se a conta existe nem detalhe interno.
9. **Dependências:** `npm audit` para consulta. Atualizar exige autorização.
10. **Segredos:** procurar no diff antes de enviar. O repositório é público.

## 7. Restrições

- Teste de invasão só na cópia local, com contas fictícias.
- Não ler nem mostrar o conteúdo de `.env.local`.
- Não enfraquecer uma proteção para um teste passar.
- Falha encontrada não vai para issue, PR ou arquivo público antes da correção: relatar à Fundadora em particular.

## 8. Critérios de aceitação

Outra pessoa, sessão ausente e entrada adulterada são recusadas, e nenhum segredo aparece no diff.

## 9. Validações obrigatórias

Caso de duas contas, `test-editor-security`, demais testes da área e `npm run test:e2e:login`.

## 10. Tratamento de erros

Segredo exposto: avisar a Fundadora na hora para trocar a chave. Apagar o arquivo não resolve, porque o histórico guarda.

## 11. Condições de interrupção

- Vazamento ou acesso indevido confirmado.
- Correção que exige mudar permissão no banco real.

## 12. Evidências esperadas

Tentativa feita, resposta recebida e arquivo que protege.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com gravidade, alcance e correção de cada achado.

## 14. Relação com outras Skills

Revisa `arcana-backend`, `arcana-supabase`, `arcana-editor` e `arcana-deploy`.
