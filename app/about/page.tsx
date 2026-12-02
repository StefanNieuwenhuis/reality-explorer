import type { Metadata } from "next";

import PageIntro from "../../components/layout/PageIntro";

export const metadata: Metadata = {
  title: "About",
  description:
    "The mission, vision and operating philosophy of Reality Explorer.",
};

const sections = [
  {
    id: "mission",
    heading: "Mission",
    body: "Make humanity more curious, knowledgeable and better equipped to understand reality.",
  },
  {
    id: "vision",
    heading: "Vision",
    body: "A global interactive platform combining scientific discovery journeys, mathematical simulations, interconnected knowledge and autonomous AI research.",
  },
  {
    id: "philosophy",
    heading: "Operating philosophy",
    body: "Hobby first. Audience second. Business third.",
  },
  {
    id: "audience",
    heading: "Who it is for",
    body: "Intellectually curious people worldwide.",
  },
];

export default function AboutPage() {
  return (
    <main>
      <PageIntro
        eyebrow="About"
        title="Understand how everything connects."
      >
        Reality Explorer explores mathematics, fundamental
        physics, cosmology and philosophy.
      </PageIntro>

      <div className="page-container section-spacing grid gap-6 md:grid-cols-2">
        {sections.map((section) => (
          <section
            key={section.id}
            aria-labelledby={`${section.id}-heading`}
            className="rounded-2xl border border-border bg-surface p-8"
          >
            <h2 id={`${section.id}-heading`}>
              {section.heading}
            </h2>

            <p className="mt-4 text-muted">{section.body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
