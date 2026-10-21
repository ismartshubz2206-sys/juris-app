/**
 * JURIS subject catalog.
 *
 * These are study categories offered to the student — example selections for
 * Indian law programmes, not an assumption about any particular syllabus.
 * The student chooses what is actually relevant to her.
 */

export interface SubjectDef {
  id: string;
  name: string;
  short: string;
  blurb: string;
  suggestions: string[];
}

export const SUBJECTS: SubjectDef[] = [
  {
    id: "constitutional",
    name: "Constitutional Law",
    short: "Constitutional",
    blurb: "The Constitution of India, fundamental rights, constitutional remedies and the judiciary.",
    suggestions: [
      "Explain the Basic Structure doctrine simply",
      "Why is Article 21 considered so important?",
      "What is judicial review, in simple terms?",
    ],
  },
  {
    id: "contract",
    name: "Contract Law",
    short: "Contract",
    blurb: "Formation, performance and enforcement of agreements under the Indian Contract Act.",
    suggestions: [
      "What makes an agreement a valid contract?",
      "Explain consideration with an everyday example",
      "What remedies exist when a contract is breached?",
    ],
  },
  {
    id: "criminal",
    name: "Criminal Law",
    short: "Criminal",
    blurb: "Offences, defences and principles of punishment — IPC 1860 and BNS 2023 frameworks.",
    suggestions: [
      "Explain mens rea and actus reus simply",
      "Difference between murder and culpable homicide?",
      "Which criminal law framework applies to my syllabus — IPC or BNS?",
    ],
  },
  {
    id: "torts",
    name: "Law of Torts",
    short: "Torts",
    blurb: "Civil wrongs — negligence, nuisance, strict and vicarious liability.",
    suggestions: [
      "What is negligence, in simple terms?",
      "Explain the neighbour principle",
      "What is vicarious liability?",
    ],
  },
  {
    id: "jurisprudence",
    name: "Jurisprudence",
    short: "Jurisprudence",
    blurb: "Legal theory — schools of thought, concepts and the philosophy of law.",
    suggestions: [
      "What is jurisprudence, really?",
      "Positivism vs natural law — explained simply",
      "What does ratio decidendi actually mean?",
    ],
  },
  {
    id: "family",
    name: "Family Law",
    short: "Family",
    blurb: "Marriage, divorce, maintenance and succession across personal laws.",
    suggestions: [
      "What are the grounds for divorce under Hindu law?",
      "Explain succession basics, simply",
      "What is the difference between void and voidable marriage?",
    ],
  },
  {
    id: "property",
    name: "Property Law",
    short: "Property",
    blurb: "Ownership, transfer of property, easements and tenancy.",
    suggestions: [
      "Explain the doctrine of easements simply",
      "What is the difference between freehold and leasehold?",
      "How is property legally transferred in India?",
    ],
  },
  {
    id: "administrative",
    name: "Administrative Law",
    short: "Administrative",
    blurb: "Administrative agencies, delegated legislation and judicial review.",
    suggestions: [
      "What is judicial review of administrative action?",
      "Explain the principles of natural justice simply",
      "What is delegated legislation?",
    ],
  },
  {
    id: "company",
    name: "Company Law",
    short: "Company",
    blurb: "Companies, incorporation, directors' duties and corporate governance.",
    suggestions: [
      "What separates a company from a partnership?",
      "What are a director's basic duties?",
      "Explain the doctrine of lifting the corporate veil",
    ],
  },
  {
    id: "environmental",
    name: "Environmental Law",
    short: "Environmental",
    blurb: "Environmental protection, regulation and key principles in India.",
    suggestions: [
      "What are the key principles of environmental law in India?",
      "Explain the polluter pays principle",
      "Which constitutional provisions support environmental protection?",
    ],
  },
  {
    id: "intl",
    name: "Public International Law",
    short: "Intl. Law",
    blurb: "Treaties, statehood, international organisations and state responsibility.",
    suggestions: [
      "What are the sources of international law?",
      "How are treaties actually enforced?",
      "What is state sovereignty, simply?",
    ],
  },
  {
    id: "labour",
    name: "Labour Law",
    short: "Labour",
    blurb: "Industrial relations, workplace rights and social security legislation.",
    suggestions: [
      "What are the main rights of workers in India?",
      "What is collective bargaining?",
      "Explain the concept of a strike and its legality",
    ],
  },
  {
    id: "civil-procedure",
    name: "Civil Procedure",
    short: "CPC",
    blurb: "The Code of Civil Procedure — jurisdiction, pleadings, decrees and appeals.",
    suggestions: [
      "How does a civil suit begin?",
      "What is res judicata, explained simply?",
      "What is the difference between decree and order?",
    ],
  },
  {
    id: "criminal-procedure",
    name: "Criminal Procedure",
    short: "CrPC / BNSS",
    blurb: "Investigation, bail and trial process — CrPC 1973 and BNSS 2023 frameworks.",
    suggestions: [
      "What happens after an FIR is filed?",
      "Explain bail basics, simply",
      "How does a criminal trial proceed, stage by stage?",
    ],
  },
  {
    id: "evidence",
    name: "Law of Evidence",
    short: "Evidence",
    blurb: "Admissibility, relevance, burden of proof — Evidence Act 1872 and BSA 2023.",
    suggestions: [
      "What is the burden of proof?",
      "What makes evidence admissible?",
      "Explain hearsay and its exceptions, simply",
    ],
  },
  {
    id: "economics",
    name: "Economics",
    short: "Economics",
    blurb: "Micro and macroeconomics fundamentals for law and social science students.",
    suggestions: [
      "Explain demand and supply simply",
      "What is GDP and why does it matter?",
      "What is inflation, in everyday terms?",
    ],
  },
  {
    id: "political-science",
    name: "Political Science",
    short: "Pol. Science",
    blurb: "Political theory, institutions, ideologies and the state.",
    suggestions: [
      "Difference between state and government?",
      "Explain separation of powers",
      "What is political socialisation?",
    ],
  },
  {
    id: "sociology",
    name: "Sociology",
    short: "Sociology",
    blurb: "Society, social institutions, change and the relationship of law and society.",
    suggestions: [
      "How do law and society influence each other?",
      "What is social change, sociologically?",
      "Explain the concept of social control",
    ],
  },
  {
    id: "research",
    name: "Legal Research & Writing",
    short: "Research",
    blurb: "Research methods, citation, legal writing and argumentation.",
    suggestions: [
      "How do I find a relevant case online?",
      "How should I structure a legal essay?",
      "What makes a good case brief?",
    ],
  },
  {
    id: "general",
    name: "General / Other Subjects",
    short: "General",
    blurb: "Ask anything — study help across any subject, at your own pace.",
    suggestions: [
      "I'm feeling overwhelmed with my syllabus — where do I start?",
      "Give me a simple explanation of any legal word I say",
      "Help me plan a focused study session",
    ],
  },
];

export const SUBJECT_MAP: Record<string, SubjectDef> = Object.fromEntries(
  SUBJECTS.map((s) => [s.id, s])
);

export function subjectName(id?: string | null): string {
  if (!id) return "General";
  return SUBJECT_MAP[id]?.name ?? "General";
}

/** Teaching modes offered by the tutor. */
export const TUTOR_MODES = [
  { id: "chat", name: "Ask & Discuss", hint: "Free-flowing conversation with your tutor" },
  { id: "explain", name: "Explain Simply", hint: "First-time friendly, everyday language" },
  { id: "deep", name: "Deep Learning", hint: "Detailed, academic and thorough" },
  { id: "exam", name: "Exam Answer", hint: "Structured answers by marks" },
  { id: "case", name: "Case Law Explainer", hint: "Facts, issues, ratio, significance" },
  { id: "revision", name: "Quick Revision", hint: "Concise summaries and key points" },
] as const;

export type TutorModeId = (typeof TUTOR_MODES)[number]["id"];

export const EXAM_MARKS = [2, 5, 10, 15] as const;
