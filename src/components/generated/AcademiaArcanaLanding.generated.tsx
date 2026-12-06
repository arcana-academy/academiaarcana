"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, Sparkles, X } from "lucide-react";
import styles from "./AcademiaArcanaLanding.module.css";

/*
 * Página inicial no tema Dark Fantasy Arcane + Arcane Academic.
 * Direção visual aprovada pela Fundadora em 06/12/2026 (prévia do acervo de referências).
 * Reutiliza ícones e selo institucionais de /public/assets; não recria lettering canônico.
 */

const studyPath = [
  { icon: "/assets/icons/aa-library-mark.svg", title: "Estudo personalizado", text: "Defina objetivos e áreas de interesse e siga trilhas feitas para o seu momento.", tone: "teal" },
  { icon: "/assets/gamification/aa-contained-arcane-flame.svg", title: "Revisão inteligente", text: "Reforce o que aprendeu com revisões espaçadas e resumos organizados.", tone: "violet" },
  { icon: "/assets/intelligence/aa-arcane-core.svg", title: "Prática constante", text: "Aplique o conhecimento com exercícios e atividades guiadas.", tone: "teal" },
  { icon: "/assets/icons/aa-cronograma.svg", title: "Organização", text: "Conteúdos, progresso, metas e anotações em um só lugar.", tone: "violet" },
] as const;

const resources = [
  { image: "/assets/visual/home/aa-home-resource-1.webp", title: "Trilhas de estudo", text: "Jornadas guiadas por temas e níveis.", href: "/roteiro-estudo" },
  { image: "/assets/visual/home/aa-home-resource-2.webp", title: "Grimórios", text: "Seus cadernos, capítulos e páginas.", href: "/grimorios" },
  { image: "/assets/visual/home/aa-home-resource-3.webp", title: "Práticas guiadas", text: "Exercícios e desafios para fixar.", href: "/pratica" },
  { image: "/assets/visual/home/aa-home-resource-4.webp", title: "Revisões", text: "Resumos e pontos essenciais.", href: "/revisoes" },
  { image: "/assets/visual/home/aa-home-resource-5.webp", title: "Comparar conceitos", text: "Semelhanças, diferenças e conexões.", href: "/comparar-conceitos" },
] as const;

const steps = [
  { icon: "/assets/brand/aa-institutional-seal.svg", title: "1. Crie sua conta", text: "Cadastro gratuito, com cuidado com seus dados." },
  { icon: "/assets/grimoires/aa-grimoire-cover-base.svg", title: "2. Escolha seu caminho", text: "Defina interesses e objetivos e comece pelos conteúdos." },
  { icon: "/assets/icons/aa-sanctuary.svg", title: "3. Estude e evolua", text: "Pratique, revise e acompanhe seu progresso no Santuário." },
] as const;

const navLinks = [
  { href: "#recursos", label: "Recursos" },
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#grande-atrio", label: "O Grande Átrio" },
] as const;

function Ornament() {
  return <div className={styles.ornament} aria-hidden="true"><span>◆</span></div>;
}

