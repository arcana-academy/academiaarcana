/**
 * AA-015 — Páginas legais candidatas (`/privacidade` e `/termos`).
 *
 * Estado institucional: **HOLD**. A Matriz Mestra V25 exige "texto jurídico
 * aprovado e roteamento" e só aceita a lacuna com "páginas presentes e
 * revisadas após GO futuro". Por isso este módulo publica apenas uma versão
 * **candidata**, sem vigência jurídica:
 *
 * - as rotas canônicas seguem DEC-LEGAL-URL-01 (sem redirecionamentos);
 * - todo enunciado sobre dados descreve o que o código faz hoje e aponta a
 *   origem verificável no repositório;
 * - tudo o que depende de decisão jurídica ou da Fundadora fica listado como
 *   pendência explícita, nunca preenchido por suposição;
 * - as rotas ficam fora do sitemap e marcadas `noindex` enquanto o status for
 *   candidato.
 */

export const LEGAL_DOCUMENT_STATUS = "CANDIDATA" as const;

export type LegalDocumentStatus = typeof LEGAL_DOCUMENT_STATUS;

export type LegalSection = {
  /** Âncora estável usada no sumário. */
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly items?: readonly string[];
};

export type LegalDocument = {
  readonly route: "/privacidade" | "/termos";
  readonly title: string;
  readonly summary: string;
  readonly status: LegalDocumentStatus;
  /** Data em que a versão candidata foi redigida (não é data de vigência). */
  readonly draftedOn: string;
  readonly sections: readonly LegalSection[];
  /** Decisões que precisam de revisão jurídica ou GO antes de qualquer vigência. */
  readonly pendencies: readonly string[];
};

export const LEGAL_DRAFTED_ON = "2026-12-04";

export const PRIVACY_DOCUMENT: LegalDocument = {
  route: "/privacidade",
  title: "Política de Privacidade",
  summary:
    "Como a Academia Arcana trata dados pessoais e educacionais no estado atual da plataforma.",
  status: LEGAL_DOCUMENT_STATUS,
  draftedOn: LEGAL_DRAFTED_ON,
  sections: [
    {
      id: "principio",
      title: "Princípio",
      paragraphs: [
        "Dados pessoais e educacionais pertencem às pessoas titulares e só são acessados conforme autorização efetiva. A plataforma adota privacidade por padrão: funcionalidades sociais e integrações externas são opcionais.",
      ],
    },
    {
      id: "dados-tratados",
      title: "Dados tratados hoje",
      paragraphs: [
        "A lista abaixo descreve o que o código atual da plataforma armazena ou processa. Ela não amplia nenhuma coleta.",
      ],
      items: [
        "Conta: endereço de e-mail e credenciais de acesso, geridos pelo serviço de autenticação (Supabase Auth).",
        "Conteúdo de estudo criado por você: grimórios, cadernos, capítulos, páginas, capas de grimório e progresso de leitura.",
        "Planejamento e foco: tarefas de estudo, sessões de foco, missões e progresso de sequência e conquistas.",
        "Prática: itens de prática respondidos e o resultado de cada tentativa, usados como evidência objetiva de aprendizagem.",
        "Rede de estudo (opcional): solicitações e conexões de amizade.",
        "Feedback que você decidir enviar.",
        "Integrações (opcionais): quando você conecta Notion, Todoist, Trello, Asana ou Microsoft, a plataforma guarda as credenciais de acesso concedidas por esses serviços, de forma cifrada, para buscar o conteúdo que você autorizou.",
        "Mestre Arcano: as perguntas enviadas ao assistente são processadas para gerar a resposta, e a plataforma registra contadores de uso para limitar abusos.",
        "Dados técnicos: cookies de sessão e de segurança, e registros de erro com informações técnicas da falha.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      paragraphs: [
        "A plataforma usa cookies estritamente necessários: manutenção da sessão autenticada, proteção do fluxo de autorização das integrações e guarda cifrada das credenciais das integrações que você conectou.",
        "O código atual não contém cookies de publicidade nem ferramentas de analytics de terceiros.",
      ],
    },
    {
      id: "servicos-terceiros",
      title: "Serviços de terceiros envolvidos",
      paragraphs: [
        "Para funcionar, a plataforma depende dos serviços abaixo. Alguns só são acionados quando você usa a funcionalidade correspondente ou quando o operador da plataforma a habilita.",
      ],
      items: [
        "Supabase: banco de dados, autenticação e armazenamento de arquivos.",
        "Render: hospedagem da aplicação.",
        "Honeybadger: monitoramento de erros da aplicação.",
        "Adobe Fonts: entrega de fontes tipográficas, quando configurada.",
        "Relewise: busca, quando configurada, usando o identificador da sua conta.",
        "Provedores de IA e de pesquisa na web configurados pelo operador, quando você usa o Mestre Arcano.",
        "Notion, Todoist, Trello, Asana e Microsoft, somente se você conectar essas integrações.",
      ],
    },
    {
      id: "direitos",
      title: "Seus direitos",
      paragraphs: [
        "A Lei Geral de Proteção de Dados (Lei nº 13.709/2018, art. 18) garante à pessoa titular, entre outros, os direitos de confirmação, acesso, correção, anonimização, portabilidade, eliminação, informação sobre compartilhamento e revogação do consentimento.",
        "O canal oficial para exercer esses direitos ainda será definido e publicado nesta página antes de qualquer vigência.",
      ],
    },
    {
      id: "menores",
      title: "Crianças e adolescentes",
      paragraphs: [
        "A Academia Arcana pretende atender pessoas de todas as idades. O tratamento de dados de crianças e adolescentes depende de avaliação jurídica, de consentimento pertinente e de salvaguardas por idade que ainda estão em definição. Nenhuma disponibilidade técnica atual deve ser entendida como autorização de uso por menores.",
      ],
    },
  ],
  pendencies: [
    "Identificação do controlador e do encarregado pelo tratamento de dados (DPO), com canal de contato.",
    "Base legal de cada finalidade de tratamento.",
    "Prazos de retenção e regras de descarte, incluindo a retenção de feedback na exclusão de conta (GAP-PRIV-588).",
    "Transferência internacional de dados para os serviços de terceiros listados.",
    "Idade mínima, consentimento de responsáveis e salvaguardas para menores (AA-011).",
    "Canal e prazo de atendimento das solicitações das pessoas titulares.",
    "Data de início de vigência e regra de comunicação de alterações.",
  ],
};

