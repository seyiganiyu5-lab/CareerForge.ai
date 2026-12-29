import html2pdf from 'html2pdf.js';

export interface ExportPDFOptions {
  element: HTMLElement;
  filename?: string;
  onProgress?: (progress: number) => void;
}

/**
 * Export an HTML element to a PDF file.
 *
 * ARCHITECTURE:
 * ─────────────
 * The `element` parameter is the hidden off-screen render container
 * (position: fixed + clip-path to hide visually). Inside it, React
 * renders the TemplateEngine whose FIRST CHILD is the actual resume
 * wrapper <div> with width/minHeight/background.
 *
 * We do NOT clone the outer container (it carries fixed/clip-path
 * baggage). Instead we clone the **first child** — the TemplateEngine
 * wrapper — and override its styles for clean capture:
 *
 *   • position: static   → html2canvas can compute height correctly
 *   • min-height: auto   → content determines height naturally
 *   • no explicit height → prevents unnecessary 2nd page for short content
 *   • no overflow:hidden → nothing gets clipped
 *
 * This guarantees:
 *   ✅ Content is never blank (clone is self-contained, no parent deps)
 *   ✅ Short resumes → exactly 1 page
 *   ✅ Long resumes → auto-multi-page via html2pdf
 */

/**
 * html2canvas measures where text sits on its line with a 1×1 test <img>
 * next to sample text. Tailwind's base styles make every <img> a block, which
 * pushes that test image onto its own line: every word was then drawn too low
 * (text sinking to the bottom of skill tags) and list bullets too high.
 * It measures in this page's own document, so the fix goes there during capture.
 * Returns a function that removes it.
 */
function fixTextBaseline(): () => void {
  const style = document.createElement('style');
  style.textContent = 'img[src^="data:image/gif;base64,R0lGOD"] { display: inline !important; }';
  document.head.appendChild(style);
  return () => style.remove();
}

const CAPTURE = { scale: 2, useCORS: true, logging: false, windowWidth: 794 };

export async function exportToPDF({
  element,
  filename = 'resume.pdf',
  onProgress,
}: ExportPDFOptions): Promise<void> {
  // ── html2pdf options ─────────────────────────────────────────────
  const opt = {
    margin: [0, 0, 0, 0] as [number, number, number, number], // [top, left, bottom, right] in mm, set below
    filename,
    image: { type: 'jpeg', quality: 0.95 },
    html2canvas: CAPTURE,
    jsPDF: {
      unit: 'mm' as const,
      format: 'a4' as const,
      orientation: 'portrait' as const,
    },
    // Page breaks are placed by placePageBreaks() below
    pagebreak: { mode: [] },
  };

  if (onProgress) onProgress(0);

  await withCaptureClone(element, async (clone) => {
    opt.margin = moveVerticalPaddingToPageMargins(clone);
    const [top, left, bottom, right] = opt.margin;
    // Same page height html2pdf slices the picture at, in CSS px of the clone
    placePageBreaks(clone, (clone.offsetWidth * (297 - top - bottom)) / (210 - left - right));
    let runs: TextRun[] = [];
    let pageWidthPx = 794;
    await html2pdfFn()
      .set(opt)
      .from(clone)
      // Lay out the page (including page-break spacing) first, so the text
      // positions measured here match the picture taken afterwards
      .toContainer()
      .then(function (this: { prop: { container: HTMLElement } }) {
        pageWidthPx = this.prop.container.getBoundingClientRect().width;
        runs = collectTextRuns(this.prop.container);
      })
      .toPdf()
      .get('pdf')
      .then((pdf: JsPdfLike) => {
        addInvisibleText(pdf, runs, pageWidthPx, opt.margin[0], opt.margin[2]);
        pdf.save(filename);
      });
  });

  if (onProgress) onProgress(100);
}

const MM_PER_PX = 25.4 / 96;

/**
 * The template's top and bottom padding is the page's white margin. Left in
 * the picture, it only appeared at the top of page 1 and the bottom of the
 * last page, and it counted as content: a CV whose text fit on one page could
 * still spill its bottom margin (and the last section's spacing) onto an
 * empty second page, and page 2 started at the very edge. Turn it into PDF
 * page margins instead, so every page gets them, and drop the trailing
 * spacing after the last line.
 */
