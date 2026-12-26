"use client";

import { useEffect } from "react";
import Link from "next/link";
import { measure, textColor } from "./styles";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    // A <div>, not a <main>: the root layout already wraps this in <main>.
    <div
      className="mx-auto px-4 sm:px-6 py-10 sm:py-14"
      style={{ maxWidth: measure + 48, fontSize: 16, lineHeight: 1.7, color: textColor.body }}
    >
      <h1
        className="font-display text-foreground text-balance text-[28px] sm:text-[34px]"
        style={{ fontWeight: 600, lineHeight: 1.2 }}
      >
        This page didn&rsquo;t load
      </h1>
      <p style={{ marginTop: 16 }}>
        Something went wrong while loading this page. Try again, or go back to the{" "}
        <Link
          href="/"
          className="text-foreground underline underline-offset-2 hover:opacity-80 transition-opacity"
        >
          homepage
        </Link>
        .
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="inline-flex items-center min-h-11 px-4 text-sm rounded-md border border-border text-foreground hover:bg-card transition-colors"
        style={{ marginTop: 20 }}
      >
        Try again
      </button>
    </div>
  );
}
