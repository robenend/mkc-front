import type { PDFDocumentProxy } from 'pdfjs-dist';

/**
 * PDFs are drawn with PDF.js rather than the browser's own viewer, so they look the same everywhere
 * (phones don't show PDFs inside a page) and the grid can show a picture of the first page.
 * PDF.js is large, so it is only downloaded the first time a PDF is shown.
 */
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;
function loadPdfjs() {
  pdfjsPromise ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  });
  return pdfjsPromise;
}

/** Opens a PDF. Call `close()` when done to free the worker's memory. */
export async function openPdf(url: string): Promise<{ doc: PDFDocumentProxy; close: () => void }> {
  const lib = await loadPdfjs();
  const task = lib.getDocument({ url });
  const doc = await task.promise;
  return { doc, close: () => void task.destroy() };
}
