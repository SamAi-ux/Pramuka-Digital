import { MateriFileMeta, MateriSourceType } from '../types/scout';
import { escapeHtmlText, sanitizeRichHtml, stripHtmlToText } from './richContent';

export interface ParsedDocumentResult {
  sourceType: Exclude<MateriSourceType, 'manual'>;
  fileExt: MateriFileMeta['fileExt'];
  htmlPreview: string;
  previewText: string;
  sheetNames?: string[];
  pageCount?: number;
}

export function detectDocumentExtension(
  fileName: string
): MateriFileMeta['fileExt'] | null {
  const ext = fileName.split('.').pop()?.toLowerCase().trim() || '';
  if (ext === 'doc' || ext === 'docx' || ext === 'xls' || ext === 'xlsx' || ext === 'pdf') {
    return ext;
  }
  return null;
}

export function getSourceTypeFromExt(
  ext: MateriFileMeta['fileExt']
): Exclude<MateriSourceType, 'manual'> {
  if (ext === 'doc' || ext === 'docx') return 'word';
  if (ext === 'xls' || ext === 'xlsx') return 'excel';
  return 'pdf';
}

function extractLegacyDocReadableText(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunks: string[] = [];
  let current = '';
  for (let i = 0; i < bytes.length; i++) {
    const code = bytes[i];
    if ((code >= 32 && code <= 126) || code === 10 || code === 13) {
      current += String.fromCharCode(code);
    } else {
      if (current.trim().length >= 6) {
        chunks.push(current.trim());
      }
      current = '';
    }
  }
  if (current.trim().length >= 6) chunks.push(current.trim());

  const filtered = chunks
    .filter((line) => /[a-zA-Z]{3,}/.test(line) && !/^(Microsoft|Word|Root Entry|SummaryInformation|DocumentSummary)/i.test(line))
    .slice(0, 60);

  return filtered.join('\n\n');
}

export async function parseUploadedDocument(
  file: File
): Promise<ParsedDocumentResult> {
  const fileExt = detectDocumentExtension(file.name);
  if (!fileExt) {
    throw new Error(
      'Format file tidak didukung. Pilih file Word (.doc/.docx), Excel (.xls/.xlsx), atau PDF (.pdf).'
    );
  }

  const buffer = await file.arrayBuffer();

  if (fileExt === 'docx') {
    const mammoth = await import('mammoth');
    const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const rawHtml = result.value || '<p>(Dokumen Word tidak memiliki teks terbaca.)</p>';
    const cleanHtml = sanitizeRichHtml(rawHtml);
    const previewText = stripHtmlToText(cleanHtml).slice(0, 220);
    return {
      sourceType: 'word',
      fileExt,
      htmlPreview: cleanHtml,
      previewText: previewText || file.name,
    };
  }

  if (fileExt === 'doc') {
    const extracted = extractLegacyDocReadableText(buffer);
    const htmlPreview = extracted
      ? extracted
          .split(/\n{2,}/)
          .map((p) => `<p>${escapeHtmlText(p)}</p>`)
          .join('')
      : '<p>Pratinjau teks terbatas untuk format biner .doc lama. Gunakan tombol <strong>Unduh File Asli</strong> atau simpan ulang sebagai .docx untuk tampilan pemformatan penuh.</p>';
    return {
      sourceType: 'word',
      fileExt,
      htmlPreview: sanitizeRichHtml(htmlPreview),
      previewText: stripHtmlToText(htmlPreview).slice(0, 220),
    };
  }

  if (fileExt === 'xls' || fileExt === 'xlsx') {
    const XLSX = await import('xlsx');
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetNames = workbook.SheetNames || [];
    const sections: string[] = [];

    for (const sheetName of sheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) continue;
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
      });
      if (rows.length === 0) continue;

      const maxRows = rows.slice(0, 100);
      const maxCols = Math.max(
        1,
        ...maxRows.map((r) => (Array.isArray(r) ? r.length : 0))
      );

      let tableHtml = `<div class="mb-4"><h3 class="font-display text-sm font-bold mb-2">Sheet: ${escapeHtmlText(
        sheetName
      )}</h3><div class="overflow-x-auto rounded-xl border border-khaki/35 dark:border-[#3E2D26]"><table class="w-full text-xs border-collapse text-left">`;

      maxRows.forEach((row, rIdx) => {
        const arr = Array.isArray(row) ? row : [];
        const isHeader = rIdx === 0;
        tableHtml += isHeader
          ? '<thead class="bg-[#FAF8F5] dark:bg-[#1B1310]"><tr>'
          : '<tr class="border-t border-khaki/25 dark:border-[#3E2D26]">';

        for (let c = 0; c < maxCols; c++) {
          const cellVal = arr[c] !== undefined && arr[c] !== null ? String(arr[c]) : '';
          if (isHeader) {
            tableHtml += `<th class="px-3 py-2 font-semibold border-r last:border-r-0 border-khaki/25 dark:border-[#3E2D26] whitespace-nowrap">${escapeHtmlText(
              cellVal || `Kolom ${c + 1}`
            )}</th>`;
          } else {
            tableHtml += `<td class="px-3 py-2 border-r last:border-r-0 border-khaki/25 dark:border-[#3E2D26] whitespace-nowrap">${escapeHtmlText(
              cellVal
            )}</td>`;
          }
        }
        tableHtml += isHeader ? '</tr></thead><tbody>' : '</tr>';
      });

      tableHtml += '</tbody></table></div></div>';
      sections.push(tableHtml);
    }

    const combined =
      sections.join('') || '<p>Spreadsheet Excel kosong atau tidak memiliki baris data.</p>';
    return {
      sourceType: 'excel',
      fileExt,
      htmlPreview: combined,
      previewText: `Tabel Excel (${sheetNames.join(', ') || 'Sheet 1'})`,
      sheetNames,
    };
  }

  // PDF (.pdf)
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages;

  let firstPageText = '';
  try {
    const page1 = await pdfDoc.getPage(1);
    const textContent = await page1.getTextContent();
    firstPageText = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220);
  } catch {
    firstPageText = '';
  }

  return {
    sourceType: 'pdf',
    fileExt: 'pdf',
    htmlPreview: `<p>${escapeHtmlText(
      firstPageText || `Dokumen PDF (${pageCount} halaman) siap ditampilkan secara penuh.`
    )}</p>`,
    previewText:
      firstPageText || `Dokumen PDF · ${pageCount} halaman`,
    pageCount,
  };
}
