"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { abrirRecuperacao } from "../auth/password-actions";

/**
 * O e-mail padrão do Supabase devolve a sessão depois do # do endereço, parte
 * que o navegador não envia ao servidor. Aqui ela é entregue a ele.
 */
export default function AbrirLink() {
  const router = useRouter();
  const iniciado = useRef(false);

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;

    const dados = new URLSearchParams(window.location.hash.slice(1));
    const acesso = dados.get("access_token");
    const renovacao = dados.get("refresh_token");
    const invalido = "/recuperar-senha?estado=link-invalido";

    if (dados.get("type") !== "recovery" || !acesso || !renovacao) {
      router.replace(invalido);
      return;
    }

    // Não deixa a sessão no endereço nem no histórico.
    window.history.replaceState(null, "", window.location.pathname);

    abrirRecuperacao(acesso, renovacao).then(
      (aberta) => router.replace(aberta ? "/redefinir-senha" : invalido),
      () => router.replace(invalido)
    );
  }, [router]);

  return (
    <p role="status">
      Conferindo o link...
      <noscript> Ative o JavaScript para continuar.</noscript>
    </p>
  );
}
