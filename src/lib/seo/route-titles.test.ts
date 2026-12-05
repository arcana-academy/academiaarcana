import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { ROUTE_METADATA, type RoutePath } from "./site-metadata";

const APP_DIR = join(process.cwd(), "src", "app");

/**
 * Pages that intentionally have no title of their own: internal previews that
 * are not part of the learner's journey.
 */
const PAGES_WITHOUT_OWN_TITLE = new Set([
  "/c96-preview", // client-side visual preview
  "/design-system/pilots/mvp", // development-only pilot (notFound outside dev)
]);

/** Folders that hold no page of their own: dynamic segments, route groups and the API. */
function isSkippedFolder(name: string): boolean {
  return name.startsWith("[") || name.startsWith("(") || name === "api";
}

/** Every `page.tsx` under `src/app`, as its route path (dynamic segments skipped). */
function listPageRoutes(dir: string = APP_DIR): string[] {
  const routes: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (!isSkippedFolder(name)) routes.push(...listPageRoutes(full));
    } else if (name === "page.tsx") {
      routes.push(`/${relative(APP_DIR, dir).split(sep).join("/")}`);
    }
  }
  return routes;
}

/** Source of the route's page and layout files that exist. */
function routeSources(route: string): string[] {
  const dir = route === "/" ? APP_DIR : join(APP_DIR, ...route.slice(1).split("/"));
  return ["page.tsx", "layout.tsx"]
    .map((file) => join(dir, file))
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path, "utf8"));
}

/** True when the route's page or layout exports metadata of its own. */
function declaresMetadata(route: string): boolean {
  return routeSources(route).some((source) =>
    /export (const metadata\b|(async )?function generateMetadata\b)/.test(source),
  );
}

/** True when the route's page or layout exports `pageMetadata(route)`. */
function exportsOwnMetadata(route: string): boolean {
  const call = `pageMetadata("${route}")`;
  return routeSources(route).some((source) => source.includes(call));
}

describe("page titles (WCAG 2.4.2)", () => {
  const pageRoutes = listPageRoutes();

  it("gives every page its own title export", () => {
    const missing = pageRoutes.filter(
      (route) => !PAGES_WITHOUT_OWN_TITLE.has(route) && !declaresMetadata(route),
    );
    expect(missing).toEqual([]);
  });

  it("applies the registered metadata in each page or its layout", () => {
    const routesWithPage = (Object.keys(ROUTE_METADATA) as RoutePath[]).filter((route) =>
      pageRoutes.includes(route),
    );
    expect(routesWithPage.length).toBeGreaterThan(0);
    expect(routesWithPage.filter((route) => !exportsOwnMetadata(route))).toEqual([]);
  });

  it("keeps the study practice pages out of search engines", () => {
    for (const route of [
      "/revisoes",
      "/sessao-revisao",
      "/roteiro-estudo",
      "/comparar-conceitos",
      "/lacunas-estudo",
      "/ordenar-estudo",
    ] as RoutePath[]) {
      expect(ROUTE_METADATA[route].indexable, route).toBe(false);
    }
  });
});