function moveVerticalPaddingToPageMargins(clone: HTMLElement): [number, number, number, number] {
  const page = (clone.firstElementChild as HTMLElement | null) ?? clone;
  const style = getComputedStyle(page);
  const top = parseFloat(style.paddingTop) || 0;
  const bottom = parseFloat(style.paddingBottom) || 0;
  page.style.paddingTop = '0';
  page.style.paddingBottom = '0';
  // Margins are invisible: removing the ones below the last line changes nothing on the page
  for (let el = page.lastElementChild as HTMLElement | null; el; el = el.lastElementChild as HTMLElement | null) {
    el.style.marginBottom = '0';
  }
  return [top * MM_PER_PX, 0, bottom * MM_PER_PX, 0];
}

const KEEP_WITH_NEXT_PX = 48; // a heading needs about two lines of what follows on its page
const MAX_UNSPLIT_SHARE = 0.35; // blocks taller than this share of a page may be split
const MIN_ITEM_PX = 40; // a child at least this tall counts as an item of a list

/**
 * Move small blocks that would be cut by a page break to the next page.
 * html2pdf's "avoid-all" also did that for whole sections, so a Projects
 * section a little taller than the space left jumped to page 2 in one piece
 * and left page 1 half empty. Here only small blocks (one job, one project,
 * a paragraph, a bullet) stay whole, and a heading stays with the start of
 * what it introduces; a long section continues across the break.
 */
/**
 * Whether a block should move to the next page whole rather than be cut:
 * small, and not a list of several items (a list may break between items).
 */
function keepWhole(el: HTMLElement, pageHeight: number): boolean {
  if (el.getBoundingClientRect().height > pageHeight * MAX_UNSPLIT_SHARE) return false;
  const items = Array.from(el.children).filter((c) => c.getBoundingClientRect().height >= MIN_ITEM_PX);
  return items.length < 2;
}

function nextInFlow(el: HTMLElement, root: HTMLElement): HTMLElement | null {
  let e: HTMLElement | null = el;
  while (e && e !== root && !e.nextElementSibling) e = e.parentElement;
  return e && e !== root ? (e.nextElementSibling as HTMLElement | null) : null;
}

/** The first block with text after `el` that would be kept whole (skipping decorative lines). */
function firstUnitAfter(el: HTMLElement, root: HTMLElement, pageHeight: number): HTMLElement | null {
  let next = nextInFlow(el, root);
  while (next) {
    if (!next.textContent?.trim()) next = nextInFlow(next, root);
    else if (keepWhole(next, pageHeight) || !next.firstElementChild) return next;
    else next = next.firstElementChild as HTMLElement;
  }
  return null;
}

function stacksVertically(style: CSSStyleDeclaration): boolean {
  if (style.display === 'block' || style.display === 'list-item') return true;
  return style.display === 'flex' && style.flexDirection === 'column' && style.flexWrap === 'nowrap';
}

function placePageBreaks(root: HTMLElement, pageHeight: number) {
  const origin = root.getBoundingClientRect().top;
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
    const parent = el.parentElement;
    // A spacer only pushes content down predictably in a top-to-bottom flow:
    // normal blocks, or a flex column (how many templates stack their items)
    if (!parent || !stacksVertically(getComputedStyle(parent))) continue;
    if (getComputedStyle(el).position === 'absolute') continue;
    const rect = el.getBoundingClientRect(); // measured again each time: earlier spacers move it
    if (rect.height === 0) continue;
    const top = rect.top - origin;
    const pageTop = Math.floor(top / pageHeight) * pageHeight;
    if (top - pageTop < 1) continue; // already starts a page
    const isHeading = /^H[1-6]$/.test(el.tagName);
    let end = rect.bottom - origin;
    if (isHeading) {
      // Keep the heading on the same page as the first item under it
      const unit = firstUnitAfter(el, root, pageHeight);
      end = unit && keepWhole(unit, pageHeight) ? unit.getBoundingClientRect().bottom - origin : end + KEEP_WITH_NEXT_PX;
    }
    if (end <= pageTop + pageHeight) continue; // fits on this page
    if (!isHeading && !keepWhole(el, pageHeight)) continue;
    const spacer = document.createElement('div');
    spacer.style.height = `${pageTop + pageHeight - top}px`;
    parent.insertBefore(spacer, el);
  }
}

