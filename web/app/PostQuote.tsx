import type { Quote } from "./quotes";
import { textColor } from "./styles";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** One quoted post: its title, its words, and a link to the original. Never
 *  clamped to a number of lines, so a quote can't be cut without a mark. */
export default function PostQuote({ quote }: { quote: Quote }) {
  const { id, subreddit, title, text, date, score, note } = quote;
  const when = `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;
  const titleIsQuote = text.length === 0;
  return (
    <figure
      style={{
        margin: 0,
        backgroundColor: "#15171E",
        border: "1px solid #2A2D3A",
        borderRadius: 8,
        padding: "16px 18px 12px",
      }}
    >
      {!titleIsQuote && (
        <div
          className="text-[14px] md:text-[13px]"
          style={{ fontWeight: 600, color: textColor.lead, lineHeight: 1.45, overflowWrap: "anywhere" }}
        >
          {title}
        </div>
      )}
      <blockquote
        className="font-display"
        style={{ margin: titleIsQuote ? 0 : "8px 0 0", fontSize: 17, lineHeight: 1.6, color: textColor.heading }}
      >
        {(titleIsQuote ? [title] : text).map((p, i, all) => (
          <p key={i} style={{ marginTop: i ? 10 : 0 }}>
            &ldquo;{p}{i === all.length - 1 && <>&rdquo;</>}
          </p>
        ))}
      </blockquote>
      <figcaption className="text-[14px] md:text-[12px]" style={{ color: textColor.caption, marginTop: 6 }}>
        <a
          href={`https://www.reddit.com/r/${subreddit}/comments/${id}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center min-h-11 md:min-h-7 underline underline-offset-2 hover:text-[#C8D0DC]"
        >
          {titleIsQuote ? "Post title, " : ""}r/{subreddit}, {when}
        </a>
        <span> · score {score.toLocaleString("en-US")}</span>
        {note && <span style={{ display: "block", paddingBottom: 4 }}>{note}</span>}
      </figcaption>
    </figure>
  );
}
