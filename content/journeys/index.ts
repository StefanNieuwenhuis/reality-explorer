import type { JourneyMetadata } from "./schema";

export type Discipline =
  | "mathematics"
  | "physics"
  | "cosmology"
  | "philosophy";

export type JourneyStatus =
  | "coming-soon"
  | "published";

export interface JourneySummary {
  id: string;
  number: number;
  slug: string;
  title: string;
  description: string;
  discipline: Discipline;
  topics: string[];
  estimatedMinutes: number;
  experiment: string;
  status: JourneyStatus;
}

export const collection = {
  id: "nature-of-reality",
  title: "The Nature of Reality",
  description:
    "Five interconnected journeys exploring the fundamental nature of mathematics, time, gravity and existence.",
};

export const journeys: JourneySummary[] = [
  {
    id: "journey-001",
    number: 1,
    slug: "mathematics-and-reality",
    title: "Why does mathematics describe the universe so well?",
    description:
      "Discover the extraordinary relationship between abstract mathematical structures and the physical laws that govern our universe.",
    discipline: "mathematics",
    topics: [
      "Symmetry",
      "Gravity",
      "Mathematical realism",
    ],
    estimatedMinutes: 20,
    experiment: "The inverse-square law",
    status: "coming-soon",
  },
  {
    id: "journey-002",
    number: 2,
    slug: "nature-of-time",
    title: "What is time, really?",
    description:
      "Explore relativity, entropy and the possibility that time emerges from deeper physical relationships.",
    discipline: "physics",
    topics: [
      "Relativity",
      "Entropy",
      "Spacetime",
    ],
    estimatedMinutes: 25,
    experiment: "Relativistic time dilation",
    status: "coming-soon",
  },
  {
    id: "journey-003",
    number: 3,
    slug: "inside-black-holes",
    title: "What happens inside a black hole?",
    description:
      "Journey beyond the event horizon in theoretical models and investigate the limits of gravity, quantum mechanics and information.",
    discipline: "cosmology",
    topics: [
      "General relativity",
      "Quantum mechanics",
      "Information",
    ],
    estimatedMinutes: 30,
    experiment: "Black hole properties",
    status: "coming-soon",
  },
  {
    id: "journey-004",
    number: 4,
    slug: "mathematical-universe",
    title: "Could the universe be a mathematical structure?",
    description:
      "Investigate whether mathematics merely describes reality or could constitute its fundamental nature.",
    discipline: "mathematics",
    topics: [
      "Emergence",
      "Computation",
      "Mathematical structures",
    ],
    estimatedMinutes: 25,
    experiment: "Cellular automata",
    status: "coming-soon",
  },
  {
    id: "journey-005",
    number: 5,
    slug: "nature-of-existence",
    title: "Why is there something rather than nothing?",
    description:
      "Explore the boundary between scientific cosmology and philosophy through one of humanity's deepest unanswered questions.",
    discipline: "philosophy",
    topics: [
      "Existence",
      "Quantum vacuum",
      "Metaphysics",
    ],
    estimatedMinutes: 30,
    experiment: "The nothingness thought experiment",
    status: "coming-soon",
  },
];

export type {
  Chapter,
  Citation,
  Equation,
  EquationVariable,
  Journey,
  JourneyMetadata,
  PublicationStatus,
  ScientificStatus,
} from "./schema";

// Compile-time check: journey summaries conform to the schema metadata.
const _journeyMetadata: JourneyMetadata[] = journeys;
void _journeyMetadata;
