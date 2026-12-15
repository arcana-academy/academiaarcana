"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Sparkles, X } from "lucide-react";
import styles from "./AcademiaArcanaLanding.module.css";

/*
 * Página inicial no tema Dark Fantasy Arcane + Arcane Academic.
 * Direção visual aprovada pela Fundadora em 06/12/2026 (prévia do acervo de referências).
 * Reutiliza ícones e selo institucionais de /public/assets; não recria lettering canônico.
 * Etapa 2 (15/12/2026): hero, objetos dos cartões e fundo da chamada final vêm de
 * /public/images (pasta do Drive aprovada; ver docs/visual/AA-DOC-002-manifesto-assets.md).
 */

const studyPath = [
  { icon: "/images/objetos/pilha-de-livros-v01-800.webp", title: "Estudo personalizado", text: "Defina objetivos e áreas de interesse e siga trilhas feitas para o seu momento.", tone: "teal" },
  { icon: "/images/objetos/lanterna-v01-800.webp", title: "Revisão inteligente", text: "Reforce o que aprendeu com revisões espaçadas e resumos organizados.", tone: "violet" },
  { icon: "/images/objetos/pena-e-tinteiro-v01-800.webp", title: "Prática constante", text: "Aplique o conhecimento com exercícios e atividades guiadas.", tone: "teal" },
  { icon: "/images/objetos/esfera-armilar-v01-800.webp", title: "Organização", text: "Conteúdos, progresso, metas e anotações em um só lugar.", tone: "violet" },
] as const;

const resources = [
  { image: "/assets/visual/home/aa-home-resource-1.webp", title: "Trilhas de estudo", text: "Jornadas guiadas por temas e níveis.", href: "/roteiro-estudo" },
  { image: "/assets/visual/home/aa-home-resource-2.webp", title: "Grimórios", text: "Seus cadernos, capítulos e páginas.", href: "/grimorios" },
  { image: "/assets/visual/home/aa-home-resource-3.webp", title: "Práticas guiadas", text: "Exercícios e desafios para fixar.", href: "/pratica" },
  { image: "/assets/visual/home/aa-home-resource-4.webp", title: "Revisões", text: "Resumos e pontos essenciais.", href: "/revisoes" },
  { image: "/assets/visual/home/aa-home-resource-5.webp", title: "Comparar conceitos", text: "Semelhanças, diferenças e conexões.", href: "/comparar-conceitos" },
] as const;

const steps = [
  { icon: "/assets/brand/aa-institutional-seal.svg", iconSize: 54, title: "1. Crie sua conta", text: "Cadastro gratuito, com cuidado com seus dados." },
  { icon: "/assets/grimoires/aa-grimoire-cover-base.svg", iconSize: 54, title: "2. Escolha seu caminho", text: "Defina interesses e objetivos e comece pelos conteúdos." },
  { icon: "/assets/icons/aa-sanctuary.svg", iconSize: 76, title: "3. Estude e evolua", text: "Pratique, revise e acompanhe seu progresso no Santuário." },
] as const;

const navLinks = [
  { href: "#recursos", label: "Recursos" },
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#grande-atrio", label: "O Grande Átrio" },
] as const;

/** Filete dourado decorativo com losango, usado sob os títulos de seção. */
function Ornament() {
  return <div className={styles.ornament} aria-hidden="true"><span>◆</span></div>;
}

