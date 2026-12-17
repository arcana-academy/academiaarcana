"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup" | "recover" | "update-password";

type AuthFormProps = {
  mode: AuthMode;
};

const COPY: Record<AuthMode, { title: string; submit: string }> = {
  login: { title: "Entrar", submit: "Entrar" },
  signup: { title: "Criar conta", submit: "Criar conta" },
  recover: {
    title: "Recuperar acesso",
    submit: "Enviar instruções",
  },
  "update-password": {
    title: "Definir nova senha",
    submit: "Atualizar senha",
  },
};

const GENERIC_AUTH_ERROR =
  "Não foi possível concluir a operação. Tente novamente.";

// Supabase Auth refuses a password change for a few known reasons, each with
// its own error code (AA-ENG-001 D-09). Only the password-change form explains
// them: the person is already signed in, so naming the reason reveals nothing
// about other accounts. Every other failure keeps the generic message.
const RECENT_SESSION_ERROR =
  "Por segurança, a troca de senha exige um acesso recente. Saia e entre de novo na sua conta, ou use “Esqueci minha senha” na tela de entrada para receber um link por e-mail, e tente outra vez.";

const SAME_PASSWORD_ERROR = "A nova senha precisa ser diferente da senha atual.";

const WEAK_PASSWORD_ERROR =
  "Essa senha não atende às regras de segurança. Use uma senha mais longa, misturando letras, números e símbolos.";

// Supabase Auth error code → message shown on the password-change form.
const UPDATE_PASSWORD_ERRORS: ReadonlyMap<string, string> = new Map([
  ["reauthentication_needed", RECENT_SESSION_ERROR],
  ["reauthentication_not_valid", RECENT_SESSION_ERROR],
  ["current_password_required", RECENT_SESSION_ERROR],
  ["current_password_mismatch", RECENT_SESSION_ERROR],
  ["same_password", SAME_PASSWORD_ERROR],
  ["weak_password", WEAK_PASSWORD_ERROR],
]);

/**
 * Picks the message for a refused password change from the Supabase error
 * `code`. Unknown codes, a missing code or a non-object error fall back to the
 * generic message, so no raw server text ever reaches the screen.
 */
function updatePasswordErrorMessage(error: unknown): string {
  const code = (error as { code?: unknown } | null | undefined)?.code;
  return UPDATE_PASSWORD_ERRORS.get(String(code)) ?? GENERIC_AUTH_ERROR;
}

const MIN_PASSWORD_LENGTH = 8;

const PASSWORD_TOO_SHORT_ERROR =
  "A senha precisa ter pelo menos 8 caracteres.";

const PASSWORD_MISMATCH_ERROR = "As senhas precisam ser iguais.";

const EMAIL_REQUIRED_ERROR = "Informe seu e-mail.";

const EMAIL_INVALID_ERROR =
  "Informe um e-mail válido, por exemplo: nome@exemplo.com.";

const PASSWORD_REQUIRED_ERROR = "Informe sua senha.";

const MIN_LENGTH_HINT = "Use pelo menos 8 caracteres.";

/**
 * Idade mínima provisória do cadastro (AA-011, controle 4.9; decisão da
 * Fundadora em 06/12/2026). Vale até existir o vínculo com pais ou
 * responsáveis exigido pelo ECA Digital (Lei 15.211/2025) para contas de
 * menores de 16 anos. Não pedimos data de nascimento: só a confirmação.
 */
export const MIN_SIGNUP_AGE = 16;

const AGE_CONFIRMATION_LABEL = `Tenho ${MIN_SIGNUP_AGE} anos ou mais`;

const AGE_CONFIRMATION_HINT =
  `Por enquanto, a Academia Arcana aceita cadastro a partir de ${MIN_SIGNUP_AGE} anos. ` +
  "O acesso para idades menores, com acompanhamento dos pais ou responsáveis, virá depois.";

const AGE_CONFIRMATION_REQUIRED_ERROR =
  `Para criar a conta, confirme que você tem ${MIN_SIGNUP_AGE} anos ou mais.`;

/** Versão da regra de idade gravada com a conta, para saber qual aviso a pessoa viu. */
export const AGE_CONFIRMATION_POLICY = "AA-011-16PLUS-V01";

// Formato mínimo (algo@algo.algo, sem espaços e sem partes vazias no domínio,
// como "exemplo..com"). A validação definitiva
// continua sendo do Supabase Auth; aqui só evitamos envios obviamente vazios
// ou malformados e explicamos o problema no próprio campo.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

