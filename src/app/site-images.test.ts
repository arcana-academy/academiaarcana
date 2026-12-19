import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Imagens do Drive "ACADEMIA ARCANA - IMAGENS DO SITE" aprovadas pela
 * Fundadora em 19/12/2026 e convertidas para a web (ver
 * docs/visual/AA-DOC-002-MANIFESTO-DE-ASSETS.md). O SHA-256 fixa cada
 * arquivo: qualquer troca silenciosa faz o teste falhar.
 */
const files: ReadonlyArray<readonly [string, string]> = [
  ["arquitetura/aa-arq-coluna-gotica-800.webp", "c95eff7e5bf16ce392632571bae3d35a3dec5b2aaed70f525cae92306c049615"],
  ["arquitetura/aa-arq-coluna-gotica.webp", "d33ce996a053f34cf761904ec7d90f00cb5b21390132affeda1428158d68d8fa"],
  ["arquitetura/aa-arq-escadaria-academica-800.webp", "6e9ce330134864fe223a9910a72416e1c3766853bd7c6bb610d67d3dcdcf0641"],
  ["arquitetura/aa-arq-escadaria-academica.webp", "1a2d0103796b9cd2e437f16e1fa468863fcb6f27f0af1519b892716f308ef81d"],
  ["arquitetura/aa-arq-estante-biblioteca-800.webp", "53e015f22a3edd9ecf530adcfa0446b02e3f368f0474b3e9d946a293e8fead5a"],
  ["arquitetura/aa-arq-estante-biblioteca.webp", "64d9254cb9acdd5e89a4f569214556523b8b7358ca265b587a4398c50c52d29e"],
  ["arquitetura/aa-arq-fachada-principal-800.webp", "e751a5c419b892877a1b42431bae262f3f05c7e010ae7139eb438f79c37eadf1"],
  ["arquitetura/aa-arq-fachada-principal.webp", "5974b480dfd234b96a081ec029ef4e8dbf4c74556396269e232d5c0b6698ebb6"],
  ["arquitetura/aa-arq-janela-gotica-800.webp", "a201c6cae1b056a7dfad8c665b3ab7a1e0054daf2a531e1765680d76a3288911"],
  ["arquitetura/aa-arq-janela-gotica.webp", "4664f67f5b22f08ebed3805c23e602e1d5a63bff93f440799d61719a5ed425cb"],
  ["arquitetura/aa-arq-porta-academica-800.webp", "a2b8484850c8a1ffa7a1f935ec09a93f001aa00ea76a2a7e40fe6ba60625625c"],
  ["arquitetura/aa-arq-porta-academica.webp", "1bddf055c502b7ca7614f4b366c1ed64cb88411a6de75dfdc06348066acbfe17"],
  ["arquitetura/aa-arq-portal-principal-800.webp", "a17d60148ab5fe7921fc16114fe0155eea700a731614f49d25250c969f2e6e18"],
  ["arquitetura/aa-arq-portal-principal.webp", "6f1245a982feb836a3b7d4c7dee042423cec3053d426f614f7f1ba3f25e7eb92"],
  ["arquitetura/aa-arq-vitral-institucional-800.webp", "b47adf8dce59b1032ed4774c30d610e818e556de3e11d94aafcf6e37fb2c25d3"],
  ["arquitetura/aa-arq-vitral-institucional.webp", "acfcb6982a18b77a8e56d5e1ed3ed8ce420b0518e81baca3dca951930c23de28"],
  ["identidade/aa-icone-app-192.png", "271191b0eff5047c6646ec0b343fa4512c544bf741d6ac6166e9c37b10ea3a55"],
  ["identidade/aa-icone-app-512.png", "66771c16299df675cf5acc8211365bf9894bcbd63351ef718f053d5282d2898e"],
  ["identidade/aa-logotipo-compacto-800.webp", "53b516674e00c0851c1ecabbc9df4041d6516f5287cfe8c1a0c3c227ee341739"],
  ["identidade/aa-logotipo-compacto.webp", "8317ade0fba6433ce0bccf207c99f2c33e0e5038b74748914e28bee6b41e887e"],
  ["identidade/aa-logotipo-horizontal-800.webp", "736b6ca20632def90bc1e0d86eeab9d1a9c23c4d81b449b33b9a7d91fc833c4e"],
  ["identidade/aa-logotipo-horizontal.webp", "2ee818a4d1d88ff686787f9313f3d9302c9c196153920da89750dc2fccf00fe8"],
  ["identidade/aa-monograma-800.webp", "d5063732640f7565718f21d91d72ab8fe61a5ec230c5d8986829ad8cc411a699"],
  ["identidade/aa-monograma.webp", "fc39e48dcde7b99a1f0cc888dc8a853b0846fd7dd2d7d1e505860bd09d911cb8"],
  ["identidade/aa-open-graph-1200x630.jpg", "1067b07d575722555e073faa493097bc13c707c7e4a4f2ce40f4e844bb5be441"],
  ["identidade/aa-selo-institucional-800.webp", "7484c80330489ff96082908723d37baf863e68e0779d2c29452bdd49c7df50bf"],
  ["identidade/aa-selo-institucional.webp", "1114d5dce9250eadba1467c3aaf263dce2c01d97f907f435c271f2656db1915d"],
];

const MAX_BYTES = 650 * 1024;

describe("imagens aprovadas do site (public/images)", () => {
  it.each(files)("preserva %s", (file, sha256) => {
    const bytes = readFileSync(resolve(process.cwd(), "public/images", file));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha256);
    expect(bytes.length).toBeLessThanOrEqual(MAX_BYTES);
    if (file.endsWith(".webp")) {
      expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
      expect(bytes.toString("ascii", 8, 12)).toBe("WEBP");
    }
  });

  it("tem versão móvel de 800 px para cada WebP", () => {
    const webp = files.map(([file]) => file).filter((file) => file.endsWith(".webp"));
    const full = webp.filter((file) => !file.endsWith("-800.webp"));
    for (const file of full) {
      expect(webp).toContain(file.replace(/\.webp$/, "-800.webp"));
    }
  });

  it("usa nomes em minúsculas, sem espaços", () => {
    for (const [file] of files) {
      expect(file).toMatch(/^[a-z0-9/._-]+$/);
    }
  });
});
