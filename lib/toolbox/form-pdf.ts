import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { COMPARE_ROWS, SCORE_CHOICES, type Checklist } from './checklists';

/**
 * Print-and-fill PDFs: real PDF files with boxes and lines to fill in with a pen
 * on the job. Built on the server with pdf-lib (no browser needed).
 *
 * Branding: ListWorx header for everyone. Business Pro members get their own logo
 * and company name in the header with a small "ListWorx member" mark (owner decision).
 */

export type FormBrand = {
  /** Member's company name, when known. */
  companyName?: string | null;
  /** Member logo bytes (PNG or JPG), Business Pro only. */
  logo?: Uint8Array | null;
  /** ListWorx wordmark for dark backgrounds (PNG bytes). */
  wordmark?: Uint8Array | null;
  /** IronClad Standards shield (PNG bytes). */
  shield?: Uint8Array | null;
  /**
   * Realtor co-branding for client handouts: their name in the header (with
   * their logo if they have one) and a "shared by" line in the footer.
   */
  sharedBy?: { name: string; detail?: string | null } | null;
};

const NAVY = rgb(15 / 255, 35 / 255, 66 / 255);
const ORANGE = rgb(242 / 255, 106 / 255, 33 / 255);
const INK = rgb(16 / 255, 24 / 255, 40 / 255);
const BODY = rgb(59 / 255, 70 / 255, 86 / 255);
const MUTED = rgb(107 / 255, 118 / 255, 134 / 255);
const LINE = rgb(205 / 255, 211 / 255, 220 / 255);
const MIST = rgb(242 / 255, 244 / 255, 248 / 255);

const W = 612;
const H = 792;
const M = 40; // page margin
const CW = W - M * 2; // content width
const FOOTER = 44;

/** Standard PDF fonts only cover basic Latin: swap the few characters they can't draw. */
export function pdfSafe(s: string) {
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E -ÿ]/g, '');
}

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = pdfSafe(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= width) line = next;
    else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

async function embedImage(pdf: PDFDocument, bytes?: Uint8Array | null): Promise<PDFImage | null> {
  if (!bytes || bytes.length < 8) return null;
  try {
    const png = bytes[0] === 0x89 && bytes[1] === 0x50;
    return png ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
  } catch {
    return null;
  }
}

/** Long checklists print in two columns so they stay on one sheet, front and back. */
const TWO_COLUMN_FROM = 40;
const TWO_COLUMN_SIZES = [9.5, 9.2, 9, 8.8, 8.6, 8.4];

export async function buildFormPdf(c: Checklist, brand: FormBrand = {}): Promise<Uint8Array> {
  const items = c.sections.reduce((n, s) => n + s.items.length, 0);
  if (c.scored || items < TWO_COLUMN_FROM) return (await render(c, brand, null)).bytes;
  // Largest type that still fits front and back.
  let out = await render(c, brand, TWO_COLUMN_SIZES[0]);
  for (const size of TWO_COLUMN_SIZES.slice(1)) {
    if (out.pages <= 2) break;
    out = await render(c, brand, size);
  }
  return out.bytes;
}