type FieldName = "email" | "password" | "confirmPassword" | "ageConfirmed";

type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = ["email", "password", "confirmPassword", "ageConfirmed"];

type AuthFieldValues = {
  email: string;
  password: string;
  confirmPassword: string;
  ageConfirmed?: boolean;
};

/** Erro do e-mail, ou undefined quando ele está preenchido e bem formado. */
function emailError(email: string): string | undefined {
  if (!email) {
    return EMAIL_REQUIRED_ERROR;
  }
  return EMAIL_PATTERN.test(email) ? undefined : EMAIL_INVALID_ERROR;
}

/** Regras de senha nova (cadastro e redefinição): tamanho mínimo e confirmação igual. */
function newPasswordErrors(values: AuthFieldValues): FieldErrors {
  const errors: FieldErrors = {};
  if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = PASSWORD_TOO_SHORT_ERROR;
  }
  if (values.password !== values.confirmPassword) {
    errors.confirmPassword = PASSWORD_MISMATCH_ERROR;
  }
  return errors;
}

/** Só o e-mail, como objeto de erros (vazio quando está certo). */
function emailErrors(values: AuthFieldValues): FieldErrors {
  const email = emailError(values.email.trim());
  return email ? { email } : {};
}

/** Confirmação de 16 anos ou mais, exigida apenas no cadastro. */
function ageErrors(values: AuthFieldValues): FieldErrors {
  return values.ageConfirmed === true
    ? {}
    : { ageConfirmed: AGE_CONFIRMATION_REQUIRED_ERROR };
}

/** Regras de cada tela: quais validações se somam em cada modo. */
const VALIDATORS: Record<AuthMode, Array<(values: AuthFieldValues) => FieldErrors>> = {
  login: [
    emailErrors,
    (values) => (values.password ? {} : { password: PASSWORD_REQUIRED_ERROR }),
  ],
  signup: [emailErrors, newPasswordErrors, ageErrors],
  recover: [emailErrors],
  "update-password": [newPasswordErrors],
};

/**
 * Valida os campos do formulário de acesso no navegador, antes de chamar o Supabase.
 * Retorna uma mensagem por campo com problema; objeto vazio quando tudo está certo.
 */
export function validateAuthFields(
  mode: AuthMode,
  values: AuthFieldValues,
): FieldErrors {
  return Object.assign({}, ...VALIDATORS[mode].map((validate) => validate(values)));
}

/** Resume quantos campos precisam de revisão, para o aviso geral do formulário. */
function summarizeFieldErrors(count: number) {
  return count === 1
    ? "Revise o campo destacado abaixo."
    : `Revise os ${count} campos destacados abaixo.`;
}

/**
 * Formulário de acesso (entrar, cadastrar, recuperar e redefinir senha) com erros
 * acessíveis por campo (AA-010): mensagem ligada ao campo e foco no primeiro inválido.
 */
