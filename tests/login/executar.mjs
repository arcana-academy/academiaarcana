// Testes das telas com login, em um Supabase local e descartável (Docker).
// Nunca fala com o banco real: cria tudo do zero, testa e apaga ao final.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { connect } from "node:tls";
import { fileURLToPath } from "node:url";

const PROJETO = "academia-arcana-e2e";
// Abaixo das portas que o sistema empresta a outros programas (32768 em diante).
const PORTA_API = 25321;
const PORTA_EMAIL = 25324;
const CLI = "supabase@3.8.0";
const raiz = fileURLToPath(new URL("../../", import.meta.url));
const pasta = mkdtempSync(join(tmpdir(), `${PROJETO}-`));

// Com Ctrl+C, o processo filho para e a limpeza abaixo ainda acontece.
process.on("SIGINT", () => {});

function supabase(argumentos, stdio = "inherit") {
  // Só textos fixos chegam aqui; o shell é exigido pelo npx no Windows.
  return spawnSync(`npx --yes ${CLI} ${argumentos}`, {
    cwd: pasta,
    shell: true,
    encoding: "utf8",
    stdio,
    env: {
      ...process.env,
      SUPABASE_TELEMETRY_DISABLED: "1",
      DO_NOT_TRACK: "1",
    },
  });
}

function removerBanco() {
  return supabase(`stop --project-id ${PROJETO} --no-backup`, "pipe");
}

function prepararPasta() {
  mkdirSync(join(pasta, "supabase"));
  cpSync(join(raiz, "database/sql"), join(pasta, "supabase/migrations"), {
    recursive: true,
  });

  // Os mesmos modelos que a Fundadora cola no painel do Supabase.
  cpSync(join(raiz, "database/emails"), join(pasta, "supabase/emails"), {
    recursive: true,
  });

  const desligado = { enabled: false };
  writeFileSync(
    join(pasta, "supabase/config.jsonc"),
    JSON.stringify({
      project_id: PROJETO,
      api: {
        enabled: true,
        port: PORTA_API,
        schemas: ["public"],
        // O aplicativo recusa Supabase sem HTTPS.
        tls: { enabled: true },
      },
      db: {
        port: 25322,
        shadow_port: 25320,
        major_version: 17,
        seed: desligado,
      },
      storage: { enabled: true },
      auth: {
        enabled: true,
        site_url: "http://localhost:3101",
        minimum_password_length: 12,
        // Como no banco real: sem isto, o cadastro repetido revela a conta.
        sms: { enable_confirmations: true },
        email: {
          enable_confirmations: true,
          // Como no banco real: um e-mail por minuto para cada conta.
          max_frequency: "60s",
          template: {
            confirmation: {
              subject: "Confirme sua conta",
              content_path: "./supabase/emails/confirmacao.html",
            },
            recovery: {
              subject: "Recuperação de senha",
              content_path: "./supabase/emails/recuperacao.html",
            },
          },
        },
      },
      realtime: desligado,
      studio: desligado,
      // Guarda os e-mails neste computador; nada é enviado.
      local_smtp: { enabled: true, port: PORTA_EMAIL },
      edge_runtime: desligado,
      analytics: desligado,
    })
  );
}

function lerChaves() {
  const { status, stdout } = supabase("status -o json", [
    "ignore",
    "pipe",
    "inherit",
  ]);
  if (status !== 0) throw new Error("O banco isolado não respondeu.");

  const dados = JSON.parse(stdout.slice(stdout.indexOf("{")));
  if (dados.API_URL !== `https://127.0.0.1:${PORTA_API}`) {
    throw new Error("Endereço inesperado para o banco isolado.");
  }
  return dados;
}

/** Certificado que o Supabase local gerou para si mesmo, só neste computador. */
function lerCertificado() {
  return new Promise((resolver, rejeitar) => {
    const conexao = connect(
      { host: "127.0.0.1", port: PORTA_API, rejectUnauthorized: false },
      () => {
        resolver(conexao.getPeerX509Certificate().toString());
        conexao.end();
      }
    );
    conexao.once("error", rejeitar);
  });
}

function criarConta(url, chave, ca, conta) {
  return new Promise((resolver, rejeitar) => {
    const pedido = request(
      `${url}/auth/v1/admin/users`,
      {
        method: "POST",
        ca,
        headers: { apikey: chave, "content-type": "application/json" },
      },
      (resposta) => {
        resposta.resume();
        resposta.once("end", () =>
          resposta.statusCode === 200
            ? resolver()
            : rejeitar(
                new Error(`Conta fictícia recusada: ${resposta.statusCode}`)
              )
        );
      }
    );
    pedido.once("error", rejeitar);
    pedido.end(JSON.stringify({ ...conta, email_confirm: true }));
  });
}

let codigo = 1;

try {
  prepararPasta();

  // Sobra de uma execução interrompida, se houver.
  removerBanco();

  const inicio = supabase("start", ["ignore", "pipe", "inherit"]);
  if (inicio.status !== 0) {
    console.error(inicio.stdout);
    throw new Error("O banco isolado não subiu. O Docker está aberto?");
  }

  const { API_URL, PUBLISHABLE_KEY, SECRET_KEY } = lerChaves();
  const certificado = await lerCertificado();
  const arquivoCertificado = join(pasta, "certificado.pem");
  writeFileSync(arquivoCertificado, certificado);

  // Vale só para esta execução e não é gravada em arquivo.
  const senha = randomBytes(18).toString("base64url");
  for (const email of ["ana@exemplo.invalid", "bia@exemplo.invalid"]) {
    await criarConta(API_URL, SECRET_KEY, certificado, {
      email,
      password: senha,
    });
  }

  const resultado = spawnSync(
    process.execPath,
    [
      join(raiz, "node_modules/@playwright/test/cli.js"),
      "test",
      "--config=playwright.login.config.ts",
      ...process.argv.slice(2),
    ],
    {
      cwd: raiz,
      stdio: "inherit",
      env: {
        ...process.env,
        NODE_EXTRA_CA_CERTS: arquivoCertificado,
        E2E_SUPABASE_URL: API_URL,
        E2E_SUPABASE_CHAVE: PUBLISHABLE_KEY,
        E2E_SENHA: senha,
        E2E_CAIXA_EMAIL: `http://127.0.0.1:${PORTA_EMAIL}`,
      },
    }
  );
  codigo = resultado.status ?? 1;
} catch (erro) {
  console.error(erro instanceof Error ? erro.message : erro);
} finally {
  if (removerBanco().status !== 0) {
    console.error(
      `Não foi possível remover o banco isolado. Execute: npx ${CLI} stop --project-id ${PROJETO} --no-backup`
    );
    codigo ||= 1;
  }
  rmSync(pasta, { recursive: true, force: true });
}

process.exitCode = codigo;
