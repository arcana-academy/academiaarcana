---
name: arcana-backup
description: Use quando for exportar, importar, recuperar ou versionar páginas e imagens, alterar os formatos arcana-backup ou .arcana, ou planejar cópia e restauração de dados na Academia Arcana.
---

# Backup e recuperação

## 1. Objetivo

Permitir guardar e recuperar conteúdo com integridade comprovada, sem sobrescrever nada automaticamente.

## 2. Condições de ativação

Mudança em `document-backup.ts`, `document-recovery.ts`, `image-backup-*.ts`, em `page_versions` ou em rotina de cópia de dados.

## 3. Escopo

Backup de página, backup completo com imagens, versões anteriores e recuperação. Cópia do banco inteiro depende de autorização e do plano do Supabase.

## 4. Pré-requisitos

Conferir em qual formato o arquivo está e se a etapa correspondente já existe na main.

## 5. Fontes de verdade

| Recurso | Fonte | Situação na main |
|---|---|---|
| Página, `arcana-backup` v1, JSON | `document-backup.ts`, `document-recovery.ts` | Em uso no editor |
| Completo, `arcana-backup-completo` v1, `.arcana` | `image-backup-format.ts`, `image-backup-manifest.ts`, `image-backup-collect.ts`, `image-backup-export.ts`, `image-backup-recovery.ts` | Em uso no editor, quando a página tem imagens |
| Caderno, ZIP com `caderno.json` v1 e um `.arcana` por página | `caderno-backup.ts`, `caderno-recovery.ts`, `src/lib/zip.ts` | Em uso: baixa na tela do caderno e recupera, no grimório, como caderno novo |
| Versões anteriores | `page_versions`, SQL 011 | Em uso: até 30 por página, uma a cada 5 minutos |

Conferir de novo antes de afirmar: a situação muda a cada etapa.

## 6. Procedimento operacional

Exportar:

1. Validar o conteúdo antes de gerar o arquivo.
2. Incluir formato, versão, origem, data e SHA-256 do que for binário.
3. Se uma imagem não puder ser lida, avisar. Não gerar um arquivo que pareça completo.

Recuperar:

1. Tratar o arquivo como não confiável: tamanho, assinatura, versão, estrutura e SHA-256 antes de mostrar.
2. Mostrar o que será recuperado e pedir confirmação.
3. Colocar no editor sem gravar. A pessoa salva quando quiser.
4. Só aceitar na mesma página e na mesma revisão. Conteúdo legado não substitui V2.

Alterar o formato: aumentar a versão e continuar lendo a anterior.

## 7. Restrições

- Nunca restaurar por cima de dados de forma automática.
- Nunca apagar o original depois de exportar ou recuperar.
- Cópia guardada não é restauração comprovada: só a leitura de volta prova.
- `src/lib/editor/image-backup-reader.ts` pode existir sem commit na pasta da Fundadora. É trabalho dela: não criar por cima nem incluir sem ela pedir.

## 8. Critérios de aceitação

O arquivo exportado é lido de volta e devolve conteúdo e imagens idênticos, e arquivo adulterado é recusado.

## 9. Validações obrigatórias

Testes `test-editor-backup`, `test-editor-recovery` e `test-editor-image-backup-*`, com ida e volta, arquivo cortado e arquivo alterado.

## 10. Tratamento de erros

Arquivo inválido: dizer o motivo em português claro e manter a página como estava.

## 11. Condições de interrupção

- Recuperação que sobrescreveria conteúdo sem confirmação.
- Restauração em banco real.

## 12. Evidências esperadas

SHA-256 antes e depois, e o resultado da ida e volta.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), dizendo o que foi restaurado de verdade e o que só foi exportado.

## 14. Relação com outras Skills

Depende do formato de `arcana-editor` e das tabelas de `arcana-supabase`. `arcana-security` revisa a leitura de arquivos.
