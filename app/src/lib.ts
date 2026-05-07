export function createRetryableLoader<T>(load: () => Promise<T>) {
  let pending: Promise<T> | null = null;

  return async () => {
    if (!pending) {
      pending = load().catch((error) => {
        pending = null;
        throw error;
      });
    }

    return await pending;
  };
}

const loadMammoth = createRetryableLoader(() => import('mammoth'));

const loadPdfModule = createRetryableLoader(() => import('pdfjs-dist'));
const loadPdfWorker = createRetryableLoader(() =>
  import('pdfjs-dist/build/pdf.worker.min.mjs?url').then((module) => module.default),
);

const loadPdfJs = createRetryableLoader(async () => {
  const [pdfjsLib, workerSrc] = await Promise.all([loadPdfModule(), loadPdfWorker()]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
  return pdfjsLib;
});

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ');
}

export function severityLabel(severity: 'critical' | 'warning' | 'suggestion') {
  if (severity === 'critical') return '严重问题';
  if (severity === 'warning') return '一般问题';
  return '优化建议';
}

export async function readFileAsText(file: File) {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.txt') || lowerName.endsWith('.md')) {
    return await file.text();
  }

  if (lowerName.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const mammoth = await loadMammoth();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }

  if (lowerName.endsWith('.pdf')) {
    const arrayBuffer = await file.arrayBuffer();
    const pdfjsLib = await loadPdfJs();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages: string[] = [];

    for (let i = 1; i <= pdf.numPages; i += 1) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      pages.push(pageText);
    }

    return pages.join('\n\n');
  }

  throw new Error('仅支持 pdf / docx / txt / md');
}

export function trimText(input: string, max = 28000) {
  const normalized = input.replace(/\u0000/g, '').replace(/\n{3,}/g, '\n\n').trim();
  return normalized.length > max ? normalized.slice(0, max) : normalized;
}