export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const emailId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const passwordHintId = useId();
  const ageConfirmedId = useId();
  const ageHintId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);
  const ageConfirmedRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [focusRequest, setFocusRequest] = useState<{ field: FieldName } | null>(null);

  // O foco vai para o primeiro campo inválido só depois que o React aplicou
  // aria-invalid e aria-describedby, para o leitor de tela anunciar o erro.
  useEffect(() => {
    if (!focusRequest) {
      return;
    }
    const refs = {
      email: emailRef,
      password: passwordRef,
      confirmPassword: confirmPasswordRef,
      ageConfirmed: ageConfirmedRef,
    };
    refs[focusRequest.field].current?.focus();
  }, [focusRequest]);

  const fieldErrorCount = Object.keys(fieldErrors).length;
  const alertText =
    fieldErrorCount > 0
      ? summarizeFieldErrors(fieldErrorCount)
      : status === "error"
        ? message
        : "";
  const statusText = status !== "error" ? message : "";

  /** Remove o erro de um campo quando a pessoa volta a editá-lo. */
  function clearFieldError(field: FieldName) {
    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }
      return Object.fromEntries(
        Object.entries(current).filter(([name]) => name !== field),
      ) as FieldErrors;
    });
  }

  /** Identificador do elemento que mostra o erro do campo. */
  function errorIdFor(field: FieldName) {
    const ids = {
      email: emailId,
      password: passwordId,
      confirmPassword: confirmPasswordId,
      ageConfirmed: ageConfirmedId,
    };
    return `${ids[field]}-error`;
  }

  /** Monta o aria-describedby do campo com a dica e, se houver, o erro. */
  function describedBy(field: FieldName, hint?: string) {
    const ids = [hint, fieldErrors[field] ? errorIdFor(field) : undefined].filter(Boolean);
    return ids.length > 0 ? ids.join(" ") : undefined;
  }

  /** Valida, foca o primeiro campo inválido ou envia os dados ao Supabase. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const errors = validateAuthFields(mode, {
      email,
      password,
      confirmPassword,
      ageConfirmed,
    });
    const invalidFields = FIELD_ORDER.filter((field) => errors[field]);

    if (invalidFields.length > 0) {
      setFieldErrors(errors);
      setStatus("idle");
      setMessage("");
      setFocusRequest({ field: invalidFields[0] });
      return;
    }

    setFieldErrors({});
    setStatus("loading");
    setMessage("");

    const supabase = createClient();
    const trimmedEmail = email.trim();

    try {
      if (mode === "recover") {
        const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
          redirectTo: `${window.location.origin}/auth/callback?next=/redefinir-senha`,
        });

        if (error) {
          throw error;
        }

        setStatus("success");
        setMessage(
          "Se o endereço estiver cadastrado, você receberá as instruções para recuperar o acesso.",
        );
        return;
      }

      if (mode === "update-password") {
        const { error } = await supabase.auth.updateUser({ password });

        if (error) {
          setStatus("error");
          setMessage(updatePasswordErrorMessage(error));
          return;
        }

        setStatus("success");
        setMessage("Senha atualizada com sucesso.");
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
            // Só a confirmação e a versão do aviso; nenhuma data de nascimento.
            data: { age_confirmation: AGE_CONFIRMATION_POLICY },
          },
        });

        if (error) {
          throw error;
        }

        setStatus("success");
        if (data.session) {
          setMessage("Conta criada com sucesso.");
          router.push("/santuario");
          router.refresh();
        } else {
          setMessage(
            "Conta criada. Verifique seu email para confirmar o acesso, se a confirmação estiver habilitada.",
          );
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        throw error;
      }

      setStatus("success");
      router.push("/santuario");
      router.refresh();
    } catch {
      setStatus("error");
      setMessage(GENERIC_AUTH_ERROR);
    }
  }

  const copy = COPY[mode];
  const passwordInputType = showPassword ? "text" : "password";
  const asksNewPassword = mode === "signup" || mode === "update-password";
  const passwordControls = asksNewPassword
    ? `${passwordId} ${confirmPasswordId}`
    : passwordId;

  return (
    <main className={mode === "update-password" ? "aa-auth-screen" : `aa-auth-screen aa-auth-login aa-auth-${mode}`} aria-labelledby="auth-title">
      {mode !== "update-password" ? (
        <aside className="aa-auth-story" aria-hidden="true">
          <div className="aa-auth-story-copy">
            <span className="aa-auth-story-sigil">✧</span>
            <p>Academia Arcana</p>
            <strong>{mode === "login" ? "Um universo de estudos para descobrir." : "Conhecimento também é uma forma de magia."}</strong>
          </div>
        </aside>
      ) : null}
      <div className="aa-auth-card">
        <div className="aa-auth-card-brand">
          <Image src="/assets/brand/aa-institutional-seal.svg" alt="" width={64} height={64} priority />
          <span>Academia Arcana</span>
        </div>
        <h1 id="auth-title">{mode === "login" ? "Entre no seu santuário de estudos" : mode === "signup" ? "Comece sua jornada" : copy.title}</h1>
        {mode === "login" ? (
          <p className="aa-auth-welcome">Continue sua jornada e organize seus conhecimentos em um só lugar.</p>
        ) : mode === "signup" ? (
          <p className="aa-auth-welcome">Crie seu espaço para aprender e registrar seus conhecimentos.</p>
        ) : mode === "recover" ? (
          <p className="aa-auth-welcome">Informe seu e-mail para receber instruções, se houver uma conta associada.</p>
        ) : null}

      <form
        className="aa-auth-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={status === "loading" || undefined}
      >
        {mode !== "update-password" && (
          <div>
            <label htmlFor={emailId}>Email</label>
            <input
              className="aa-auth-input"
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              ref={emailRef}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={describedBy("email")}
            />
            {fieldErrors.email ? (
              <p className="aa-auth-field-error" id={errorIdFor("email")}>
                {fieldErrors.email}
              </p>
            ) : null}
          </div>
        )}

        {mode !== "recover" && (
          <div>
            <label htmlFor={passwordId}>Senha</label>
            <input
              className="aa-auth-input"
              id={passwordId}
              name="password"
              type={passwordInputType}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              required
              minLength={asksNewPassword ? MIN_PASSWORD_LENGTH : undefined}
              ref={passwordRef}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
                if (
                  fieldErrors.confirmPassword === PASSWORD_MISMATCH_ERROR &&
                  event.target.value === confirmPassword
                ) {
                  clearFieldError("confirmPassword");
                }
              }}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={describedBy(
                "password",
                asksNewPassword ? passwordHintId : undefined,
              )}
            />
            {asksNewPassword ? (
              <p className="aa-auth-field-hint" id={passwordHintId}>
                {MIN_LENGTH_HINT}
              </p>
            ) : null}
            {fieldErrors.password ? (
              <p className="aa-auth-field-error" id={errorIdFor("password")}>
                {fieldErrors.password}
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-pressed={showPassword}
              aria-controls={passwordControls}
            >
              {showPassword ? "Ocultar senha" : "Mostrar senha"}
            </button>
          </div>
        )}

        {(mode === "update-password" || mode === "signup") && (
          <div>
            <label htmlFor={confirmPasswordId}>Confirmar senha</label>
            <input
              className="aa-auth-input"
              id={confirmPasswordId}
              name="confirm-password"
              type={passwordInputType}
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              ref={confirmPasswordRef}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                clearFieldError("confirmPassword");
              }}
              aria-invalid={fieldErrors.confirmPassword ? true : undefined}
              aria-describedby={describedBy("confirmPassword")}
            />
            {fieldErrors.confirmPassword ? (
              <p
                className="aa-auth-field-error"
                id={errorIdFor("confirmPassword")}
              >
                {fieldErrors.confirmPassword}
              </p>
            ) : null}
          </div>
        )}

        {mode === "signup" && (
          <div className="aa-auth-age">
            <div className="aa-auth-checkbox">
              <input
                id={ageConfirmedId}
                name="age-confirmed"
                type="checkbox"
                required
                ref={ageConfirmedRef}
                checked={ageConfirmed}
                onChange={(event) => {
                  setAgeConfirmed(event.target.checked);
                  clearFieldError("ageConfirmed");
                }}
                aria-invalid={fieldErrors.ageConfirmed ? true : undefined}
                aria-describedby={describedBy("ageConfirmed", ageHintId)}
              />
              <label htmlFor={ageConfirmedId}>{AGE_CONFIRMATION_LABEL}</label>
            </div>
            <p className="aa-auth-field-hint" id={ageHintId}>
              {AGE_CONFIRMATION_HINT}
            </p>
            {fieldErrors.ageConfirmed ? (
              <p className="aa-auth-field-error" id={errorIdFor("ageConfirmed")}>
                {fieldErrors.ageConfirmed}
              </p>
            ) : null}
          </div>
        )}

        {alertText ? (
          <p className="aa-auth-message aa-auth-message-error" role="alert">
            {alertText}
          </p>
        ) : null}
        {/* Região sempre montada: leitores de tela só anunciam mudanças em
            regiões que já existiam antes do texto aparecer. */}
        <p className={statusText ? "aa-auth-message" : undefined} role="status">
          {statusText}
        </p>

        <button className="aa-auth-submit" type="submit" disabled={status === "loading"}>
          {status === "loading" ? "Processando…" : copy.submit}
        </button>
      </form>
      {mode === "login" ? (
        <nav className="aa-auth-secondary-links" aria-label="Opções de acesso">
          <Link href="/recuperar-senha">Esqueci minha senha</Link>
          <span aria-hidden="true">·</span>
          <Link href="/cadastro">Criar conta</Link>
        </nav>
      ) : null}
      {mode === "signup" ? (
        <p className="aa-auth-authlink">Já tem conta? <Link href="/login">Entrar</Link></p>
      ) : null}
      {mode === "recover" ? (
        <p className="aa-auth-authlink"><Link href="/login">Voltar ao Login</Link></p>
      ) : null}
      {mode === "login" ? (
        <p className="aa-auth-privacy-note">Seu acesso utiliza a autenticação segura existente da Academia Arcana.</p>
      ) : mode === "signup" ? (
        <p className="aa-auth-privacy-note">A confirmação de e-mail protege seu acesso quando estiver habilitada.</p>
      ) : mode === "recover" ? (
        <p className="aa-auth-privacy-note">Por privacidade, não confirmamos se um endereço está cadastrado.</p>
      ) : null}
      </div>
    </main>
  );
}
