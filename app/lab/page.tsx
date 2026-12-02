import type { Metadata } from "next";

import ComingSoon from "../../components/layout/ComingSoon";
import PageIntro from "../../components/layout/PageIntro";

export const metadata: Metadata = {
  title: "Lab",
  description:
    "Interactive mathematical experiments for Reality Explorer. Planned, not yet available.",
};

export default function LabPage() {
  return (
    <main>
      <PageIntro eyebrow="Lab" title="Interactive experiments">
        Develop intuition by exploring mathematical models
        and scientific ideas hands-on.
      </PageIntro>

      <ComingSoon heading="Coming soon">
        Five interactive experiments are planned for
        version 1.0. None is available yet.
      </ComingSoon>
    </main>
  );
}
