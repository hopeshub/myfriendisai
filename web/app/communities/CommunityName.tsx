import { Fragment } from "react";

/** A community's name, with places to break it on a narrow screen: after an
 *  underscore and between words run together, never inside a word. */
export default function CommunityName({ name }: { name: string }) {
  const parts = name
    .replace(/_/g, "_ ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/(GPT|AI)([a-z])/g, "$1 $2")
    .split(" ");
  return (
    <>
      r/
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          {part}
        </Fragment>
      ))}
    </>
  );
}
