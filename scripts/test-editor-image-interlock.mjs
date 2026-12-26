import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const form = fs.readFileSync(
  "src/app/(portal)/grimorios/editor-pagina-form.tsx",
  "utf8"
);

const controle = fs.readFileSync(
  "src/components/editor/editor-image-controls.tsx",
  "utf8"
);

const editor = fs.readFileSync(
  "src/components/editor/arcana-editor.tsx",
  "utf8"
);

function extrairFuncao(texto, nome) {
  const ast = ts.createSourceFile(
    "arquivo.tsx",
    texto,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  const encontradas = [];

  function visitar(no) {
    if (
      ts.isFunctionDeclaration(no) &&
      no.name?.text === nome
    ) {
      encontradas.push(no.getText(ast));
    }

    ts.forEachChild(no, visitar);
  }

  visitar(ast);

  assert.equal(
    encontradas.length,
    1,
    "Funcao ausente ou duplicada: " + nome
  );

  return encontradas[0];
}

const funcao = extrairFuncao(
  form,
  "iniciarInsercaoImagem"
);

const javascript = ts.transpileModule(
  funcao,
  {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.None,
    },
  }
).outputText;

function ambiente(opcoes = {}) {
  const alteracoes = [];

  const contexto = {
    inserindoImagemRef: {
      current: false,
    },

    salvandoRef: {
      current: false,
    },

    recuperandoRef: {
      current: false,
    },

    erroVisualRef: {
      current: "",
    },

    documentoProtegido: false,
    conflitoSalvamento: false,

    setInserindoImagem(valor) {
      alteracoes.push(valor);
    },

    ...opcoes,
  };

  vm.createContext(contexto);

  vm.runInContext(
    javascript,
    contexto,
    { timeout: 1000 }
  );

  return {
    contexto,
    alteracoes,

    iniciar() {
      return contexto.iniciarInsercaoImagem();
    },
  };
}

let total = 0;

function teste(nome, executar) {
  executar();

  total++;

  console.log("PASS - " + nome);
}

teste(
  "01 - adquire bloqueio quando livre",
  () => {
    const a = ambiente();

    assert.equal(
      typeof a.iniciar(),
      "function"
    );
  }
);

teste(
  "02 - ativa referencia sincrona",
  () => {
    const a = ambiente();

    a.iniciar();

    assert.equal(
      a.contexto.inserindoImagemRef.current,
      true
    );
  }
);

teste(
  "03 - comunica estado visual ocupado",
  () => {
    const a = ambiente();

    a.iniciar();

    assert.deepEqual(
      a.alteracoes,
      [true]
    );
  }
);

teste(
  "04 - rejeita segunda insercao simultanea",
  () => {
    const a = ambiente();

    a.iniciar();

    assert.equal(a.iniciar(), null);
  }
);

teste(
  "05 - rejeita insercao durante salvamento",
  () => {
    const a = ambiente({
      salvandoRef: { current: true },
    });

    assert.equal(a.iniciar(), null);
    assert.equal(a.alteracoes.length, 0);
  }
);

teste(
  "06 - rejeita insercao durante recuperacao",
  () => {
    const a = ambiente({
      recuperandoRef: { current: true },
    });

    assert.equal(a.iniciar(), null);
    assert.equal(a.alteracoes.length, 0);
  }
);

teste(
  "07 - rejeita documento protegido",
  () => {
    const a = ambiente({
      documentoProtegido: true,
    });

    assert.equal(a.iniciar(), null);
  }
);

teste(
  "08 - rejeita documento com erro visual",
  () => {
    const a = ambiente({
      erroVisualRef: {
        current: "Documento invalido",
      },
    });

    assert.equal(a.iniciar(), null);
  }
);

teste(
  "09 - rejeita conflito de salvamento",
  () => {
    const a = ambiente({
      conflitoSalvamento: true,
    });

    assert.equal(a.iniciar(), null);
  }
);

teste(
  "10 - libera referencia sincrona",
  () => {
    const a = ambiente();

    const liberar = a.iniciar();

    liberar();

    assert.equal(
      a.contexto.inserindoImagemRef.current,
      false
    );
  }
);

teste(
  "11 - comunica estado visual livre",
  () => {
    const a = ambiente();

    a.iniciar()();

    assert.deepEqual(
      a.alteracoes,
      [true, false]
    );
  }
);

teste(
  "12 - liberacao repetida e idempotente",
  () => {
    const a = ambiente();

    const liberar = a.iniciar();

    liberar();
    liberar();
    liberar();

    assert.deepEqual(
      a.alteracoes,
      [true, false]
    );
  }
);

teste(
  "13 - permite nova operacao apos liberar",
  () => {
    const a = ambiente();

    a.iniciar()();

    assert.equal(
      typeof a.iniciar(),
      "function"
    );
  }
);

teste(
  "14 - liberacao antiga nao desbloqueia nova operacao",
  () => {
    const a = ambiente();

    const primeira = a.iniciar();

    primeira();

    const segunda = a.iniciar();

    primeira();

    assert.equal(
      a.contexto.inserindoImagemRef.current,
      true
    );

    segunda();

    assert.equal(
      a.contexto.inserindoImagemRef.current,
      false
    );
  }
);

teste(
  "15 - operacoes independentes nao interferem",
  () => {
    const a = ambiente();
    const b = ambiente();

    const liberarA = a.iniciar();
    const liberarB = b.iniciar();

    liberarA();

    assert.equal(
      b.contexto.inserindoImagemRef.current,
      true
    );

    liberarB();
  }
);

