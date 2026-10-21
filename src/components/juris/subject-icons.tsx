"use client";

/** Subject → icon mapping for the JURIS catalog. */

import {
  Landmark,
  FileText,
  Gavel,
  Scale,
  Brain,
  Heart,
  Home,
  Building2,
  TreePine,
  Globe,
  Users,
  ScrollText,
  Shield,
  FileSearch,
  TrendingUp,
  Vote,
  Users2,
  PenLine,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export const SUBJECT_ICONS: Record<string, LucideIcon> = {
  constitutional: Landmark,
  contract: FileText,
  criminal: Gavel,
  torts: Scale,
  jurisprudence: Brain,
  family: Heart,
  property: Home,
  administrative: ScrollText,
  company: Building2,
  environmental: TreePine,
  intl: Globe,
  labour: Users,
  "civil-procedure": FileSearch,
  "criminal-procedure": Shield,
  evidence: FileSearch,
  economics: TrendingUp,
  "political-science": Vote,
  sociology: Users2,
  research: PenLine,
  general: Sparkles,
};

export function subjectIcon(id: string): LucideIcon {
  return SUBJECT_ICONS[id] ?? Sparkles;
}
