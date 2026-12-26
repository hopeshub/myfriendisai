// ── Communities that argue about AI ──────────────────────────────────────────
// Shown on /communities. These eleven communities are followed for context and
// never counted in a theme line (the selection rule is in METHODOLOGY 2.4).
// The text says what they are and how big; it doesn't claim they affect the
// companion communities, because nothing here can show that.

import AmbientChart from "./AmbientChart";
import { loadAmbientCohort } from "./themeData";
import { introParagraph, textColor } from "./styles";

export default function AmbientSection() {
  const data = loadAmbientCohort();
  const p = { ...introParagraph, color: textColor.body, marginTop: 12 };
  return (
    <section id="arguing-about-ai" className="mt-20 scroll-mt-8">
      <h2 className="font-display text-[23px] sm:text-[26px] font-semibold text-[#F1F4F8]" style={{ lineHeight: 1.25 }}>
        Communities that argue about AI
      </h2>
      <p className="text-pretty" style={p}>
        Eleven of the communities above exist to argue about AI: eight against
        it, two for it, and r/aiwars, which hosts both sides. I follow them for
        context. Together they went from about 17,000 posts in 2024 to 78,000
        in 2025, and to about 147,000 in the first eleven months of 2026.
      </p>
      <p className="text-pretty" style={p}>
        AI companions rarely come up there. The exception is r/cogsuckers, a
        small community that mocks people attached to chatbots. These are the
        people who argue about AI on Reddit, not a sample of what people in
        general think.
      </p>
      <div style={{ marginTop: 28 }}>
        <AmbientChart top={data.top} stack={data.stack} />
      </div>
    </section>
  );
}