async function render(c: Checklist, brand: FormBrand, columnSize: number | null): Promise<{ bytes: Uint8Array; pages: number }> {
  const tight = columnSize !== null;
  const pdf = await PDFDocument.create();
  pdf.setTitle(pdfSafe(c.title));
  pdf.setAuthor('ListWorx');
  pdf.setCreator('ListWorx Toolbox · listworx.co');
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const wordmark = await embedImage(pdf, brand.wordmark);
  const shield = await embedImage(pdf, brand.shield);
  const logo = await embedImage(pdf, brand.logo);
  const company = brand.companyName?.trim() || '';

  let page: PDFPage = pdf.addPage([W, H]);
  let y = H;

  const text = (s: string, x: number, yy: number, size: number, f: PDFFont = font, color = INK) =>
    page.drawText(pdfSafe(s), { x, y: yy, size, font: f, color });
  const hr = (x1: number, x2: number, yy: number, color = LINE, thickness = 0.7) =>
    page.drawLine({ start: { x: x1, y: yy }, end: { x: x2, y: yy }, thickness, color });
  const box = (x: number, yy: number, size: number) =>
    page.drawRectangle({ x, y: yy, width: size, height: size, borderColor: INK, borderWidth: 0.9 });

  function header(first: boolean) {
    const h = first ? 62 : 34;
    page.drawRectangle({ x: 0, y: H - h, width: W, height: h, color: NAVY });
    page.drawRectangle({ x: 0, y: H - h - 4, width: W, height: 4, color: ORANGE });
    const mid = H - h / 2;
    if (logo && first) {
      const s = Math.min(38 / logo.height, 120 / logo.width);
      const lw = logo.width * s;
      const lh = logo.height * s;
      page.drawRectangle({ x: M - 3, y: mid - lh / 2 - 3, width: lw + 6, height: lh + 6, color: rgb(1, 1, 1) });
      page.drawImage(logo, { x: M, y: mid - lh / 2, width: lw, height: lh });
      if (company) text(company, M + lw + 14, mid - 6, 15, bold, rgb(1, 1, 1));
    } else if (wordmark) {
      const wh = first ? 24 : 16;
      const ww = (wordmark.width / wordmark.height) * wh;
      page.drawImage(wordmark, { x: M, y: mid - wh / 2, width: ww, height: wh });
    } else {
      text('ListWorx', M, mid - 7, first ? 20 : 13, bold, rgb(1, 1, 1));
    }
    const right = brand.sharedBy
      ? ['Shared with you by', brand.sharedBy.name]
      : logo
        ? ['ListWorx member', 'listworx.co']
        : [company || (c.forClients ? 'Free checklist' : 'Contractor Toolbox'), company && !c.forClients ? 'Contractor Toolbox' : 'listworx.co'];
    if (!first) right.splice(0, right.length, brand.sharedBy ? `Shared by ${brand.sharedBy.name}` : right[0]);
    right.forEach((r, i) => {
      // Co-branded handouts: small "Shared with you by", then the realtor's name, bigger.
      const lead = brand.sharedBy ? i === 1 : i === 0;
      const size = lead ? (brand.sharedBy ? 11 : 9) : 7.5;
      const f = lead ? bold : font;
      const w = f.widthOfTextAtSize(pdfSafe(r), size);
      text(r, W - M - w, mid + (first ? 3 : -3) - i * 12, size, f, lead ? rgb(1, 1, 1) : rgb(0.8, 0.84, 0.9));
    });
    y = H - h - 4 - (first ? 26 : 22);
  }

  function newPage() {
    page = pdf.addPage([W, H]);
    header(false);
  }
  const need = (h: number) => {
    if (y - h < FOOTER + 8) newPage();
  };

  header(true);

  // Title block
  text(c.customerFacing ? 'Checklist' : 'ListWorx Toolbox', M, y, 8, bold, ORANGE);
  y -= tight ? 18 : 20;
  text(c.title, M, y, tight ? 17 : 19, bold);
  y -= tight ? 13 : 15;
  text(c.subtitle, M, y, 10, font, MUTED);
  y -= tight ? 14 : 16;
  for (const l of wrap(c.instructions, font, 9, CW)) {
    text(l, M, y, 9, font, BODY);
    y -= tight ? 11 : 12;
  }
  y -= tight ? 5 : 8;

  // Header fields: two columns, wide ones span both.
  const fieldH = tight ? 25 : 30;
  const colW = (CW - 16) / 2;
  let col = 0;
  for (const f of c.fields) {
    if (f.wide && col === 1) {
      y -= fieldH;
      col = 0;
    }
    need(fieldH);
    const x = col === 0 ? M : M + colW + 16;
    const w = f.wide ? CW : colW;
    text(f.label.toUpperCase(), x, y, 6.5, bold, MUTED);
    hr(x, x + w, y - (tight ? 14 : 16), INK, 0.6);
    if (f.wide) {
      y -= fieldH;
      col = 0;
    } else if (col === 0) col = 1;
    else {
      col = 0;
      y -= fieldH;
    }
  }
  if (col === 1) y -= fieldH;
  y -= 4;

  // Sections
  const sectionTitle = (t: string) => {
    need(40);
    text(t.toUpperCase(), M, y, 8.5, bold, ORANGE);
    hr(M, M + CW, y - 5, ORANGE, 1.2);
    y -= 19;
  };

  /** Sections flow down the left column, then the right. The last page is balanced so tables can follow. */
  function twoColumns(size: number) {
    const gap = 20;
    const cw = (CW - gap) / 2;
    const lead = size + 1.4;
    const between = 3.4;
    const headH = 21;
    type Block = { head?: string; lines: string[]; section: string; h: number };
    const blocks: Block[] = c.sections.flatMap((s) => [
      { head: s.title, lines: [], section: s.title, h: headH },
      ...s.items.map((item) => {
        const lines = wrap(item, font, size, cw - 15);
        return { lines, section: s.title, h: lines.length * lead + between };
      }),
    ]);
    /** How many blocks from `from` fit in `h`. A heading never sits alone at the bottom. */
    const fill = (from: number, h: number) => {
      let used = from < blocks.length && !blocks[from].head ? headH : 0; // room for "continued"
      let i = from;
      while (i < blocks.length) {
        const wantsNext = blocks[i].head ? (blocks[i + 1]?.h || 0) + (blocks[i + 2]?.head ? 0 : blocks[i + 2]?.h || 0) : 0;
        if (used + blocks[i].h + wantsNext > h) break;
        used += blocks[i].h;
        i++;
      }
      // Don't strand a section's last item by itself in the next column.
      const lastOfSection = i < blocks.length && !blocks[i].head && (i + 1 === blocks.length || !!blocks[i + 1].head);
      if (lastOfSection && i - 2 > from && !blocks[i - 1].head && !blocks[i - 2].head) i--;
      return i;
    };
    const draw = (from: number, to: number, x: number, top: number) => {
      let yy = top;
      const heading = (t: string) => {
        text(t.toUpperCase(), x, yy - 9, 8.2, bold, ORANGE);
        hr(x, x + cw, yy - 13, ORANGE, 1.1);
        yy -= headH;
      };
      if (from < to && !blocks[from].head) heading(`${blocks[from].section}, continued`);
      for (let i = from; i < to; i++) {
        const b = blocks[i];
        if (b.head) heading(b.head);
        else {
          box(x, yy - 8.4, 7.8);
          b.lines.forEach((l, k) => text(l, x + 14, yy - 7.6 - k * lead, size, font, INK));
          yy -= b.h;
        }
      }
      return yy;
    };
    let at = 0;
    while (at < blocks.length) {
      const top = y + 6;
      const room = top - (FOOTER + 6);
      const mid = fill(at, room);
      const end = fill(mid, room);
      if (end >= blocks.length) {
        // Last page: the shortest height that holds the rest in two columns.
        let h = 60;
        while (h < room && fill(fill(at, h), h) < blocks.length) h += 4;
        const m2 = fill(at, h);
        y = Math.min(draw(at, m2, M, top), draw(m2, blocks.length, M + cw + gap, top)) - 14;
        at = blocks.length;
      } else {
        draw(at, mid, M, top);
        draw(mid, end, M + cw + gap, top);
        at = end;
        newPage();
      }
    }
  }

  if (c.scored) {
    const cols = SCORE_CHOICES.map((s) => s.label);
    const cw = 40;
    const textW = CW - cols.length * cw - 8;
    for (const s of c.sections) {
      sectionTitle(s.title);
      cols.forEach((label, i) => {
        const w = bold.widthOfTextAtSize(label, 6.5);
        text(label.toUpperCase(), M + textW + 8 + i * cw + cw / 2 - w / 2, y + 20, 6.5, bold, MUTED);
      });
      for (const item of s.items) {
        const lines = wrap(item, font, 9.5, textW);
        need(lines.length * 12 + 6);
        lines.forEach((l, i) => text(l, M, y - i * 12, 9.5, font, INK));
        cols.forEach((_, i) => box(M + textW + 8 + i * cw + cw / 2 - 5, y - 2, 9));
        y -= lines.length * 12 + 7;
      }
      y -= 6;
    }
    need(40);
    page.drawRectangle({ x: M, y: y - 26, width: CW, height: 32, color: MIST });
    text('YOUR SCORE', M + 10, y - 6, 7, bold, MUTED);
    text('Yes = 2 points, Partly = 1, Not yet = 0.', M + 10, y - 18, 8.5, font, BODY);
    text('Total: ______ out of ' + c.sections.reduce((n, s) => n + s.items.length * 2, 0), M + CW - 170, y - 13, 10, bold, INK);
    y -= 44;
  } else if (columnSize !== null) {
    twoColumns(columnSize);
  } else {
    for (const s of c.sections) {
      sectionTitle(s.title);
      for (const item of s.items) {
        const lines = wrap(item, font, 9.5, CW - 20);
        need(lines.length * 12 + 5);
        box(M, y - 2, 9);
        lines.forEach((l, i) => text(l, M + 18, y - i * 12, 9.5, font, INK));
        y -= lines.length * 12 + 6;
      }
      y -= 6;
    }
  }

  // Fill-in tables
  for (const t of c.tables || []) {
    const compare = t.rows === 0;
    const rows = compare ? COMPARE_ROWS.length : t.rows;
    const rowH = tight ? 17 : 20;
    const widths = t.widths || t.columns.map(() => 1 / t.columns.length);
    need(40 + Math.min(rows, 3) * rowH);
    sectionTitle(t.title);
    let x = M;
    page.drawRectangle({ x: M, y: y - 6, width: CW, height: 16, color: MIST });
    t.columns.forEach((h, i) => {
      text(h.toUpperCase(), x + 4, y - 1, 6.5, bold, MUTED);
      x += widths[i] * CW;
    });
    y -= 6;
    for (let r = 0; r < rows; r++) {
      need(rowH);
      const top = y;
      hr(M, M + CW, top - rowH);
      let cx = M;
      widths.forEach((w, i) => {
        if (i > 0) page.drawLine({ start: { x: cx, y: top }, end: { x: cx, y: top - rowH }, thickness: 0.5, color: LINE });
        cx += w * CW;
      });
      if (compare) text(COMPARE_ROWS[r], M + 4, top - (tight ? 12 : 13), 8.5, bold, INK);
      else if (t.columns[0] === '#') text(String(r + 1), M + 4, top - (tight ? 12 : 13), 8.5, font, MUTED);
      y -= rowH;
    }
    y -= 16;
  }

  // Notes lines when there is room on the last page
  if (!c.scored && y - 70 > FOOTER + (c.signoff ? 70 : 10)) {
    text('NOTES', M, y, 7, bold, MUTED);
    y -= 6;
    for (let i = 0; i < 3; i++) {
      y -= 18;
      hr(M, M + CW, y);
    }
    y -= 18;
  }

  // Sign-off
  if (c.signoff?.length) {
    const noteLines = c.signoffNote ? wrap(c.signoffNote, font, 9, CW) : [];
    need(noteLines.length * 12 + 64);
    noteLines.forEach((l) => {
      text(l, M, y, 9, font, BODY);
      y -= 12;
    });
    y -= 26;
    const per = c.signoff.length === 4 ? 2 : c.signoff.length;
    const gap = 18;
    const sw = (CW - gap * (per - 1)) / per;
    c.signoff.forEach((label, i) => {
      const row = Math.floor(i / per);
      const ci = i % per;
      // Date fields sit next to their signature and can be narrower.
      const x = M + ci * (sw + gap);
      const yy = y - row * 40;
      hr(x, x + sw, yy, INK, 0.8);
      text(label, x, yy - 10, 7.5, font, MUTED);
    });
    y -= Math.ceil(c.signoff.length / per) * 40;
  }

  if (c.note) {
    const lines = wrap(c.note, font, 8, CW);
    need(lines.length * 11 + 6);
    lines.forEach((l) => {
      text(l, M, y, 8, font, MUTED);
      y -= 11;
    });
  }

  // Footers
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    page = p;
    hr(M, M + CW, FOOTER - 2, LINE, 0.6);
    if (shield) {
      const sh = 22;
      page.drawImage(shield, { x: M, y: FOOTER - 30, width: (shield.width / shield.height) * sh, height: sh });
    }
    text(`${c.title} · ${c.version}`, M + 30, FOOTER - 16, 7.5, bold, INK);
    text(
      brand.sharedBy
        ? `Shared by ${[brand.sharedBy.name, brand.sharedBy.detail].filter(Boolean).join(' · ')} · Vetted contractors at listworx.co`
        : 'Made with the ListWorx Toolbox · listworx.co',
      M + 30,
      FOOTER - 26,
      7,
      font,
      MUTED,
    );
    const pn = `Page ${i + 1} of ${pages.length}`;
    text(pn, M + CW - font.widthOfTextAtSize(pn, 7.5), FOOTER - 20, 7.5, font, MUTED);
  });

  return { bytes: await pdf.save(), pages: pages.length };
}
