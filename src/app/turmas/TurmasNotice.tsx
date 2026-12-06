import { readNotice } from "./notices";

/** Mostra o aviso de `?aviso=`, só se for um dos textos conhecidos. */
export function TurmasNotice({ value }: { value: string | string[] | undefined }) {
  const notice = readNotice(value);
  if (!notice) return null;

  return (
    <p
      className="aa-surface aa-state-copy aa-turmas-notice"
      data-tone={notice.tone}
      role={notice.tone === "error" ? "alert" : "status"}
    >
      {notice.text}
    </p>
  );
}
