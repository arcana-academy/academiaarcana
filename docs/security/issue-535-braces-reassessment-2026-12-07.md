# Reavaliação da issue #535 — braces

**Data:** 2026-12-07  
**Base examinada:** `98d31cf0aa7474cb46ee7c4253be81587a209aec`  
**Estado:** acompanhamento aberto; não atende aos critérios de fechamento atuais da [issue #535](https://github.com/arcana-academy/academiaarcana/issues/535).

## Evidência

- O [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) foi retirado em 2026-10-23. O GitHub informa que não é uma vulnerabilidade explorável na prática; mantém a descrição original para referência. A retirada não prova que o comportamento descrito deixou de existir.
- O `package-lock.json` ainda contém `braces` 3.0.3, `micromatch` 4.0.8 e `eslint-config-next` 16.4.6. A versão mais recente de `braces` consultada no registro npm é 3.0.3; não foi identificada uma versão corrigida.
- `npm audit --json --force`, sobre o lockfile, informou zero vulnerabilidades altas e sete moderadas; nenhuma foi atribuída a `braces`. As moderadas envolvem `minimatch` e sua cadeia de desenvolvimento. A ausência do alerta retirado não demonstra que a dependência foi removida.
- `npm audit --omit=dev --json --force` informou zero vulnerabilidades na árvore de produção. Estes resultados são um retrato do registro e lockfile na data da consulta, não uma garantia permanente de segurança.

As consultas npm usaram Node 22.22.3 e npm 10.9.8, com `--force` para superar a exigência do projeto de Node 24; não houve instalação, alteração do lockfile ou execução do aplicativo.

## Encaminhamento

Não fechar #535 com base apenas na retirada do alerta: seus critérios atuais exigem corrigir ou remover o caminho de dependência, ou documentar uma substituição que remova o componente. Uma eventual revisão desses critérios depende de decisão dos mantenedores. Continuar acompanhando o uso de padrões glob não confiáveis e investigar separadamente os alertas moderados de `minimatch` antes de propor alterações de dependências.
