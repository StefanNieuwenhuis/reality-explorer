import type { Metadata } from "next";

import JourneyCard from "../../components/journeys/JourneyCard";
import PageIntro from "../../components/layout/PageIntro";
import { collection, journeys } from "../../content/journeys";

export const metadata: Metadata = {
  title: "Discover",
  description:
    "Five planned scientific discovery journeys through mathematics, physics, cosmology and philosophy.",
};

export default function DiscoverPage() {
  return (
    <main>
      <PageIntro eyebrow="Discover" title={collection.title}>
        {collection.description}
      </PageIntro>

      <section
        aria-labelledby="journeys-heading"
        className="page-container section-spacing"
      >
        <h2 id="journeys-heading" className="mb-3">
          Discovery journeys
        </h2>

        <p className="mb-10 max-w-3xl text-sm text-muted">
          {journeys.length} journeys are planned. None is
          published yet.
        </p>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {journeys.map((journey) => (
            <JourneyCard key={journey.id} journey={journey} />
          ))}
        </div>
      </section>
    </main>
  );
}
