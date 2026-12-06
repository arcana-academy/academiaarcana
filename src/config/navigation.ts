import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Brain,
  BookOpen,
  CalendarDays,
  Flame,
  GraduationCap,
  LayoutDashboard,
  Library,
  School,
  Settings,
  Sparkles,
  Target,
  Trophy,
  UserCircle,
  Users,
} from "lucide-react";

export type AuthenticatedRouteHref =
  | "/academia"
  | "/grimorios"
  | "/santuario"
  | "/workspace"
  | "/pratica"
  | "/cronograma"
  | "/missoes"
  | "/foco"
  | "/streak"
  | "/estatisticas"
  | "/conquistas"
  | "/amigos"
  | "/turmas"
  | "/perfil"
  | "/personalizar"
  | "/configuracoes";

/**
 * Sidebar sections. "estudo" is always visible; "progresso" and "conta" (account and community) fold
 * so every destination fits on a laptop screen without a hidden scroll.
 */
export type NavigationGroupId = "estudo" | "progresso" | "conta";

export type NavigationItem = {
  href: AuthenticatedRouteHref;
  label: string;
  description: string;
  icon: LucideIcon;
  group: NavigationGroupId;
};

export type NavigationGroup = {
  id: NavigationGroupId;
  label: string;
  /** Folded sections open on their own when they hold the current page. */
  collapsible: boolean;
};

export const navigationGroups: ReadonlyArray<NavigationGroup> = [
  { id: "estudo", label: "Estudo", collapsible: false },
  { id: "progresso", label: "Progresso", collapsible: true },
  { id: "conta", label: "Conta", collapsible: true },
];

export const navigationItems: ReadonlyArray<NavigationItem> = [
  {
    href: "/santuario",
    label: "Santuário",
    description: "Seu centro de jornada",
    icon: LayoutDashboard,
    group: "estudo",
  },
  {
    href: "/academia",
    label: "Academia",
    description: "Aprendizagem",
    icon: GraduationCap,
    group: "estudo",
  },
  {
    href: "/grimorios",
    label: "Grimórios",
    description: "Biblioteca de estudos",
    icon: Library,
    group: "estudo",
  },
  {
    href: "/workspace",
    label: "Workspace",
    description: "Escrita e organização",
    icon: BookOpen,
    group: "estudo",
  },
  {
    href: "/cronograma",
    label: "Cronograma",
    description: "Planejamento",
    icon: CalendarDays,
    group: "estudo",
  },
  {
    href: "/pratica",
    label: "Prática",
    description: "Recuperação e revisão",
    icon: Brain,
    group: "estudo",
  },
  {
    href: "/missoes",
    label: "Missões",
    description: "Objetivos de estudo",
    icon: Target,
    group: "estudo",
  },
  {
    href: "/foco",
    label: "Foco",
    description: "Sessões de concentração",
    icon: Target,
    group: "estudo",
  },
  {
    href: "/streak",
    label: "Streak",
    description: "Continuidade de estudo",
    icon: Flame,
    group: "progresso",
  },
  {
    href: "/estatisticas",
    label: "Estatísticas",
    description: "Seu progresso",
    icon: BarChart3,
    group: "progresso",
  },
  {
    href: "/conquistas",
    label: "Conquistas",
    description: "Marcos alcançados",
    icon: Trophy,
    group: "progresso",
  },
  {
    href: "/amigos",
    label: "Amigos",
    description: "Conexões de estudo",
    icon: Users,
    group: "conta",
  },
  {
    href: "/turmas",
    label: "Turmas",
    description: "Ensinar e estudar em grupo",
    icon: School,
    group: "conta",
  },
  {
    href: "/perfil",
    label: "Perfil",
    description: "Sua identidade",
    icon: UserCircle,
    group: "conta",
  },
  {
    href: "/personalizar",
    label: "Personalizar",
    description: "Seu ambiente",
    icon: Sparkles,
    group: "conta",
  },
  {
    href: "/configuracoes",
    label: "Configurações",
    description: "Preferências da conta",
    icon: Settings,
    group: "conta",
  },
];
