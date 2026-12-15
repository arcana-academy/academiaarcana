import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import NotFound from "./not-found";

describe("NotFound", () => {
  it("mostra a porta fechada aprovada como ilustração decorativa e mantém os caminhos de volta", () => {
    const html = renderToStaticMarkup(<NotFound />);

    expect(html).toContain('id="not-found-title"');
    expect(html).toMatch(
      /<img[^>]*alt=""[^>]*porta-fechada-v01-800\.webp|<img[^>]*porta-fechada-v01-800\.webp[^>]*alt=""/,
    );
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/santuario"');
  });
});
