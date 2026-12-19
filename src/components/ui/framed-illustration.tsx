import { getImageProps } from "next/image";

import { cn } from "@/lib/utils";
import styles from "./framed-illustration.module.css";

/*
 * Moldura Arcana: mostra uma ilustração em aquarela do acervo aprovado (public/images/arquitetura)
 * dentro de um filete de dourado envelhecido sobre pergaminho — identidade Arcane Academic
 * editorial e artesanal (Brand Book AA-BB-002). Por padrão a aquarela aparece como foi pintada;
 * o véu ameixa é opcional (camada sem conteúdo). Textos nunca ficam sobre a ilustração.
 */

type ImageSource = { src: string; width: number; height: number };

export interface FramedIllustrationProps {
  /** Versão grande (até 1600 px). */
  image: ImageSource;
  /** Versão de 800 px usada em telas estreitas (até 53,75rem). */
  mobileImage?: ImageSource;
  /** Texto alternativo em português; use "" quando a ilustração for só decorativa. */
  alt: string;
  /** "arch" desenha um arco de janela gótica; "panel" um quadro retangular. */
  shape?: "arch" | "panel";
  /** "none" (padrão) mostra a aquarela original; "soft"/"deep" aplicam véu ameixa sobre ela. */
  veil?: "none" | "soft" | "deep";
  /** Somente a imagem principal da página (herói) deve carregar com prioridade. */
  priority?: boolean;
  sizes?: string;
  className?: string;
}

const MOBILE_QUERY = "(max-width: 53.75rem)";

/** Ilustração clara emoldurada com véu escuro, com versão própria para celular. */
export function FramedIllustration({
  image,
  mobileImage,
  alt,
  shape = "arch",
  veil = "none",
  priority = false,
  sizes = "(max-width: 53.75rem) 80vw, 32rem",
  className,
}: FramedIllustrationProps) {
  // getImageProps não aplica `priority` (Next 16): a prioridade do herói vai explícita.
  const common = {
    alt,
    sizes,
    loading: priority ? ("eager" as const) : ("lazy" as const),
    fetchPriority: priority ? ("high" as const) : undefined,
  };
  const { props: desktop } = getImageProps({ ...common, ...image });
  const mobile = mobileImage ? getImageProps({ ...common, ...mobileImage }).props : null;

  return (
    <div
      className={cn(styles.frame, shape === "arch" ? styles.arch : styles.panel, veil === "deep" && styles.deep, className)}
      data-veil={veil}
      data-shape={shape}
    >
      <picture className={styles.picture}>
        {mobile ? <source media={MOBILE_QUERY} srcSet={mobile.srcSet} sizes={mobile.sizes} width={mobile.width} height={mobile.height} /> : null}
        <img {...desktop} alt={alt} className={styles.image} />
      </picture>
      {veil === "none" ? null : <span className={styles.veil} aria-hidden="true" />}
    </div>
  );
}
