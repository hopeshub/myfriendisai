import quitting from "../data/quitting.json";

// The one share card, as an object for pages that set their own openGraph
// block: that block replaces the layout's, so the size and alt text that Next
// adds for app/opengraph-image.tsx have to be passed along with the URL.
export const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `My Friend Is AI. People are counting their days clean from AI chatbots. In two Reddit communities for quitting, ${quitting.day_counts.posts.toLocaleString("en-US")} post titles count the days since someone last used a chatbot.`,
};
