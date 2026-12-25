---
name: arcana-performance
description: Use quando uma tela da Academia Arcana estiver lenta, o editor travar, o bundle crescer, a memória subir ou uma consulta demorar, ou antes de otimizar qualquer coisa.
---

# Desempenho

## 1. Objetivo

Melhorar o que foi medido como lento, sem trocar segurança ou clareza por velocidade.

## 2. Condições de ativação

Lentidão relatada, documento grande, lista longa, imagens pesadas ou pedido de otimização.

## 3. Escopo

Carregamento, memória, bundle e consultas.

## 4. Pré-requisitos

Medida inicial em build de produção (`npm run build` e `npm start`). O modo de desenvolvimento é mais lento e não serve de base.

## 5. Fontes de verdade

Medição feita nesta versão. Limites do editor em `src/lib/editor/document-security.ts`.

## 6. Procedimento operacional

1. Definir a ação lenta e medir três vezes. Guardar a mediana.
2. Achar o gargalo: rede, consulta, servidor, JavaScript ou desenho da tela.
3. Tratar o gargalo:

| Gargalo | Primeira opção |
|---|---|
| Consulta | Pedir só as colunas usadas, evitar uma consulta por item, conferir índice |
| Lista longa | Paginar no servidor |
| JavaScript | Manter no servidor o que não precisa de navegador; carregar o editor só na página de edição |
| Imagem | Dimensões declaradas, tamanho adequado, carregamento sob demanda |
| Memória | Liberar `URL.createObjectURL`, ouvintes e temporizadores |

4. Medir de novo do mesmo jeito.

## 7. Restrições

- Sem medida antes e depois, não há otimização.
- Não guardar em cache compartilhado conteúdo de uma pessoa.
- Não tirar validação, filtro por `user_id` nem limite de tamanho.
- Índice novo é SQL: segue `arcana-supabase`.

## 8. Critérios de aceitação

Ganho medido e repetível, com o mesmo comportamento.

## 9. Validações obrigatórias

Medidas antes e depois e as verificações de `arcana-testing`.

## 10. Tratamento de erros

Sem ganho claro: desfazer a mudança e registrar o que foi aprendido.

## 11. Condições de interrupção

A melhora exige plano pago, serviço novo ou mudança de arquitetura.

## 12. Evidências esperadas

Tabela com antes, depois, ambiente e tamanho dos dados.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com a tabela de medidas.

## 14. Relação com outras Skills

Apoia `arcana-frontend`, `arcana-editor` e `arcana-supabase`.
