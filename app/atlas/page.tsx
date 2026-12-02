import type { Metadata } from "next";

import ComingSoon from "../../components/layout/ComingSoon";
import PageIntro from "../../components/layout/PageIntro";

export const metadata: Metadata = {
  title: "Atlas",
  description:
    "A knowledge graph connecting scientific concepts. Planned, not yet available.",
};

export default function AtlasPage() {
  return (
    <main>
      <PageIntro eyebrow="Atlas" title="Knowledge graph">
        Explore how concepts across mathematics, physics,
        cosmology and philosophy connect.
      </PageIntro>

      <ComingSoon heading="Coming soon">
        A knowledge graph of at least 30 concepts is
        planned for version 1.0. It is not available yet.
      </ComingSoon>
    </main>
  );
}
