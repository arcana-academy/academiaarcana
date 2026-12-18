import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthForm, validateAuthFields } from "./AuthForm";

const signInWithPassword = vi.fn();
const signUp = vi.fn();
const resetPasswordForEmail = vi.fn();
const updateUser = vi.fn();
const push = vi.fn();
const refresh = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithPassword,
      signUp,
      resetPasswordForEmail,
      updateUser,
    },
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

describe("AuthForm", () => {
  it("shows approved visual login layout without replacing authentication actions", () => {
    render(<AuthForm mode="login" />);
    expect(screen.getByRole("heading", { name: "Entre no seu santuário de estudos" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Esqueci minha senha" }).getAttribute("href")).toBe("/recuperar-senha");
    expect(screen.getByRole("link", { name: "Criar conta" }).getAttribute("href")).toBe("/cadastro");
    expect(screen.getByRole("button", { name: "Entrar" })).toBeTruthy();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  beforeEach(() => {
    vi.clearAllMocks();

    signInWithPassword.mockResolvedValue({ error: null });
    signUp.mockResolvedValue({ data: { session: null }, error: null });
    resetPasswordForEmail.mockResolvedValue({ error: null });
    updateUser.mockResolvedValue({ error: null });
  });

  it("links from login to the existing password recovery flow only in login mode", () => {
    const { rerender } = render(<AuthForm mode="login" />);
    expect(screen.getByRole("link", { name: "Esqueci minha senha" })).toHaveAttribute(
      "href",
      "/recuperar-senha",
    );

    rerender(<AuthForm mode="signup" />);
    expect(screen.queryByRole("link", { name: "Esqueci minha senha" })).not.toBeInTheDocument();
  });

  it("submits login credentials and redirects to the sanctuary after success", async () => {
    render(<AuthForm mode="login" />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.com" },
    });

    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "correct-password" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => {
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: "student@example.com",
        password: "correct-password",
      });
      expect(push).toHaveBeenCalledWith("/santuario");
      expect(refresh).toHaveBeenCalled();
    });
  });

  it("shows a non-sensitive error when login fails", async () => {
    signInWithPassword.mockResolvedValueOnce({
      error: new Error("Invalid login credentials"),
    });

    render(<AuthForm mode="login" />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.com" },
    });

    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "wrong-password" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Não foi possível concluir a operação. Tente novamente.",
      );
    });
  });

  it("does not enumerate accounts during password recovery", async () => {
    render(<AuthForm mode="recover" />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.com" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Enviar instruções" }),
    );

    await waitFor(() => {
      expect(resetPasswordForEmail).toHaveBeenCalledWith(
        "student@example.com",
        expect.objectContaining({
          redirectTo: expect.stringContaining(
            "/auth/callback?next=/redefinir-senha",
          ),
        }),
      );

      expect(screen.getByRole("status").textContent).toContain(
        "Se o endereço estiver cadastrado, você receberá as instruções para recuperar o acesso.",
      );
    });
  });

  it("requires matching passwords before updating them", async () => {
    render(<AuthForm mode="update-password" />);

    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "new-password" },
    });

    fireEvent.change(screen.getByLabelText("Confirmar senha"), {
      target: { value: "different-password" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Atualizar senha" }),
    );

    expect(updateUser).not.toHaveBeenCalled();

    expect(screen.getByLabelText("Confirmar senha")).toHaveAccessibleDescription(
      "As senhas precisam ser iguais.",
    );
  });

  it("rejects a password shorter than eight characters when updating", async () => {
    render(<AuthForm mode="update-password" />);

    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "1234567" },
    });

    fireEvent.change(screen.getByLabelText("Confirmar senha"), {
      target: { value: "1234567" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Atualizar senha" }),
    );

    expect(updateUser).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription(
      /A senha precisa ter pelo menos 8 caracteres\./,
    );
  });

  it("shows approved signup and recovery designs with real navigation", () => {
    const { unmount } = render(<AuthForm mode="signup" />);
    expect(screen.getByRole("heading", { name: "Comece sua jornada" })).toBeInTheDocument();
    expect(screen.getByLabelText("Confirmar senha")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/login");
    unmount();
    render(<AuthForm mode="recover" />);
    expect(screen.getByRole("heading", { name: "Recuperar acesso" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao Login" })).toHaveAttribute("href", "/login");
    expect(screen.getByText(/não confirmamos se um endereço está cadastrado/i)).toBeInTheDocument();
  });

  it("blocks signup when password confirmation differs without calling Supabase", async () => {
    render(<AuthForm mode="signup" />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "correct-password" } });
    fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "other-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(signUp).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Confirmar senha")).toHaveAccessibleDescription("As senhas precisam ser iguais.");
  });

  it("uses the existing Supabase signup when passwords match", async () => {
    render(<AuthForm mode="signup" />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
    fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "correct-password" } });
    fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "correct-password" } });
    fireEvent.click(screen.getByLabelText("Tenho 16 anos ou mais"));
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() => {
      expect(signUp).toHaveBeenCalledWith(expect.objectContaining({
        email: "student@example.com", password: "correct-password",
        options: expect.objectContaining({
          emailRedirectTo: expect.stringContaining("/auth/callback?next=/"),
          data: { age_confirmation: "AA-011-16PLUS-V01" },
        }),
      }));
    });
  });

  it("rejects a password shorter than eight characters during signup", async () => {
    render(<AuthForm mode="signup" />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.com" },
    });

    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "1234567" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Criar conta" }),
    );

    expect(signUp).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription(
      /A senha precisa ter pelo menos 8 caracteres\./,
    );
  });

  it("redirects an immediately authenticated signup to the Santuário", async () => {
    signUp.mockResolvedValueOnce({
      data: { session: { access_token: "test-session" } },
      error: null,
    });

    render(<AuthForm mode="signup" />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "secure-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar senha"), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByLabelText("Tenho 16 anos ou mais"));
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    await waitFor(() => {
      expect(signUp).toHaveBeenCalledTimes(1);
      expect(push).toHaveBeenCalledWith("/santuario");
      expect(refresh).toHaveBeenCalledTimes(1);
    });
  });

  it("does not redirect signup when email confirmation is pending", async () => {
    render(<AuthForm mode="signup" />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "student@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "secure-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar senha"), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByLabelText("Tenho 16 anos ou mais"));
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    await waitFor(() => {
      expect(signUp).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("status")).toHaveTextContent(
        "Verifique seu email para confirmar o acesso",
      );
    });

    expect(push).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  describe("AA-011 — cadastro a partir de 16 anos (aviso provisório)", () => {
    function fillValidSignup() {
      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "secure-password" } });
      fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "secure-password" } });
    }

    it("shows the 16+ confirmation unchecked with the explanation linked to it", () => {
      render(<AuthForm mode="signup" />);
      const checkbox = screen.getByRole("checkbox", { name: "Tenho 16 anos ou mais" });
      expect(checkbox).not.toBeChecked();
      expect(checkbox).toHaveAccessibleDescription(/a partir de 16 anos/);
    });

    it("blocks signup without the confirmation, explains why and focuses the box", () => {
      render(<AuthForm mode="signup" />);
      fillValidSignup();
      fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

      const checkbox = screen.getByRole("checkbox", { name: "Tenho 16 anos ou mais" });
      expect(signUp).not.toHaveBeenCalled();
      expect(checkbox).toHaveAttribute("aria-invalid", "true");
      expect(checkbox).toHaveAccessibleDescription(
        /confirme que você tem 16 anos ou mais/,
      );
      expect(checkbox).toHaveFocus();
      expect(screen.getByRole("alert")).toHaveTextContent("Revise o campo destacado abaixo.");
    });

    it("clears the error when the box is checked and then lets the signup go through", async () => {
      render(<AuthForm mode="signup" />);
      fillValidSignup();
      fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
      const checkbox = screen.getByRole("checkbox", { name: "Tenho 16 anos ou mais" });

      fireEvent.click(checkbox);
      expect(checkbox).not.toHaveAttribute("aria-invalid");
      fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

      await waitFor(() => expect(signUp).toHaveBeenCalledTimes(1));
    });

    it("does not ask for the confirmation outside signup", () => {
      const { rerender } = render(<AuthForm mode="login" />);
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
      rerender(<AuthForm mode="recover" />);
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
      rerender(<AuthForm mode="update-password" />);
      expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
      expect(
        validateAuthFields("login", { email: "a@b.co", password: "x", confirmPassword: "" }).ageConfirmed,
      ).toBeUndefined();
    });

    it("requires the confirmation in the validation used before calling Supabase", () => {
      const values = { email: "a@b.co", password: "secure-password", confirmPassword: "secure-password" };
      expect(validateAuthFields("signup", values).ageConfirmed).toBeDefined();
      expect(validateAuthFields("signup", { ...values, ageConfirmed: true })).toEqual({});
    });
  });

  it("updates the password when confirmation matches", async () => {
    render(<AuthForm mode="update-password" />);

    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "new-password" },
    });

    fireEvent.change(screen.getByLabelText("Confirmar senha"), {
      target: { value: "new-password" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Atualizar senha" }),
    );

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledTimes(1);
      expect(updateUser).toHaveBeenCalledWith({ password: "new-password" });
      expect(screen.getByRole("status").textContent).toContain(
        "Senha atualizada com sucesso.",
      );
    });

    expect(signInWithPassword).not.toHaveBeenCalled();
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
  });

  describe("AA-ENG-001 D-09 — motivos conhecidos de recusa da troca de senha", () => {
    async function submitNewPassword() {
      render(<AuthForm mode="update-password" />);
      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "new-password" } });
      fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "new-password" } });
      fireEvent.click(screen.getByRole("button", { name: "Atualizar senha" }));
      await waitFor(() => expect(updateUser).toHaveBeenCalledTimes(1));
    }

    it.each([
      "reauthentication_needed",
      "reauthentication_not_valid",
      "current_password_required",
      "current_password_mismatch",
    ])("explains how to get a recent session when Supabase answers %s", async (code) => {
      updateUser.mockResolvedValue({ error: { code, message: "server text" } });
      await submitNewPassword();
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("Por segurança, a troca de senha exige um acesso recente.");
      expect(alert).toHaveTextContent("Esqueci minha senha");
      expect(alert).not.toHaveTextContent("server text");
    });

    it("asks for a different password when Supabase answers same_password", async () => {
      updateUser.mockResolvedValue({ error: { code: "same_password", message: "server text" } });
      await submitNewPassword();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "A nova senha precisa ser diferente da senha atual.",
      );
    });

    it("asks for a stronger password when Supabase answers weak_password", async () => {
      updateUser.mockResolvedValue({ error: { code: "weak_password", message: "server text" } });
      await submitNewPassword();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Essa senha não atende às regras de segurança.",
      );
    });

    it("keeps the generic message for any other failure", async () => {
      updateUser.mockResolvedValue({ error: { code: "unexpected_failure", message: "server text" } });
      await submitNewPassword();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível concluir a operação. Tente novamente.",
      );
    });

    it("does not reveal the reason of a login failure", async () => {
      signInWithPassword.mockResolvedValue({ error: { code: "same_password", message: "server text" } });
      render(<AuthForm mode="login" />);
      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "any-password" } });
      fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Não foi possível concluir a operação. Tente novamente.",
      );
    });
  });

  describe("AA-010 — erros acessíveis por campo", () => {
    it("rejects an email with an empty domain part such as consecutive dots", () => {
      expect(
        validateAuthFields("recover", { email: "student@example..com", password: "", confirmPassword: "" }).email,
      ).toBe("Informe um e-mail válido, por exemplo: nome@exemplo.com.");
      expect(
        validateAuthFields("recover", { email: "student@example.com.br", password: "", confirmPassword: "" }).email,
      ).toBeUndefined();
    });

    it("keeps the status region mounted before any message appears", () => {
      render(<AuthForm mode="recover" />);
      expect(screen.getByRole("status")).toBeEmptyDOMElement();
    });

    it("updates the alert summary as fields are corrected", () => {
      render(<AuthForm mode="login" />);
      fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
      expect(screen.getByRole("alert")).toHaveTextContent("Revise os 2 campos destacados abaixo.");

      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
      expect(screen.getByRole("alert")).toHaveTextContent("Revise o campo destacado abaixo.");

      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "any-password" } });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("clears the mismatch on the confirmation when only the password is fixed", () => {
      render(<AuthForm mode="signup" />);
      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "wrong-password" } });
      fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "correct-password" } });
      fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
      const confirm = screen.getByLabelText("Confirmar senha");
      expect(confirm).toHaveAttribute("aria-invalid", "true");

      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "correct-password" } });

      expect(confirm).not.toHaveAttribute("aria-invalid", "true");
      expect(screen.queryByText("As senhas precisam ser iguais.")).not.toBeInTheDocument();
    });

    it("blocks an empty login, explains each field and focuses the first invalid one", () => {
      render(<AuthForm mode="login" />);

      fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

      expect(signInWithPassword).not.toHaveBeenCalled();
      const email = screen.getByLabelText("Email");
      const password = screen.getByLabelText("Senha");
      expect(email).toHaveAttribute("aria-invalid", "true");
      expect(email).toHaveAccessibleDescription("Informe seu e-mail.");
      expect(password).toHaveAttribute("aria-invalid", "true");
      expect(password).toHaveAccessibleDescription("Informe sua senha.");
      expect(email).toHaveFocus();
      expect(screen.getByRole("alert")).toHaveTextContent("Revise os 2 campos destacados abaixo.");
    });

    it("rejects a malformed email before calling Supabase and marks only that field", () => {
      render(<AuthForm mode="recover" />);

      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "estudante.exemplo.com" } });
      fireEvent.click(screen.getByRole("button", { name: "Enviar instruções" }));

      expect(resetPasswordForEmail).not.toHaveBeenCalled();
      const email = screen.getByLabelText("Email");
      expect(email).toHaveAttribute("aria-invalid", "true");
      expect(email).toHaveAccessibleDescription(/Informe um e-mail válido/);
      expect(email).toHaveFocus();
      expect(screen.getByRole("alert")).toHaveTextContent("Revise o campo destacado abaixo.");
    });

    it("marks only the confirmation field when passwords differ and focuses it", () => {
      render(<AuthForm mode="signup" />);

      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "correct-password" } });
      fireEvent.change(screen.getByLabelText("Confirmar senha"), { target: { value: "other-password" } });
      fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

      expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid");
      expect(screen.getByLabelText("Senha")).not.toHaveAttribute("aria-invalid");
      expect(screen.getByLabelText("Confirmar senha")).toHaveAttribute("aria-invalid", "true");
      expect(screen.getByLabelText("Confirmar senha")).toHaveFocus();
    });

    it("clears a field error as soon as the student edits that field", () => {
      render(<AuthForm mode="login" />);

      fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "s" } });

      expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid");
      expect(screen.getByLabelText("Email")).not.toHaveAccessibleDescription();
      expect(screen.getByLabelText("Senha")).toHaveAttribute("aria-invalid", "true");
    });

    it("shows the password rule before the student types (WCAG 3.3.2)", () => {
      render(<AuthForm mode="signup" />);

      expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription("Use pelo menos 8 caracteres.");
      expect(screen.getByLabelText("Senha")).not.toHaveAttribute("aria-invalid");
    });

    it("keeps the server failure generic and does not mark fields as invalid", async () => {
      signInWithPassword.mockResolvedValueOnce({ error: new Error("Invalid login credentials") });
      render(<AuthForm mode="login" />);

      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "student@example.com" } });
      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "wrong-password" } });
      fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível concluir a operação. Tente novamente.");
      });
      expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid");
      expect(screen.getByLabelText("Senha")).not.toHaveAttribute("aria-invalid");
    });

    it("trims spaces around the email before sending it", async () => {
      render(<AuthForm mode="login" />);

      fireEvent.change(screen.getByLabelText("Email"), { target: { value: "  student@example.com " } });
      fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "correct-password" } });
      fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

      await waitFor(() => {
        expect(signInWithPassword).toHaveBeenCalledWith({
          email: "student@example.com",
          password: "correct-password",
        });
      });
    });

    it("lets the show-password toggle declare which fields it controls", () => {
      render(<AuthForm mode="signup" />);

      const toggle = screen.getByRole("button", { name: "Mostrar senha" });
      const controls = toggle.getAttribute("aria-controls")?.split(" ") ?? [];
      expect(controls).toContain(screen.getByLabelText("Senha").id);
      expect(controls).toContain(screen.getByLabelText("Confirmar senha").id);
    });
  });
});
