import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

/** Characters kept from each resume before it is sent for scoring. */
export const MAX_RESUME_CHARACTERS = 18000;

let pdfWorkerConfigured = false;

/**
 * Loads pdf.js on demand so the dashboard is not slowed down by the parser.
 */
async function loadPdfjs() {
  const pdfjs = await import("pdfjs-dist");

  if (!pdfWorkerConfigured) {
    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    pdfWorkerConfigured = true;
  }

  return pdfjs;
}

/**
 * Reads a PDF or DOCX file and returns its plain text.
 *
 * Parsing happens in the browser so the API only receives text, never files.
 */
export async function extractResumeText(file: File): Promise<string> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const buffer = await file.arrayBuffer();

  let text: string;
  if (extension === "pdf") {
    text = await readPdf(buffer);
  } else if (extension === "docx") {
    text = await readDocx(buffer);
  } else {
    throw new Error(`${file.name} is not a PDF or DOCX file.`);
  }

  return cleanText(text).slice(0, MAX_RESUME_CHARACTERS);
}

async function readPdf(buffer: ArrayBuffer): Promise<string> {
  const pdfjs = await loadPdfjs();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });

  try {
    const document = await loadingTask.promise;
    const pages: string[] = [];

    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const content = await page.getTextContent();

      pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
      page.cleanup();
    }

    return pages.join("\n\n");
  } finally {
    await loadingTask.destroy();
  }
}

async function readDocx(buffer: ArrayBuffer): Promise<string> {
  const mammoth = (await import("mammoth")).default;
  const result = await mammoth.extractRawText({ arrayBuffer: buffer });
  return result.value;
}

/** Collapses PDF/DOCX noise into readable, compact text. */
function cleanText(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}