/** Topo da página inicial com marca, links de seção e menu recolhível no celular. */
function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const mobile = window.matchMedia("(max-width: 53.75rem)");
    /** Fecha o menu quando a navegação de desktop fica visível. */
    function closeOnResize() {
      if (!mobile.matches) setMenuOpen(false);
    }
    /** Devolve o foco ao botão quando o usuário fecha o menu com Esc. */
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    }
    mobile.addEventListener("change", closeOnResize);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      mobile.removeEventListener("change", closeOnResize);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  return (
    <header className={styles.topbar}>
      <nav className={styles.nav} aria-label="Navegação principal">
        <Link href="/" className={styles.brand} aria-label="Academia Arcana, página inicial">
          <Image src="/assets/brand/aa-institutional-seal.svg" alt="" width={44} height={44} className={styles.brandSeal} />
          <span className={styles.brandName}>Academia Arcana</span>
        </Link>
        <div className={styles.desktopNav}>
          {navLinks.map((link) => <a key={link.href} href={link.href} className={styles.navLink}>{link.label}</a>)}
          <Link href="/login" className={styles.navGhost}>Entrar</Link>
          <Link href="/cadastro" className={styles.navCta}>Criar minha conta</Link>
        </div>
        <button ref={menuButton} type="button" className={styles.menuButton} aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} aria-controls={menuOpen ? "menu-inicial" : undefined} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={24} /> : <ChevronDown size={24} />}</button>
      </nav>
      {menuOpen && (
        <nav aria-label="Menu móvel" id="menu-inicial" className={styles.mobileMenu}>
          {navLinks.map((link) => <a key={link.href} href={link.href} className={styles.mobileLink} onClick={() => setMenuOpen(false)}>{link.label}</a>)}
          <Link href="/experiencia" className={styles.mobileLink}>Experimentar agora</Link>
          <Link href="/login" className={styles.mobileLink}>Entrar</Link>
          <Link href="/cadastro" className={styles.mobileCta}>Criar minha conta</Link>
        </nav>
      )}
    </header>
  );
}

/** Cartões de "Seu caminho de estudo", alternando molduras verde-petróleo e violeta. */
function StudyPathList() {
  return (
    <ul className={styles.pathGrid}>
      {studyPath.map((item) => (
        <li key={item.title} className={`${styles.frame} ${item.tone === "teal" ? styles.frameTeal : ""} ${styles.pathCard}`}>
          <Image src={item.icon} alt="" width={112} height={112} sizes="7rem" className={styles.pathIcon} />
          <h3 className={styles.cardTitle}>{item.title}</h3>
          <p className={styles.cardText}>{item.text}</p>
        </li>
      ))}
    </ul>
  );
}

/** Cartões de recursos com ilustração do acervo e link para a área correspondente. */
function ResourceList() {
  return (
    <ul className={styles.resourceGrid}>
      {resources.map((item, index) => (
        <li key={item.title} className={`${styles.frame} ${index % 2 ? styles.frameTeal : ""} ${styles.resourceCard}`}>
          <Image src={item.image} alt="" width={240} height={186} className={styles.resourceImage} />
          <h3 className={styles.cardTitle}><Link href={item.href} className={styles.cardLink}>{item.title}</Link></h3>
          <p className={styles.cardText}>{item.text}</p>
        </li>
      ))}
    </ul>
  );
}

/** Três passos de "Como funciona", com medalhões dos ícones institucionais. */
function StepList() {
  return (
    <ol className={styles.steps}>
      {steps.map((step) => (
        <li key={step.title} className={styles.step}>
          <span className={styles.medal}><Image src={step.icon} alt="" width={step.iconSize} height={step.iconSize} /></span>
          <h3 className={styles.stepTitle}>{step.title}</h3>
          <p className={styles.stepText}>{step.text}</p>
        </li>
      ))}
    </ol>
  );
}

type SectionHeadProps = { id: string; title: string; lead: string; dark?: boolean };

/** Título de seção centralizado com filete ornamental e texto de apoio. */
function SectionHead({ id, title, lead, dark = false }: SectionHeadProps) {
  return (
    <div className={styles.sectionHead}>
      <h2 id={id} className={dark ? `${styles.sectionTitle} ${styles.onDark}` : styles.sectionTitle}>{title}</h2>
      <Ornament />
      <p className={dark ? `${styles.sectionLead} ${styles.onDarkMuted}` : styles.sectionLead}>{lead}</p>
    </div>
  );
}

/** Abertura da página: título institucional, subtítulo e chamadas principais. */
function HeroSection() {
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <div className={`${styles.heroInner} ${styles.heroCopy}`}>
        <h1 id="home-title" className={styles.heroTitle}>Academia Arcana</h1>
        <p className={styles.heroSubtitle}>O Portal do Conhecimento</p>
        <p className={styles.lead}>Aprenda no seu próprio ritmo, explore diferentes áreas do saber e viva uma experiência de estudo organizada, acolhedora e encantadora.</p>
        <HeroActions />
      </div>
    </section>
  );
}

/** Botões da abertura: criar conta e rolar até os recursos. */
function HeroActions() {
  return (
    <div className={styles.actions}>
      <Link href="/cadastro" className={styles.primary}><Sparkles size={20} aria-hidden="true" /> Criar minha conta</Link>
      <a href="#recursos" className={styles.secondary}>Explorar a Academia</a>
    </div>
  );
}

