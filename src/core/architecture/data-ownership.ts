import { CORE_DOMAINS, type CoreDomain } from "./domains";

export const DATA_RESOURCE_KINDS = [
  "table",
  "database-rpc",
  "storage-bucket",
] as const;

export type DataResourceKind = (typeof DATA_RESOURCE_KINDS)[number];

export type DataOwnershipOwner = CoreDomain | "infrastructure" | "cross-domain";

export type DataOwnershipPolicy = {
  readonly resource: string;
  readonly kind: DataResourceKind;
  readonly owner: DataOwnershipOwner;
  readonly supportingDomains: readonly CoreDomain[];
  readonly rule: string;
};

export const DATA_OWNERSHIP_POLICY: readonly DataOwnershipPolicy[] = [
  {
    resource: "public.grimoires",
    kind: "table",
    owner: "learning",
    supportingDomains: [],
    rule: "Learning owns grimoire state and invariants; persistence remains infrastructure.",
  },
  {
    resource: "public.notebooks",
    kind: "table",
    owner: "learning",
    supportingDomains: [],
    rule: "Learning owns notebook hierarchy state.",
  },
  {
    resource: "public.chapters",
    kind: "table",
    owner: "learning",
    supportingDomains: [],
    rule: "Learning owns chapter hierarchy state.",
  },
  {
    resource: "public.pages",
    kind: "table",
    owner: "learning",
    supportingDomains: [],
    rule: "Learning owns page content and ordering state.",
  },
  {
    resource: "public.page_progress",
    kind: "table",
    owner: "learning",
    supportingDomains: [],
    rule: "Learning owns learner progress attached to pages.",
  },
  {
    resource: "public.study_tasks",
    kind: "table",
    owner: "planning",
    supportingDomains: ["learning"],
    rule: "Planning owns task lifecycle; learning may provide learning context through contracts.",
  },
  {
    resource: "public.gamification_profiles",
    kind: "table",
    owner: "gamification",
    supportingDomains: [],
    rule: "Gamification owns XP, streak and recognition state.",
  },
  {
    resource: "public.missions",
    kind: "table",
    owner: "gamification",
    supportingDomains: ["planning"],
    rule: "Gamification owns mission state; task completion can trigger an atomic reward transition.",
  },
  {
    resource: "public.focus_sessions",
    kind: "table",
    owner: "planning",
    supportingDomains: [],
    rule: "Planning owns persisted focus-session state.",
  },
  {
    resource: "public.friend_connections",
    kind: "table",
    owner: "social",
    supportingDomains: [],
    rule: "Social owns relationship state and its lifecycle.",
  },
  {
    resource: "public.classrooms",
    kind: "table",
    owner: "context",
    supportingDomains: ["authorization", "education"],
    rule: "Context owns classroom identity and lifecycle (ADR acessos por vínculo, 06/12/2026); writes only through checked RPCs.",
  },
  {
    resource: "public.classroom_members",
    kind: "table",
    owner: "context",
    supportingDomains: ["authorization"],
    rule: "Context owns classroom membership; a teacher sees members of own classroom, a student sees only own row.",
  },
  {
    resource: "public.mentorship_links",
    kind: "table",
    owner: "social",
    supportingDomains: ["context", "authorization"],
    rule: "Social owns mentor/tutor relationship state; the invited side accepts, either side ends.",
  },
  {
    resource: "public.feedback_responses",
    kind: "table",
    owner: "trust",
    supportingDomains: [],
    rule: "Trust owns user feedback and governance-facing intake records.",
  },
  {
    resource: "public.integration_credentials",
    kind: "table",
    owner: "infrastructure",
    supportingDomains: [],
    rule: "Credentials are integration/security infrastructure, not business-domain state.",
  },
  {
    resource: "public.external_document_sources",
    kind: "table",
    owner: "infrastructure",
    supportingDomains: ["intelligence", "education"],
    rule: "Persisted external-source descriptors belong to the integration boundary; consuming domains receive authorized projections.",
  },
  {
    resource: "public.complete_study_task_with_reward",
    kind: "database-rpc",
    owner: "cross-domain",
    supportingDomains: ["planning", "gamification"],
    rule: "Atomic transition coordinates Planning task completion and Gamification reward invariants without transferring ownership.",
  },
  {
    resource: "public.move_workspace_page",
    kind: "database-rpc",
    owner: "learning",
    supportingDomains: [],
    rule: "The transaction enforces Learning page-ordering invariants.",
  },
  {
    resource: "storage.grimoire-covers",
    kind: "storage-bucket",
    owner: "learning",
    supportingDomains: [],
    rule: "Learning owns the business meaning of grimoire covers; storage is only the persistence mechanism.",
  },
];

export function validateDataOwnershipPolicy(
  policy: readonly DataOwnershipPolicy[] = DATA_OWNERSHIP_POLICY,
): readonly string[] {
  const issues: string[] = [];
  const knownDomains = new Set<CoreDomain>(CORE_DOMAINS);
  const resources = new Set<string>();

  for (const item of policy) {
    if (!item.resource.trim()) {
      issues.push("empty data resource");
    }

    if (resources.has(item.resource)) {
      issues.push(`duplicate data resource: ${item.resource}`);
    }
    resources.add(item.resource);

    if (!DATA_RESOURCE_KINDS.includes(item.kind)) {
      issues.push(`unknown data resource kind: ${item.kind}`);
    }

    if (
      item.owner !== "infrastructure" &&
      item.owner !== "cross-domain" &&
      !knownDomains.has(item.owner)
    ) {
      issues.push(`unknown data owner: ${item.resource} -> ${item.owner}`);
    }

    for (const domain of item.supportingDomains) {
      if (!knownDomains.has(domain)) {
        issues.push(
          `unknown supporting domain: ${item.resource} -> ${domain}`,
        );
      }
      if (domain === item.owner) {
        issues.push(
          `owner duplicated as supporting domain: ${item.resource} -> ${domain}`,
        );
      }
    }

    if (item.owner === "cross-domain" && item.supportingDomains.length < 2) {
      issues.push(
        `cross-domain resource requires multiple supporting domains: ${item.resource}`,
      );
    }

    if (item.owner === "infrastructure" && item.supportingDomains.length === 0) {
      continue;
    }
  }


  return issues;
}
