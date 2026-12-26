import RecoveryChart from "./RecoveryChart";
import type { RecoveryVolumePoint } from "./themeData";
import { measure } from "./styles";

/** The two quitting communities, by month, with what the two marks are. */
export default function RecoverySection({ data }: { data: RecoveryVolumePoint[] }) {
  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "#F1F4F8", marginBottom: 6 }}>
        Monthly posts in the two larger communities for quitting
      </div>
      <RecoveryChart data={data} />
      <ol
        className="text-[14px] md:text-[13px]"
        style={{ color: "#9AA7B8", margin: "8px 0 0", padding: 0, listStyleType: "none", lineHeight: 1.6, maxWidth: measure }}
      >
        <li>
          <span style={{ color: "#D4A862", fontWeight: 600 }}>1</span> A lawsuit
          over a teenager&rsquo;s death is filed against Character.AI, October
          2024, after posting had already picked up. The company agreed to
          settle in January 2026.
        </li>
        <li>
          <span style={{ color: "#D4A862", fontWeight: 600 }}>2</span> The
          company says under-18s will lose open-ended chat, October 2025.
        </li>
      </ol>
    </div>
  );
}

/** Where to find a person to talk to. Plain text on purpose: no box, no icon. */
export function HelpLine({ where = "In r/Character_AI_Recovery and r/ChatbotAddiction" }: { where?: string }) {
  return (
    <p style={{ fontSize: 16, color: "#C8D0DC", lineHeight: 1.7, maxWidth: measure }}>
      If this is about you, or someone you&rsquo;re worried about,{" "}
      <a
        href="https://findahelpline.com"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block py-2.5 -my-2.5 underline underline-offset-2 hover:text-[#F8FAFC]"
      >
        findahelpline.com
      </a>{" "}
      lists free helplines by country. {where}, people help each other cut back.
    </p>
  );
}
