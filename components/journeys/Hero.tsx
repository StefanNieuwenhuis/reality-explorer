import { journeys } from "../../content/journeys";

export default function Hero() {
  const disciplineCount = new Set(
    journeys.map((journey) => journey.discipline),
  ).size;

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(129,140,248,0.12),transparent_65%)]"
      />

      <div className="page-container relative py-16 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-[3fr_2fr]">
          <div>
            <p className="mb-6 text-xs font-medium uppercase tracking-widest text-accent sm:text-sm">
              A digital playground for human curiosity
            </p>

            <h1
              id="hero-heading"
              className="display-heading max-w-3xl"
            >
              Understand how everything{" "}
              <span className="text-accent">
                connects.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
              Explore the deepest questions in mathematics,
              physics, cosmology and philosophy through
              scientific discovery journeys and interactive
              experiments.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#journeys"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-background hover:bg-accent-hover"
              >
                Explore the journeys
                <span aria-hidden="true" className="ml-2">
                  ↓
                </span>
              </a>

              <a
                href="#our-approach"
                className="inline-flex min-h-12 items-center justify-center rounded-lg border border-border px-6 py-3 text-sm font-medium text-foreground hover:bg-surface"
              >
                Our approach
              </a>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="mx-auto w-full max-w-md"
          >
            <svg
              viewBox="0 0 400 400"
              className="h-auto w-full"
              fill="none"
            >
              {Array.from({ length: 60 }, (_, i) => (
                <circle
                  key={i}
                  cx={(i * 137.53) % 400}
                  cy={(i * 73.91) % 400}
                  r={i % 7 === 0 ? 1.5 : 0.7}
                  fill="var(--muted)"
                  opacity="0.35"
                />
              ))}

              {[45, 80, 115, 150].map((radius) => (
                <circle
                  key={radius}
                  cx="200"
                  cy="200"
                  r={radius}
                  stroke="var(--accent)"
                  strokeOpacity="0.15"
                />
              ))}

              {[-60, 0, 60].map((angle) => (
                <ellipse
                  key={angle}
                  cx="200"
                  cy="200"
                  rx="160"
                  ry="65"
                  transform={`rotate(${angle} 200 200)`}
                  stroke="var(--accent)"
                  strokeWidth="1.5"
                  strokeOpacity="0.55"
                />
              ))}

              <circle
                cx="200"
                cy="200"
                r="35"
                fill="var(--accent)"
                opacity="0.08"
              />

              <circle
                cx="200"
                cy="200"
                r="20"
                fill="var(--accent)"
                opacity="0.18"
              />

              <circle
                cx="200"
                cy="200"
                r="7"
                fill="var(--accent-hover)"
              />

              <circle
                cx="360"
                cy="200"
                r="5"
                fill="var(--physics)"
              />

              <circle
                cx="280"
                cy="61.4"
                r="5"
                fill="var(--cosmology)"
              />

              <circle
                cx="120"
                cy="338.6"
                r="5"
                fill="var(--mathematics)"
              />

              <circle
                cx="40"
                cy="200"
                r="4"
                fill="var(--philosophy)"
              />
            </svg>
          </div>
        </div>

        <dl className="mt-12 grid grid-cols-3 gap-4 border-t border-border pt-8 sm:gap-8">
          <div>
            <dt className="text-xs text-muted sm:text-sm">
              Planned journeys
            </dt>
            <dd className="mt-2 text-3xl font-semibold text-accent">
              {journeys.length}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted sm:text-sm">
              Planned experiments
            </dt>
            <dd className="mt-2 text-3xl font-semibold text-accent">
              {journeys.length}
            </dd>
          </div>

          <div>
            <dt className="text-xs text-muted sm:text-sm">
              Disciplines
            </dt>
            <dd className="mt-2 text-3xl font-semibold text-accent">
              {disciplineCount}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