// html2pdf.js is a CJS module; the default export may be nested under .default
function html2pdfFn(): Html2PdfWorker {
  const mod = html2pdf as unknown as { default?: unknown; [key: string]: unknown };
  const fn = (typeof html2pdf === 'function' ? html2pdf : (mod.default ?? html2pdf)) as unknown as () => Html2PdfWorker;
  return fn();
}

/** Copy the resume into the page for capture, run `capture`, then clean up. */
async function withCaptureClone<T>(element: HTMLElement, capture: (clone: HTMLElement) => Promise<T>): Promise<T> {
  // ── Locate the actual resume content ────────────────────────────
  // element = hidden render container (position: fixed, clip-path)
  // element.firstElementChild = TemplateEngine wrapper (width, minHeight, bg)
  const resumeWrapper =
    (element.firstElementChild as HTMLElement | null) ?? element;

  // ── Clone the resume wrapper (NOT the outer container) ──────────
  const clone = resumeWrapper.cloneNode(true) as HTMLElement;

  // Override all styles for clean PDF capture
  clone.style.cssText = [
    'position: static',
    'width: 794px',
    'max-width: 794px',
    'min-height: auto',       // let content determine height
    'height: auto',            // no fixed height — prevents phantom 2nd page
    'margin: 0',
    'padding: 0',
    'opacity: 1',
    'visibility: visible',
    'clip-path: none',
    'pointer-events: none',
    'background: #ffffff',
    'box-sizing: border-box',
    // Do NOT set overflow:hidden — let content flow naturally for
    // accurate height measurement and multi-page splitting
  ].join('; ');

  // Also remove minHeight/height from cloned children that inherited
  // the TemplateEngine wrapper's inline style. The wrapper itself has
  // minHeight in its style attribute; cssText above already overrides it.
  // But for safety, walk direct children and clear any min-height too.
  const inner = clone.firstElementChild as HTMLElement | null;
  if (inner) {
    inner.style.minHeight = 'auto';
    inner.style.height = 'auto';
  }

  // ── Append clone to body (off-screen but in normal flow) ────────
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.body.appendChild(clone);

  // Force layout + wait for paint
  void clone.offsetHeight;
  await new Promise<void>((r) =>
    requestAnimationFrame(() => requestAnimationFrame(() => r()))
  );

  const undoBaselineFix = fixTextBaseline();
  try {
    return await capture(clone);
  } finally {
    undoBaselineFix();
    clone.remove();
    document.body.style.overflow = prevOverflow;
  }
}

/**
 * Export the resume as one JPG picture, for employers who ask for an image of
 * the CV instead of a PDF. A long resume becomes one tall picture.
 */
