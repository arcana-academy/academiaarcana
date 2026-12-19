import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { AcademiaArcanaLanding } from "./AcademiaArcanaLanding";

afterEach(() => vi.unstubAllGlobals());

it("links to the demo, restores focus on Escape and closes on desktop", () => {
  const media = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal("matchMedia", () => media);
  render(<AcademiaArcanaLanding />);
  const button = screen.getByRole("button", { name: "Abrir menu" });
  fireEvent.click(button);
  const menu = screen.getByRole("navigation", { name: "Menu móvel" });
  expect(button).toHaveAttribute("aria-controls", menu.id);
  const demo = within(menu).getByRole("link", { name: "Experimentar agora" });
  expect(demo).toHaveAttribute("href", "/experiencia");
  demo.focus();
  fireEvent.keyDown(demo, { key: "Escape" });
  expect(button).toHaveFocus();
  expect(button).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(button);
  media.matches = false;
  act(() => { media.dispatchEvent(new Event("change")); });
  expect(button).toHaveAttribute("aria-expanded", "false");
});

it("frames the approved facade as the hero image, loaded with priority", () => {
  render(<AcademiaArcanaLanding />);
  const facade = screen.getByRole("img", { name: /Fachada gótica da Academia Arcana em aquarela/ });
  expect(facade.getAttribute("srcset")).toContain(encodeURIComponent("/images/arquitetura/aa-arq-fachada-principal.webp"));
  expect(facade).toHaveAttribute("fetchpriority", "high");
  const prioritized = document.querySelectorAll("img[fetchpriority='high']");
  expect(prioritized).toHaveLength(1);
});

it("shows the new identity: horizontal logo, watercolor arcade linking each area, and the approved portal", () => {
  render(<AcademiaArcanaLanding />);
  const home = screen.getByRole("link", { name: "Academia Arcana, página inicial" });
  expect(home.querySelector("img")?.getAttribute("srcset")).toContain(encodeURIComponent("/images/identidade/aa-logotipo-horizontal-800.webp"));
  for (const [name, href] of [["Trilhas de estudo", "/roteiro-estudo"], ["Grimórios", "/grimorios"], ["Práticas guiadas", "/pratica"], ["Revisões", "/revisoes"], ["Comparar conceitos", "/comparar-conceitos"]]) {
    expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
  }
  expect(screen.getByRole("img", { name: /Portal gótico de pedra clara/ })).toHaveAttribute("loading", "lazy");
  expect(document.querySelectorAll("[data-veil='soft'], [data-veil='deep']")).toHaveLength(0);
});
