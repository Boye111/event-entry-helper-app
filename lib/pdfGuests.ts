/**
 * Reads a guest list out of a PDF, in the browser (client only). A PDF has no rows or columns inside, only
 * words placed at positions on the page, so this is best effort:
 *  1. words on the same height become one line;
 *  2. if a line has a "name" heading, the headings set the columns and every later word goes to the column
 *     whose heading starts nearest to its left;
 *  3. no headings: each line is one guest; a phone number or email on the line is picked out, the rest is the name.
 * The organiser always sees a preview (and can remove wrong rows) before anything is saved.
 * Scanned PDFs / photos contain no text at all: those return { error }.
 */
type Item = { str: string; x: number; y: number; w: number };
type Line = { y: number; items: Item[] };

const HEADINGS: Record<string, string> = {
  name: "name", names: "name", full_name: "name", guest: "name", guests: "name", guest_name: "name",
  phone: "phone", phone_number: "phone", whatsapp: "phone", mobile: "phone", tel: "phone", telephone: "phone",
  email: "email", e_mail: "email", email_address: "email",
  seats: "seats", people: "seats", admits: "seats", no_of_people: "seats", pax: "seats",
  side: "side", group: "side", category: "side",
  table: "table_no", table_no: "table_no", table_number: "table_no",
};
const norm = (h: string) => h.trim().toLowerCase().replace(/[.:#]/g, "").replace(/[\s-]+/g, "_");
const PHONE_RE = /(\+?\d[\d\s-]{8,16}\d)/;
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
// Lines that are clearly not guests: page numbers, totals, a bare row number.
const JUNK_RE = /^(page\s*\d+(\s*(of|\/)\s*\d+)?|\d+|total.*|s\/?n|no\.?)$/i;

export async function readPdfGuests(file: File): Promise<{ records: Record<string, unknown>[]; headers: string[] } | { error: string }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // The bundler turns this into the worker file's served address (already set = a test running in Node).
  pdfjs.GlobalWorkerOptions.workerSrc ||= new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch (e) {
    return {
      error: /password/i.test(String(e))
        ? "This PDF is password protected. Remove the password, or save the list as Excel or CSV."
        : "Could not open that PDF. Save the list as Excel (.xlsx) or CSV and upload that instead.",
    };
  }

  const lines: Line[] = [];
  for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const items: Item[] = [];
    for (const it of content.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      items.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width });
    }
    // Top of the page first; words within 3 points of height are one line.
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const pageLines: Line[] = [];
    for (const it of items) {
      const line = pageLines.find((l) => Math.abs(l.y - it.y) < 3);
      if (line) line.items.push(it);
      else pageLines.push({ y: it.y, items: [it] });
    }
    for (const l of pageLines) l.items.sort((a, b) => a.x - b.x);
    lines.push(...pageLines);
  }
  await doc.destroy();

  if (lines.length === 0) {
    return { error: "This PDF has no text in it (it is probably a scan or a photo). Type the list into Excel, or upload a CSV." };
  }

  // Words close together on a line belong to one cell ("Chief", "Okafor" → "Chief Okafor").
  const cells = (l: Line) => {
    const out: Item[] = [];
    for (const it of l.items) {
      const prev = out.at(-1);
      if (prev && it.x - (prev.x + prev.w) < 6) {
        prev.str += (it.x - (prev.x + prev.w) > 1 ? " " : "") + it.str;
        prev.w = it.x + it.w - prev.x;
      } else out.push({ ...it });
    }
    return out.map((c) => ({ ...c, str: c.str.replace(/\s+/g, " ").trim() })).filter((c) => c.str);
  };

  const headerAt = lines.findIndex((l) => cells(l).some((c) => HEADINGS[norm(c.str)] === "name"));
  if (headerAt >= 0) {
    const cols = cells(lines[headerAt])
      .map((c) => ({ key: HEADINGS[norm(c.str)] ?? norm(c.str), x: c.x }))
      .sort((a, b) => a.x - b.x);
    const records: Record<string, unknown>[] = [];
    for (const l of lines.slice(headerAt + 1)) {
      const cs = cells(l);
      // The same heading repeated on the next page.
      if (cs.some((c) => HEADINGS[norm(c.str)] === "name")) continue;
      const rec: Record<string, string> = {};
      for (const c of cs) {
        let col = cols[0];
        for (const k of cols) if (k.x <= c.x + 4) col = k;
        rec[col.key] = rec[col.key] ? `${rec[col.key]} ${c.str}` : c.str;
      }
      if (!rec.name || JUNK_RE.test(rec.name)) continue;
      records.push(rec);
    }
    return { records, headers: cols.map((c) => c.key) };
  }

  // No headings: one guest per line.
  const records: Record<string, unknown>[] = [];
  for (const l of lines) {
    let text = cells(l).map((c) => c.str).join(" ");
    const email = text.match(EMAIL_RE)?.[0] ?? "";
    if (email) text = text.replace(email, " ");
    const phone = text.match(PHONE_RE)?.[1]?.replace(/[\s-]/g, "") ?? "";
    if (phone) text = text.replace(PHONE_RE, " ");
    // "1. Chief Okafor" / "12) Mrs Ade" → drop the row number.
    const name = text.replace(/^\s*\d{1,4}\s*[.)\-:]?\s+/, "").replace(/\s+/g, " ").replace(/[,;|]+$/, "").trim();
    if (!name || JUNK_RE.test(name) || name.length > 80) continue;
    records.push({ name, phone, email });
  }
  return { records, headers: ["name", "phone", "email"] };
}
