import Hero from "../components/journeys/Hero";
import JourneyCard from "../components/journeys/JourneyCard";
import {
  collection,
  journeys,
} from "../content/journeys";

const approach = [
  {
    number: "01",
    title: "Discover",
    symbol: "?",
    description:
      "Begin with a fundamental question and explore the scientific ideas, historical discoveries and mathematical principles behind it.",
  },
  {
    number: "02",
    title: "Experiment",
    symbol: "∆",
    description:
      "Develop intuition through interactive mathematical models and scientific experiments that make abstract ideas tangible.",
  },
  {
    number: "03",
    title: "Connect",
    symbol: "↔",
    description:
      "Explore relationships between concepts, disciplines and discoveries to understand how seemingly unrelated ideas fit together.",
  },
  {
    number: "04",
    title: "Question",
    symbol: "∞",
    description:
      "Investigate competing explanations, challenge assumptions and discover where established knowledge ends and open questions begin.",
  },
];

export default function Home() {
  return (
    <main>
      <Hero />

      {/* Discovery journeys */}
      <section
        id="journeys"
        aria-labelledby="journeys-heading"
        className="page-container section-spacing scroll-mt-8"
      >
        <div className="mb-10 max-w-3xl">
          <p className="mb-4 text-xs font-medium uppercase tracking-widest text-accent">
            Collection 01
          </p>

          <h2 id="journeys-heading">
            {collection.title}
          </h2>

          <p className="mt-4 text-lg text-muted">
            {collection.description}
          </p>

          <p className="mt-4 text-sm text-muted">
            {journeys.length} planned discovery journeys.
            Each will combine scientific explanations,
            mathematical reasoning and an interactive
            experiment.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {journeys.map((journey) => (
            <JourneyCard
              key={journey.id}
              journey={journey}
            />
          ))}
        </div>
      </section>

      {/* Discovery methodology */}
      <section
        id="our-approach"
        aria-labelledby="approach-heading"
        className="scroll-mt-8 border-y border-border bg-surface"
      >
        <div className="page-container section-spacing">
          <div className="mb-10 max-w-3xl">
            <p className="mb-4 text-xs font-medium uppercase tracking-widest text-accent">
              Our approach
            </p>

            <h2 id="approach-heading">
              More than finding answers.
            </h2>

            <p className="mt-4 text-lg text-muted">
              Understanding begins with curiosity.
              Reality Explorer is designed to help you
              investigate ideas, develop intuition and
              discover meaningful connections.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {approach.map((item) => (
              <article
                key={item.number}
                className="rounded-xl border border-border bg-background p-6"
              >
                <div className="mb-6 flex items-center justify-between">
                  <span className="font-mono text-xs text-muted">
                    {item.number}
                  </span>

                  <span
                    aria-hidden="true"
                    className="font-mono text-3xl text-accent"
                  >
                    {item.symbol}
                  </span>
                </div>

                <h3>{item.title}</h3>

                <p className="mt-4 text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Scientific principles */}
      <section
        aria-labelledby="principles-heading"
        className="page-container section-spacing"
      >
        <div className="rounded-2xl border border-border bg-surface p-8 md:p-12">
          <p className="mb-4 text-xs font-medium uppercase tracking-widest text-accent">
            Our scientific commitment
          </p>

          <h2
            id="principles-heading"
            className="max-w-3xl"
          >
            Make complex ideas intuitive without
            sacrificing scientific accuracy.
          </h2>

          <p className="mt-6 max-w-3xl text-muted">
            Our discovery journeys will distinguish
            established scientific knowledge from
            theoretical predictions, speculative
            hypotheses and philosophical interpretations.
            Scientific claims will be supported by sources,
            mathematical assumptions will be explicit,
            and AI-assisted research will require human
            editorial approval before publication.
          </p>

          <div className="mt-8 grid gap-6 border-t border-border pt-8 sm:grid-cols-3">
            <div>
              <p className="font-semibold text-accent">
                Curiosity
              </p>
              <p className="mt-2 text-sm text-muted">
                Drives discovery.
              </p>
            </div>

            <div>
              <p className="font-semibold text-physics">
                Evidence
              </p>
              <p className="mt-2 text-sm text-muted">
                Guides understanding.
              </p>
            </div>

            <div>
              <p className="font-semibold text-cosmology">
                Uncertainty
              </p>
              <p className="mt-2 text-sm text-muted">
                Invites further exploration.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
