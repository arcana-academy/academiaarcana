// Privacy settings shared by every Honeybadger runtime configuration
// (GAP-F6-12, Etapa 5 lote L4).
//
// Honeybadger replaces the value of any field whose NAME contains one of these
// words (case-insensitive) with "[FILTERED]" in params, session, headers,
// CGI data, URL query strings and breadcrumb metadata. The match is by
// substring, so "token" also covers "access_token" and "refresh_token", and
// "cookie" covers "set-cookie". Honeybadger does NOT filter `context`, so
// personal data must never be put there.
export const HONEYBADGER_FILTERS = [
  // Honeybadger's own defaults, kept explicitly.
  'creditcard',
  'password',
  // Credentials and session material.
  'senha',
  'token',
  'secret',
  'authorization',
  'cookie',
  'apikey',
  'api_key',
  'api-key',
  'otp',
  // Personal data (LGPD).
  'email',
  'e-mail',
  'cpf',
  'telefone',
  'phone',
  'nascimento',
  'birth',
]

// Breadcrumbs (all runtimes): keep navigation and request trails (their URLs pass
// through the filters above) but drop DOM clicks and console output, which can
// carry text a student typed or personal data printed while debugging.
export const HONEYBADGER_BREADCRUMBS = {
  dom: false,
  console: false,
  navigation: true,
  network: true,
}
