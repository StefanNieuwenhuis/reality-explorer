import Link from "next/link";
import type {
  Discipline,
  JourneySummary,
} from "../../content/journeys";

const disciplineStyles: Record<
  Discipline,
  { label: string; color: string; symbol: string }
> = {
  mathematics: {
    label: "Mathematics",
    color: "text-mathematics",
    symbol: "∑",
  },
  physics: {
    label: "Physics",
    color: "text-physics",
    symbol: "λ",
  },
  cosmology: {
    label: "Cosmology",
    color: "text-cosmology",
    symbol: "◎",
  },
  philosophy: {
    label: "Philosophy",
    color: "text-philosophy",
    symbol: "∞",
  },
};

interface JourneyCardProps {
  journey: JourneySummary;
}

export default function JourneyCard({
  journey,
}: JourneyCardProps) {
  const discipline = disciplineStyles[journey.discipline];
  const isPublished = journey.status === "published";

  const journeyNumber = String(journey.number).padStart(
    2,
    "0",
  );

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <p
          className={`text-xs font-medium uppercase tracking-widest ${discipline.color}`}
        >
          Journey {journeyNumber} · {discipline.label}
        </p>

        <span
          aria-hidden="true"
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-elevated font-mono text-2xl ${discipline.color}`}
        >
          {discipline.symbol}
        </span>
      </div>

      <h3 className="text-foreground">
        {journey.title}
      </h3>

      <p className="mt-4 text-sm leading-relaxed text-muted">
        {journey.description}
      </p>

      <ul
        aria-label="Related topics"
        className="mt-5 flex flex-wrap gap-2"
      >
        {journey.topics.map((topic) => (
          <li
            key={topic}
            className="rounded-full bg-elevated px-3 py-1 text-xs text-muted"
          >
            {topic}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-6">
        <div className="border-t border-border pt-5">
          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted">
            Interactive experiment
          </p>

          <p className={`text-sm font-medium ${discipline.color}`}>
            {journey.experiment}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-muted">
            {journey.estimatedMinutes} min · Estimated
          </span>

          {isPublished ? (
            <Link
              href={`/discover/${journey.slug}`}
              className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-background hover:bg-accent-hover"
              aria-label={`Begin journey: ${journey.title}`}
            >
              Begin journey →
            </Link>
          ) : (
            <span className="rounded-full border border-border px-3 py-1.5 text-xs text-muted">
              Coming soon
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