/** Seção "O Grande Átrio", com a ambientação aprovada do Santuário. */
function AtrioSection() {
  return (
    <section id="grande-atrio" className={styles.atrio} aria-labelledby="atrio-title">
      <div className={styles.atrioImage} role="img" aria-label="Janela gótica com vista para o castelo da Academia à noite" />
      <div className={styles.atrioText}>
        <p className={styles.eyebrow}>A experiência</p>
        <h2 id="atrio-title" className={`${styles.sectionTitle} ${styles.onDark}`}>O Grande Átrio</h2>
        <p className={styles.onDarkMuted}>Mais do que um lugar para estudar, a Academia Arcana é um espaço de imersão, descoberta e curiosidade. Um ambiente acolhedor e organizado, onde cada novo tema abre portas para novas jornadas.</p>
      </div>
    </section>
  );
}

/** Chamada final para criar conta ou entrar. */
function CtaSection() {
  return (
    <section className={styles.cta} aria-labelledby="cta-title">
      <div className={styles.container}>
        <Ornament />
        <h2 id="cta-title" className={`${styles.sectionTitle} ${styles.onDark}`}>Pronto para começar sua jornada?</h2>
        <p className={styles.ctaText}>Crie sua conta gratuita e tenha um ambiente completo para estudar, praticar e revisar no seu ritmo.</p>
        <CtaActions />
      </div>
    </section>
  );
}

/** Botões da chamada final. */
function CtaActions() {
  return (
    <div className={`${styles.actions} ${styles.actionsCenter}`}>
      <Link href="/cadastro" className={styles.primary}>Criar minha conta agora <ArrowRight size={20} aria-hidden="true" /></Link>
      <Link href="/login" className={styles.secondary}>Já tenho uma conta</Link>
    </div>
  );
}

/** Marca e lema no rodapé. */
function FooterBrand() {
  return (
    <div className={styles.footerBrand}>
      <span className={styles.brand}>
        <Image src="/assets/brand/aa-institutional-seal.svg" alt="" width={40} height={40} className={styles.brandSeal} />
        <span className={styles.brandName}>Academia Arcana</span>
      </span>
      <p className={styles.motto}>Seu caminho, seu ritmo, suas descobertas.</p>
    </div>
  );
}

/** Rodapé com links de acesso, privacidade e termos de uso. */
function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <FooterBrand />
        <nav aria-label="Rodapé" className={styles.footerNav}>
          <Link href="/login" className={styles.footerLink}>Entrar</Link>
          <Link href="/cadastro" className={styles.footerLink}>Criar conta</Link>
          <Link href="/privacidade" className={styles.footerLink}>Privacidade</Link>
          <Link href="/termos" className={styles.footerLink}>Termos de Uso</Link>
        </nav>
        <p className={styles.copy}>© 2026 Academia Arcana</p>
      </div>
    </footer>
  );
}

/** Página inicial pública da Academia Arcana — O Portal do Conhecimento. */
export const AcademiaArcanaLanding = () => {
  return (
    <main className={`aa-home ${styles.page}`}>
      <LandingHeader />
      <HeroSection />

      <section className={`${styles.section} ${styles.parchment}`} aria-labelledby="caminho-title">
        <div className={styles.container}>
          <SectionHead id="caminho-title" title="Seu caminho de estudo" lead="Ferramentas e métodos para você aprender melhor, evoluir com consistência e transformar o estudo em uma jornada realmente sua." />
          <StudyPathList />
        </div>
      </section>

      <section id="recursos" className={`${styles.section} ${styles.starfield}`} aria-labelledby="recursos-title">
        <div className={styles.container}>
          <SectionHead id="recursos-title" title="O que você vai encontrar" lead="Recursos para aprofundar seus estudos, explorar novos conhecimentos e conectar ideias." dark />
          <ResourceList />
        </div>
      </section>

      <AtrioSection />

      <section id="como-funciona" className={`${styles.section} ${styles.parchment}`} aria-labelledby="como-funciona-title">
        <div className={styles.container}>
          <SectionHead id="como-funciona-title" title="Como funciona" lead="Começar é simples. Em poucos passos você já está pronto para explorar a Academia." />
          <StepList />
        </div>
      </section>

      <CtaSection />
      <LandingFooter />
    </main>
  );
};