teste(
  "16 - respeita mudanca sincrona de salvamento",
  () => {
    const a = ambiente();

    a.contexto.salvandoRef.current = true;

    assert.equal(a.iniciar(), null);

    a.contexto.salvandoRef.current = false;

    assert.equal(
      typeof a.iniciar(),
      "function"
    );
  }
);

teste(
  "17 - respeita mudanca sincrona de recuperacao",
  () => {
    const a = ambiente();

    a.contexto.recuperandoRef.current = true;

    assert.equal(a.iniciar(), null);

    a.contexto.recuperandoRef.current = false;

    assert.equal(
      typeof a.iniciar(),
      "function"
    );
  }
);

teste(
  "18 - ciclos sucessivos nao acumulam bloqueios",
  () => {
    const a = ambiente();

    for (let i = 0; i < 100; i++) {
      const liberar = a.iniciar();

      assert.equal(
        typeof liberar,
        "function"
      );

      liberar();
    }

    assert.equal(
      a.contexto.inserindoImagemRef.current,
      false
    );

    assert.equal(a.alteracoes.length, 200);
  }
);

teste(
  "19 - tentativa rejeitada preserva bloqueio atual",
  () => {
    const a = ambiente();

    const liberar = a.iniciar();

    assert.equal(a.iniciar(), null);

    assert.deepEqual(a.alteracoes, [true]);

    liberar();
  }
);

teste(
  "20 - bloqueio externo nao altera estado local",
  () => {
    const a = ambiente({
      salvandoRef: { current: true },
      recuperandoRef: { current: true },
    });

    assert.equal(a.iniciar(), null);

    assert.equal(
      a.contexto.inserindoImagemRef.current,
      false
    );
  }
);

teste(
  "21 - estrutura de protecao da recuperacao",
  () => {
    const codigo = extrairFuncao(
      form,
      "recuperarCopiaSeguranca"
    );

    assert.match(
      codigo,
      /if\s*\(\s*inserindoImagemRef\.current\s*\|\|/
    );
  }
);

teste(
  "22 - estrutura de protecao da exportacao",
  () => {
    const codigo = extrairFuncao(
      form,
      "exportarCopiaSeguranca"
    );

    assert.match(
      codigo,
      /if\s*\(\s*inserindoImagemRef\.current\s*\|\|/
    );
  }
);

teste(
  "23 - estrutura de protecao da alternancia",
  () => {
    const codigo = extrairFuncao(
      form,
      "alternarModo"
    );

    assert.match(
      codigo,
      /if\s*\(\s*inserindoImagemRef\.current\s*\|\|/
    );
  }
);

teste(
  "24 - estrutura de protecao do atalho salvar",
  () => {
    const codigo = extrairFuncao(
      form,
      "aoPressionar"
    );

    assert.match(
      codigo,
      /!inserindoImagemRef\.current\s*&&/
    );
  }
);

teste(
  "25 - estrutura de protecao do submit",
  () => {
    assert.match(
      form,
      /async function salvar\([^)]*\)\s*\{\s*if\s*\(\s*inserindoImagemRef\.current\s*\|\|/
    );
  }
);

teste(
  "26 - estrutura de aquisicao antes da validacao",
  () => {
    const codigo = extrairFuncao(
      controle,
      "inserirImagem"
    );

    const aquisicao = codigo.indexOf(
      "iniciarInsercaoImagem()"
    );

    const validacao = codigo.indexOf(
      "await registro.registrar"
    );

    assert.ok(aquisicao >= 0);
    assert.ok(validacao > aquisicao);

    assert.match(
      codigo,
      /if\s*\(!liberarOperacao\)\s*\{\s*return;/
    );
  }
);

teste(
  "27 - estrutura de liberacao no finally",
  () => {
    const codigo = extrairFuncao(
      controle,
      "inserirImagem"
    );

    assert.match(
      codigo,
      /finally\s*\{[\s\S]*?liberarOperacao\(\);/
    );
  }
);

teste(
  "28 - estrutura de preservacao apos encaminhamento",
  () => {
    const codigo = extrairFuncao(
      controle,
      "inserirImagem"
    );

    const encaminhamento = codigo.indexOf(
      "encaminhadaAoEditor = true"
    );

    const insercao = codigo.indexOf(
      "editor.commands.insertContent"
    );

    assert.ok(encaminhamento >= 0);
    assert.ok(insercao > encaminhamento);

    assert.match(
      codigo,
      /idRegistrado !== null\s*&&\s*!encaminhadaAoEditor/
    );
  }
);

teste(
  "29 - estrutura de integracao entre componentes",
  () => {
    assert.match(
      form,
      /iniciarInsercaoImagem=\{iniciarInsercaoImagem\}/
    );

    assert.match(
      editor,
      /iniciarInsercaoImagem=\{iniciarInsercaoImagem\}/
    );
  }
);

teste(
  "30 - atualizacao visual nao bloqueia insercao propria",
  () => {
    const codigo = extrairFuncao(
      form,
      "atualizarDocumentoVisual"
    );

    assert.doesNotMatch(
      codigo,
      /inserindoImagemRef\.current/
    );

    assert.match(
      codigo,
      /setConteudo\(resultado\.conteudo\)/
    );
  }
);

assert.equal(total, 30);

console.log("INTERLOCK_FUNCTION_TESTS=20/20");
console.log("INTEGRATION_STRUCTURE_TESTS=10/10");
console.log("IMAGE_INTERLOCK_TESTS=30/30");