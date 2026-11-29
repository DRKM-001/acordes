import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type Line = { text: string; muted?: boolean };

/**
 * Shared 1200×630 card: dark charcoal, bounded "a" mark, a kicker (SONG / SET LIST / EVENT),
 * a big title, and up to a few detail lines. Rendered with next/og (Satori) at the edge.
 */
export function ogCard({
  kicker,
  title,
  lines = [],
  mono = [],
}: {
  kicker: string;
  title: string;
  lines?: Line[];
  mono?: string[];
}) {
  const t = title.length > 48 ? title.slice(0, 46) + "…" : title;
  const fontSize = t.length > 30 ? 60 : 76;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#171717",
        color: "#F7F1E5",
        padding: "64px 72px",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: "#F7F1E5",
            color: "#171717",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 48,
            fontWeight: 700,
            fontFamily: "serif",
            lineHeight: 1,
            paddingBottom: 6,
          }}
        >
          a
        </div>
        <div
          style={{
            fontSize: 28,
            letterSpacing: 6,
            color: "#9e947d",
            textTransform: "uppercase",
          }}
        >
          {kicker}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            fontSize,
            fontWeight: 700,
            letterSpacing: -2,
            lineHeight: 1.05,
          }}
        >
          {t}
        </div>
        {lines.map((l, i) => (
          <div
            key={i}
            style={{ fontSize: 34, color: l.muted ? "#9e947d" : "#F7F1E5" }}
          >
            {l.text}
          </div>
        ))}
        {mono.length > 0 && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              marginTop: 8,
              fontFamily: "monospace",
              fontSize: 24,
              color: "#c29950",
            }}
          >
            {mono.slice(0, 4).map((m, i) => (
              <div key={i}>{m}</div>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 26,
          color: "#9e947d",
        }}
      >
        <div>acordes.io</div>
        <div style={{ color: "#c29950" }}>♪</div>
      </div>
    </div>,
    OG_SIZE,
  );
}
