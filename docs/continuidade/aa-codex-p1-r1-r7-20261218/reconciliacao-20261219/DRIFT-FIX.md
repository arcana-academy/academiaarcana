# Correção da corrida preexistente — v1 → v2

Data: 2026-12-18 (autorizada), reconstruída em 2026-12-19 (UTC).

## Autorização

O usuário escolheu explicitamente **“Corrigir a corrida preexistente”**: mudança **test-only**, novo SHA de patch e nova rodada de checks, **sem tocar produção** e **sem commit, push ou integração**.

## Diagnóstico que motivou a correção

Sob `--sequence.shuffle`, `WorkspaceShell.test.tsx` falhava de forma intermitente (≈5 falhas em ≈30 execuções), sempre em dois testes **não alterados** pelo patch:

- `derives page ancestors from the authorized tree, not forged URL parameters`
- `creates a page and opens it in the editor`

Erro típico: `expected '?view=tree&grimoire=foreign&page=p1' to be '?view=tree&page=p1'`.

Causa: o teste afirmava `window.location.search` logo após um `waitFor` focado no artigo; o efeito que normaliza a URL pode assentar depois. **Preexistente**: o mesmo teste existe idêntico na base `be8eae2` e falhou lá também sob embaralhamento (2 falhas em 12 sementes), sem qualquer alteração.

## Mudanças aplicadas

Somente `src/components/workspace/WorkspaceShell.test.tsx`, dois pontos.

### 1. URL normalizada passa a ser aguardada

```ts
// antes
expect(window.location.search).toBe("?view=tree&page=p1");
expect(screen.getByRole("button", { name: "Grimório" }))
  .toHaveAttribute("data-active-path", "true");

// depois
// The forged parameter is dropped by an effect, which can land after the
// editor renders; wait for the normalized URL instead of racing it.
await waitFor(() => expect(window.location.search).toBe("?view=tree&page=p1"));
await waitFor(() =>
  expect(screen.getByRole("button", { name: "Grimório" }))
    .toHaveAttribute("data-active-path", "true"),
);
```

Mesmo padrão já usado nas linhas 1140 e 1155 do arquivo.

### 2. Criação de página aguarda o estado assentar

```ts
// antes
expect(await screen.findByDisplayValue("Nova página")).toBeTruthy();
expect(onCreatePage).toHaveBeenCalledWith({ chapterId: "c1", title: "Nova página" });
expect(screen.getByRole("button", { name: "Nova página" })).toBeTruthy();

// depois
expect(await screen.findByDisplayValue("Nova página")).toBeTruthy();
await waitFor(() => {
  expect(onCreatePage).toHaveBeenCalledWith({ chapterId: "c1", title: "Nova página" });
  expect(screen.getByRole("button", { name: "Nova página" })).toBeTruthy();
});
```

## Identidade dos artefatos

| Artefato | SHA-256 | Escopo |
| --- | --- | --- |
| Patch v1 (reconciliação) | `f15bf21094ea4950d9169388221f5a21876b740b2c16fa2a99d3f3d23e307eea` | 4 testes, `+33/-18` |
| **Patch v2 (v1 + correção)** | `cee98ac7df0224cf66b497143f559951eec5761baf1194cdc61750679ff7f809` | 4 testes, `+46/-25` |

Base inalterada: `ee5172765f47524678b3d5705c72c41bef18832d`. Zero arquivos de produção.

## Verificação

Antes do incidente de persistência (logs originais perdidos, resultados registrados):

- 32 execuções embaralhadas do arquivo: **0 falhas** (16 + 16 sementes).
- Suíte dirigida embaralhada nas sementes 2002 e 2011: 188/188.
- Typecheck, lint, guard e suíte completa: todos verdes.

Reexecutado após a reconstrução (logs em `evidence/`):

- Sementes que antes falhavam (2002, 2004, 2005, 2006, 2011): **37/37 em todas**.
- Dirigida 14/14 arquivos, 188/188 testes; completa 333/333, 2.394/2.394.
- Typecheck `0`, lint `0`, guard 8/8 e matriz 256.

## Interpretação honesta

- A correção elimina as corridas **observadas** no escopo testado; não prova ausência de outras.
- O produto não mudou: um bug real de normalização de URL continuaria falhando, porque o teste espera o valor final correto.
- `NOT_RUN` seguem: build, E2E, auth/RLS, banco real, integrações reais, QA oficial.