export const TERMS_DOCUMENT: LegalDocument = {
  route: "/termos",
  title: "Termos de Uso",
  summary:
    "Regras de uso da Academia Arcana e o que a plataforma oferece no estado atual.",
  status: LEGAL_DOCUMENT_STATUS,
  draftedOn: LEGAL_DRAFTED_ON,
  sections: [
    {
      id: "objeto",
      title: "O que é a Academia Arcana",
      paragraphs: [
        "A Academia Arcana é uma plataforma educacional digital para organizar o conhecimento, planejar o estudo, praticar e acompanhar a própria aprendizagem.",
        "A plataforma está em desenvolvimento e ainda não foi lançada oficialmente. Funcionalidades podem mudar, ficar indisponíveis ou ser removidas.",
      ],
    },
    {
      id: "conta",
      title: "Conta de acesso",
      paragraphs: [
        "Para usar os ambientes de estudo é preciso criar uma conta com e-mail e senha. A pessoa titular da conta é responsável por manter a senha em sigilo e por encerrar a sessão em dispositivos compartilhados.",
      ],
    },
    {
      id: "conteudo",
      title: "Seu conteúdo",
      paragraphs: [
        "Grimórios, páginas, tarefas e demais conteúdos que você cria ficam associados à sua conta e não são exibidos a outras pessoas, exceto pelas funcionalidades sociais que você escolher usar.",
        "Não envie conteúdo que viole direitos de terceiros ou a legislação aplicável.",
      ],
    },
    {
      id: "ia",
      title: "Mestre Arcano e inteligência artificial",
      paragraphs: [
        "As respostas do Mestre Arcano são geradas automaticamente e podem conter erros ou imprecisões. Elas apoiam o estudo, mas não substituem professores, fontes oficiais ou orientação profissional.",
      ],
    },
    {
      id: "integracoes",
      title: "Integrações com serviços externos",
      paragraphs: [
        "Integrações com Notion, Todoist, Trello, Asana e Microsoft são opcionais. Ao conectá-las, você também se sujeita aos termos desses serviços, e pode desconectá-las a qualquer momento.",
      ],
    },
    {
      id: "uso-adequado",
      title: "Uso adequado",
      paragraphs: [
        "Não é permitido tentar acessar contas ou dados de outras pessoas, contornar limites de uso, sobrecarregar a plataforma ou usá-la para fins ilícitos.",
      ],
    },
  ],
  pendencies: [
    "Identificação da entidade responsável pela plataforma e canal de contato oficial.",
    "Idade mínima e regras de uso por crianças e adolescentes (AA-011).",
    "Licença sobre o conteúdo criado pelas pessoas usuárias e sobre os materiais da Academia.",
    "Limitação de responsabilidade, disponibilidade do serviço e regras de suspensão ou encerramento de conta.",
    "Condições de eventuais planos pagos, se vierem a existir.",
    "Lei aplicável, foro e data de início de vigência.",
  ],
};

export const LEGAL_DOCUMENTS = [PRIVACY_DOCUMENT, TERMS_DOCUMENT] as const;
