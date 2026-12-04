import { ImageResponse } from "next/og";
import { readPublicDoc } from "@/lib/server-firestore";
import { fireImageText } from "@/lib/previews";

// The picture a pasted fire link shows: its three sparks on the site's dark background.
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const info = fireImageText(await readPublicDoc(`requests/${encodeURIComponent(id)}`));
  const sparks = info?.sparks ?? ["Three", "words", "spark"];
  const line = info?.line ?? "Three sparks in. Something for your table out.";
  const footer = info?.footer ?? "";

  // Largest text size at which the three sparks still fit on one row (a rough width estimate);
  // very long ones fall back to two rows at the smallest size.
  const ROW = 1056;
  let size = 76;
  while (size > 48) {
    const width = sparks.reduce((sum, w) => sum + w.length * size * 0.56 + 64 + 6, 0) + 20 * (sparks.length - 1);
    if (width <= ROW) break;
    size -= 4;
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#141210",
          color: "#f2ebdc",
          padding: "64px 72px",
          border: "6px solid #5a4a22",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, letterSpacing: 6, color: "#d4af37" }}>TAVERNFIRE</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
            {sparks.map((s, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  fontSize: size,
                  fontWeight: 700,
                  padding: "10px 32px",
                  border: "3px solid #d4af37",
                  borderRadius: 999,
                  background: "#3a2e12",
                  color: "#e6c35c",
                }}
              >
                {s}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 48, color: "#f2ebdc" }}>{line}</div>
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#b9ae98" }}>{footer}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
