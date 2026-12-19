import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FramedIllustration } from "./framed-illustration";

const image = { src: "/images/arquitetura/aa-arq-vitral-institucional.webp", width: 1024, height: 1536 };
const mobileImage = { src: "/images/arquitetura/aa-arq-vitral-institucional-800.webp", width: 800, height: 1200 };

describe("FramedIllustration", () => {
  it("shows the approved watercolor as painted, with Portuguese alt text and a mobile source", () => {
    const { container } = render(
      <FramedIllustration image={image} mobileImage={mobileImage} alt="Vitral gótico em tons violeta e dourado." />,
    );
    const img = screen.getByRole("img", { name: "Vitral gótico em tons violeta e dourado." });
    expect(img).toHaveAttribute("width", "1024");
    expect(img).toHaveAttribute("height", "1536");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img.getAttribute("srcset")).toContain(encodeURIComponent(image.src));
    const source = container.querySelector("source");
    expect(source).toHaveAttribute("media", "(max-width: 53.75rem)");
    expect(source?.getAttribute("srcset")).toContain(encodeURIComponent(mobileImage.src));
    expect(container.querySelector("[aria-hidden='true']")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("data-veil", "none");
  });

  it("adds an empty, hidden plum veil only when asked", () => {
    const { container } = render(<FramedIllustration image={image} alt="" veil="soft" />);
    const veil = container.querySelector("[aria-hidden='true']");
    expect(veil).toBeEmptyDOMElement();
    expect(container.firstElementChild).toHaveAttribute("data-veil", "soft");
  });

  it("loads eagerly only when marked as the page's main image", () => {
    render(<FramedIllustration image={image} alt="" priority shape="panel" />);
    const img = screen.getByRole("presentation");
    expect(img).not.toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("fetchpriority", "high");
    expect(img.closest("[data-shape]")).toHaveAttribute("data-shape", "panel");
  });
});
