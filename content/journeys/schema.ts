import type { JourneySummary } from "./index";

/**
 * Evidence classification, docs/SCIENTIFIC_STANDARDS.md §4.
 * E1 empirically supported; E2 established theoretical result;
 * E3 theoretical prediction; E4 active research;
 * E5 speculative hypothesis; E6 philosophical interpretation.
 */
export type ScientificStatus =
  | "E1"
  | "E2"
  | "E3"
  | "E4"
  | "E5"
  | "E6";

export type PublicationStatus =
  | "peer-reviewed"
  | "preprint"
  | "other";

/** Citation record, docs/SCIENTIFIC_STANDARDS.md §6. */
export interface Citation {
  id: string;
  /** Author(s) or responsible institution. */
  authors: string[];
  title: string;
  /** ISO 8601 publication date (year or full date). */
  publicationDate?: string;
  /** DOI or other persistent identifier. */
  identifier?: string;
  /** Original source URL. */
  url?: string;
  /** Relevant page, section or passage. */
  locator?: string;
  publicationStatus: PublicationStatus;
  /** ISO 8601 date the source was accessed. */
  accessedDate?: string;
  /** True only once the source was checked to support the claim. */
  verified: boolean;
}

export interface EquationVariable {
  symbol: string;
  description: string;
  /** SI unit unless another convention is required; "1" if dimensionless. */
  unit: string;
}

/** Equation record, docs/SCIENTIFIC_STANDARDS.md §7. */
export interface Equation {
  id: string;
  /** LaTeX source. */
  expression: string;
  variables: EquationVariable[];
  assumptions: string[];
  /** Domain of validity. */
  domain: string;
  /** Physical or mathematical meaning. */
  meaning: string;
  precision: "exact" | "approximation";
  /** Ids of Citation records supporting the equation. */
  citationIds: string[];
  status: ScientificStatus;
}

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  status: ScientificStatus;
  equations: Equation[];
  citations: Citation[];
}

export interface Journey extends JourneySummary {
  chapters: Chapter[];
}

/** Journey metadata: every Journey field except its chapters. */
export type JourneyMetadata = Omit<Journey, "chapters">;