export async function exportToImage({ element, filename = 'resume.jpg' }: { element: HTMLElement; filename?: string }): Promise<void> {
  const dataUrl = await withCaptureClone(element, (clone) => {
    clone.style.minHeight = '1123px'; // at least one A4 page (794 × 1123 px), like the PDF
    return html2pdfFn()
      .set({
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { ...CAPTURE, backgroundColor: '#ffffff' },
      })
      .from(clone)
      .outputImg('datauristring');
  });
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// ── Searchable text layer ────────────────────────────────────────────
// html2pdf turns the page into a picture, so on its own the PDF has no text:
// it can't be selected, searched or read by applicant tracking systems (ATS).
// We measure every line of text in the laid-out page and write the same text,
// invisibly, at the same place on top of the picture.

interface Html2PdfWorker {
  set: (o: object) => Html2PdfWorker;
  from: (el: HTMLElement) => Html2PdfWorker;
  toContainer: () => Html2PdfWorker;
  toPdf: () => Html2PdfWorker;
  get: (key: string) => Html2PdfWorker;
  then: (fn: (this: any, value: any) => unknown) => Html2PdfWorker;
  outputImg: (type: 'datauristring') => Promise<string>;
}

interface JsPdfLike {
  internal: { pageSize: { getWidth: () => number; getHeight: () => number } };
  getNumberOfPages: () => number;
  setPage: (n: number) => void;
  setFont: (name: string, style?: string) => void;
  setFontSize: (size: number) => void;
  getTextWidth: (text: string) => number;
  text: (text: string, x: number, y: number, options?: Record<string, unknown>) => void;
  save: (filename: string) => void;
}

interface TextRun {
  text: string;
  x: number; // CSS px, relative to the page container
  y: number; // top of the line box
  width: number;
  height: number;
}

/** Group the words of each text node into lines, in reading (DOM) order. */
function collectTextRuns(root: HTMLElement): TextRun[] {
  const origin = root.getBoundingClientRect();
  const runs: TextRun[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const value = node.nodeValue ?? '';
    if (!value.trim()) continue;
    const parent = node.parentElement;
    if (!parent) continue;
    const style = getComputedStyle(parent);
    if (style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0') continue;

    let line: TextRun | null = null;
    const wordRe = /\S+/g;
    for (let m = wordRe.exec(value); m; m = wordRe.exec(value)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const x = rect.left - origin.left;
      const y = rect.top - origin.top;
      // Same line if the word sits at (about) the same height
      if (line && Math.abs(line.y - y) < rect.height / 2) {
        line.text += ' ' + m[0];
        line.width = x + rect.width - line.x;
      } else {
        if (line) runs.push(line);
        line = { text: m[0], x, y, width: rect.width, height: rect.height };
      }
    }
    if (line) runs.push(line);
  }
  range.detach();
  return runs;
}

// The built-in PDF font covers Latin-1 plus the Windows-1252 extras (€ œ ’ « » • – …).
// Other characters are mapped to a close equivalent or dropped (hidden layer only).
const CP1252_EXTRAS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const FALLBACK_CHARS: Record<string, string> = {
  '\u25CF': '•', '\u25AA': '•', '\u25C6': '•', '\u25B6': '•', '\u2009': ' ', '\u202F': ' ',
};

function toPdfText(text: string): string {
  let out = '';
  for (const c of text) {
    const mapped = FALLBACK_CHARS[c] ?? c;
    if (mapped.charCodeAt(0) <= 0xff || CP1252_EXTRAS.includes(mapped)) out += mapped;
  }
  return out;
}

function addInvisibleText(pdf: JsPdfLike, runs: TextRun[], pageWidthPx: number, marginTopMm: number, marginBottomMm: number) {
  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();
  const mmPerPx = pageWidthMm / pageWidthPx;
  // Height of the part of each page the picture is drawn in, between the margins
  const pageHeightPx = (pageHeightMm - marginTopMm - marginBottomMm) / mmPerPx;
  const pageCount = pdf.getNumberOfPages();
  pdf.setFont('helvetica', 'normal');

  for (const run of runs) {
    const text = toPdfText(run.text).trim();
    if (!text) continue;
    const page = Math.floor(run.y / pageHeightPx);
    if (page >= pageCount) continue;
    pdf.setPage(page + 1);

    // Size the hidden text like the visible line so selecting it lines up
    // (the line box is a little taller than the font itself)
    const fontSizePt = Math.max(1, run.height * mmPerPx * (72 / 25.4) * 0.8);
    pdf.setFontSize(fontSizePt);
    const naturalWidth = pdf.getTextWidth(text);
    const targetWidth = run.width * mmPerPx;
    const horizontalScale = naturalWidth > 0 ? targetWidth / naturalWidth : 1;

    pdf.text(text, run.x * mmPerPx, marginTopMm + (run.y - page * pageHeightPx) * mmPerPx, {
      baseline: 'top',
      renderingMode: 'invisible',
      horizontalScale,
    });
  }
  pdf.setPage(pageCount);
}
