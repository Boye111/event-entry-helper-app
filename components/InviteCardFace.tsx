import { paletteOf, withAlpha, type CardDesign } from "@/lib/cardDesign";

/** CSS font stacks for the card fonts (loaded in app/layout.tsx). */
const FACE: Record<string, { title: string; body: string }> = {
  playfair: { title: "var(--font-playfair), Georgia, serif", body: "var(--font-playfair), Georgia, serif" },
  cormorant: { title: "var(--font-cormorant), Georgia, serif", body: "var(--font-cormorant), Georgia, serif" },
  script: { title: "var(--font-greatvibes), cursive", body: "var(--font-cormorant), Georgia, serif" },
  modern: { title: "var(--font-montserrat), system-ui, sans-serif", body: "var(--font-montserrat), system-ui, sans-serif" },
};

export function cardFaces(font: string) {
  return FACE[font] ?? FACE.playfair;
}

export type CardFaceProps = {
  design: CardDesign;
  kicker: string;
  title: string;
  guestName: string;
  when?: string | null;
  venue?: string | null;
  seats?: number;
  /** An image (QR) for the code area; without one a sample pattern is drawn. */
  qrSrc?: string | null;
  photoSrc?: string | null;
  className?: string;
};

/**
 * The invite card drawn in HTML at any size (it scales with its container width via cqw units).
 * Mirrors lib/cardImage.tsx so previews match the real image. Marked data-ui: it is a product fragment.
 */
export function InviteCardFace(p: CardFaceProps) {
  const d = p.design;
  const pal = paletteOf(d);
  const f = cardFaces(d.font);
  const frame = d.frame === "none" ? "none" : `0.28cqw solid ${withAlpha(pal.accent, 0.6)}`;
  const photo = d.showPhoto ? p.photoSrc : null;
  const paper = `linear-gradient(180deg, ${pal.bg[0]}, ${pal.bg[1]})`; // taste-skill-ignore (the real card's paper)
  return (
    <div
      data-ui
      className={`[container-type:inline-size] ${p.className ?? ""}`}
      style={{ aspectRatio: "1080 / 1350" }}
    >
      <div
        className="flex h-full w-full flex-col"
        style={{ background: paper, color: pal.ink, padding: d.frame === "double" ? "4.4cqw" : "5.5cqw" }}
      >
        <div
          className="flex flex-1"
          style={d.frame === "double" ? { border: `0.2cqw solid ${withAlpha(pal.accent, 0.45)}`, borderRadius: "3.7cqw", padding: "1.1cqw" } : {}}
        >
          <div
            className="flex flex-1 flex-col items-center justify-center text-center"
            style={{ border: frame, borderRadius: "3cqw", padding: "4cqw 4.4cqw" }}
          >
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt=""
                className="mb-[2.4cqw] max-h-[24cqw] max-w-[28cqw] object-contain"
                style={{ border: `0.28cqw solid ${withAlpha(pal.accent, 0.6)}`, borderRadius: "1.5cqw" }}
              />
            )}
            <p style={{ fontFamily: f.body, fontSize: "2.4cqw", letterSpacing: "0.3em", color: pal.muted, textTransform: "uppercase" }}>
              {p.kicker}
            </p>
            <p
              style={{
                fontFamily: f.title,
                fontSize: `${(photo ? 6.3 : 7.6) * (d.font === "script" ? 1.25 : 1)}cqw`,
                lineHeight: 1.1,
                marginTop: "1.5cqw",
                fontWeight: 500,
              }}
            >
              {p.title}
            </p>
            <span style={{ width: "15cqw", height: "0.2cqw", background: pal.accent, margin: "2.4cqw 0" }} />
            <p style={{ fontFamily: f.body, fontSize: "4cqw", fontStyle: "italic" }}>
              {`${d.greeting ? `${d.greeting} ` : ""}${p.guestName || "Guest"},`}
            </p>
            <div style={{ fontFamily: f.body, fontSize: "2.8cqw", color: pal.soft, marginTop: "1.4cqw", lineHeight: 1.35 }}>
              {p.when && <p>{p.when}</p>}
              {p.venue && <p>{p.venue}</p>}
              {d.message && <p style={{ fontStyle: "italic", marginTop: "1.2cqw" }}>{d.message}</p>}
            </div>
            <div style={{ background: "#fff", padding: "1.6cqw", borderRadius: "2.2cqw", marginTop: "2.8cqw" }}>
              {p.qrSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.qrSrc} alt="" style={{ width: photo ? "30cqw" : "36cqw", height: "auto", display: "block" }} />
              ) : (
                <SampleCode size={photo ? "30cqw" : "36cqw"} />
              )}
            </div>
            <p style={{ fontFamily: f.body, fontSize: "2.5cqw", marginTop: "2cqw", color: pal.soft }}>
              Show this QR at the gate · Admits {p.seats ?? 1} {(p.seats ?? 1) === 1 ? "person" : "people"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A QR-like sample pattern (not a real code), so previews never contain a scannable link. */
function SampleCode({ size }: { size: string }) {
  const n = 25;
  const cells: [number, number][] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && rnd() > 0.52) cells.push([x, y]);
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" fill="#1f2937" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#1f2937" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${n} ${n}`} style={{ width: size, height: size, display: "block" }} shapeRendering="crispEdges" aria-hidden>
      {cells.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill="#1f2937" />
      ))}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
    </svg>
  );
}
