import type { NextConfig } from "next";

// O modo de desenvolvimento do React precisa de eval; o site publicado, não.
const avaliar = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

// Tudo vem do próprio site. O Next.js escreve scripts e estilos na página;
// sem 'unsafe-inline', toda página teria de ser montada a cada visita.
const politicaDeConteudo = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${avaliar}`,
  "style-src 'self' 'unsafe-inline'",
  // blob: mostra a imagem escolhida antes de ela ser enviada.
  "img-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: politicaDeConteudo },
          // Navegadores antigos não conhecem frame-ancestors.
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // O navegador só obedece a este em HTTPS.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
      {
        // Estes cabeçalhos valem mais que os da rota: sem isto, a regra das
        // páginas trocaria a da imagem, que é mais rígida.
        source: "/grimorios/imagens/:paginaId/:imagemId",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; sandbox",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
