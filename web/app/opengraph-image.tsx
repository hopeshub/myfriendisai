import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import quitting from "../data/quitting.json";
import { SHARE_IMAGE } from "./shareImage";
import { textColor } from "./styles";
import { THEMES } from "./themes";

// The card people see when a link is shared. Drawn once, at build time.

export const alt = SHARE_IMAGE.alt;
export const size = { width: SHARE_IMAGE.width, height: SHARE_IMAGE.height };
export const contentType = "image/png";

const ADDICTION = THEMES.find((t) => t.id === "addiction")!.color;

// The image renderer can't read the site's woff2 files. These are the same
// fonts, unpacked to TrueType (Inter at its regular weight).
const font = (file: string) => readFile(join(process.cwd(), "app", "fonts", file));

export default async function Image() {
  const [regular, semibold, inter] = await Promise.all([
    font("newsreader-latin-400-normal.ttf"),
    font("newsreader-latin-600-normal.ttf"),
    font("inter-latin-400-normal.ttf"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px 52px",
          backgroundColor: "#0F1117",
          fontFamily: "Inter",
          color: textColor.lead,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: 40 }}>
            <span>My Friend Is</span>
            <span style={{ marginLeft: 10, fontWeight: 600, color: textColor.title }}>AI</span>
          </div>
          <span style={{ fontSize: 26 }}>myfriendisai.com</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 28 }}>Reddit · two communities for quitting</span>
          <span
            style={{
              marginTop: 14,
              fontFamily: "Newsreader",
              fontWeight: 600,
              fontSize: 84,
              lineHeight: 1.08,
              letterSpacing: "-0.01em",
              color: textColor.title,
            }}
          >
            People are counting their days clean from AI chatbots
          </span>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            borderTop: "2px solid #2A2D3A",
            paddingTop: 26,
          }}
        >
          <span
            style={{
              fontFamily: "Newsreader",
              fontWeight: 600,
              fontSize: 124,
              lineHeight: 1,
              color: ADDICTION,
            }}
          >
            {quitting.day_counts.posts.toLocaleString("en-US")}
          </span>
          <span style={{ marginLeft: 32, width: 620, fontSize: 34, lineHeight: 1.35, color: textColor.body }}>
            post titles count the days since someone last used a chatbot
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Newsreader", data: regular, weight: 400, style: "normal" },
        { name: "Newsreader", data: semibold, weight: 600, style: "normal" },
        { name: "Inter", data: inter, weight: 400, style: "normal" },
      ],
    },
  );
}