export const AcademiaArcanaLanding = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className={`aa-home ${styles.page}`}>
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
          <button type="button" className={styles.menuButton} aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} aria-controls="menu-inicial" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={24} /> : <ChevronDown size={24} />}</button>
        </nav>
        {menuOpen && (
          <div id="menu-inicial" className={styles.mobileMenu}>
            {navLinks.map((link) => <a key={link.href} href={link.href} className={styles.mobileLink} onClick={() => setMenuOpen(false)}>{link.label}</a>)}
            <Link href="/login" className={styles.mobileLink}>Entrar</Link>
            <Link href="/cadastro" className={styles.mobileCta}>Criar minha conta</Link>
          </div>
        )}
      </header>

      <section className={styles.hero} aria-labelledby="home-title">
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <h1 id="home-title" className={styles.heroTitle}>Academia Arcana</h1>
            <p className={styles.heroSubtitle}>O Portal do Conhecimento</p>
            <p className={styles.lead}>Aprenda no seu próprio ritmo, explore diferentes áreas do saber e viva uma experiência de estudo organizada, acolhedora e encantadora.</p>
            <div className={styles.actions}>
              <Link href="/cadastro" className={styles.primary}><Sparkles size={20} aria-hidden="true" /> Criar minha conta</Link>
              <a href="#recursos" className={styles.secondary}>Explorar a Academia</a>
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.parchment}`} aria-labelledby="caminho-title">
        <div className={styles.container}>
          <div className={styles.sectionHead}>
            <h2 id="caminho-title" className={styles.sectionTitle}>Seu caminho de estudo</h2>
            <Ornament />
            <p className={styles.sectionLead}>Ferramentas e métodos para você aprender melhor, evoluir com consistência e transformar o estudo em uma jornada realmente sua.</p>
          </div>
          <ul className={styles.pathGrid}>
            {studyPath.map((item) => (
              <li key={item.title} className={`${styles.frame} ${item.tone === "teal" ? styles.frameTeal : ""} ${styles.pathCard}`}>
                <Image src={item.icon} alt="" width={72} height={72} className={styles.pathIcon} />
                <h3 className={styles.cardTitle}>{item.title}</h3>
                <p className={styles.cardText}>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="recursos" className={`${styles.section} ${styles.starfield}`} aria-labelledby="recursos-title">
        <div className={styles.container}>
          <div className={styles.sectionHead}>
            <h2 id="recursos-title" className={`${styles.sectionTitle} ${styles.onDark}`}>O que você vai encontrar</h2>
            <Ornament />
            <p className={`${styles.sectionLead} ${styles.onDarkMuted}`}>Recursos para aprofundar seus estudos, explorar novos conhecimentos e conectar ideias.</p>
          </div>
          <ul className={styles.resourceGrid}>
            {resources.map((item, index) => (
              <li key={item.title} className={`${styles.frame} ${index % 2 ? styles.frameTeal : ""} ${styles.resourceCard}`}>
                <Image src={item.image} alt="" width={240} height={186} className={styles.resourceImage} />
                <h3 className={styles.cardTitle}><Link href={item.href} className={styles.cardLink}>{item.title}</Link></h3>
                <p className={styles.cardText}>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="grande-atrio" className={styles.atrio} aria-labelledby="atrio-title">
        <div className={styles.atrioImage} role="img" aria-label="Janela gótica com vista para o castelo da Academia à noite" />
        <div className={styles.atrioText}>
          <p className={styles.eyebrow}>A experiência</p>
          <h2 id="atrio-title" className={`${styles.sectionTitle} ${styles.onDark}`}>O Grande Átrio</h2>
          <p className={styles.onDarkMuted}>Mais do que um lugar para estudar, a Academia Arcana é um espaço de imersão, descoberta e curiosidade. Um ambiente acolhedor e organizado, onde cada novo tema abre portas para novas jornadas.</p>
        </div>
      </section>

      <section id="como-funciona" className={`${styles.section} ${styles.parchment}`} aria-labelledby="como-funciona-title">
        <div className={styles.container}>
          <div className={styles.sectionHead}>
            <h2 id="como-funciona-title" className={styles.sectionTitle}>Como funciona</h2>
            <Ornament />
            <p className={styles.sectionLead}>Começar é simples. Em poucos passos você já está pronto para explorar a Academia.</p>
          </div>
          <ol className={styles.steps}>
            {steps.map((step) => (
              <li key={step.title} className={styles.step}>
                <span className={styles.medal}><Image src={step.icon} alt="" width={54} height={54} /></span>
                <h3 className={styles.stepTitle}>{step.title}</h3>
                <p className={styles.stepText}>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.cta} aria-labelledby="cta-title">
        <div className={styles.container}>
          <Ornament />
          <h2 id="cta-title" className={`${styles.sectionTitle} ${styles.onDark}`}>Pronto para começar sua jornada?</h2>
          <p className={styles.ctaText}>Crie sua conta gratuita e tenha um ambiente completo para estudar, praticar e revisar no seu ritmo.</p>
          <div className={styles.actions + " " + styles.actionsCenter}>
            <Link href="/cadastro" className={styles.primary}>Criar minha conta agora <ArrowRight size={20} aria-hidden="true" /></Link>
            <Link href="/login" className={styles.secondary}>Já tenho uma conta</Link>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <span className={styles.brand}><Image src="/assets/brand/aa-institutional-seal.svg" alt="" width={40} height={40} className={styles.brandSeal} /><span className={styles.brandName}>Academia Arcana</span></span>
            <p className={styles.motto}>Seu caminho, seu ritmo, suas descobertas.</p>
          </div>
          <nav aria-label="Rodapé" className={styles.footerNav}>
            <Link href="/login" className={styles.footerLink}>Entrar</Link>
            <Link href="/cadastro" className={styles.footerLink}>Criar conta</Link>
            <Link href="/privacidade" className={styles.footerLink}>Privacidade</Link>
          </nav>
          <p className={styles.copy}>© 2026 Academia Arcana</p>
        </div>
      </footer>
    </main>
  );
};
