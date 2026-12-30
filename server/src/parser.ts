import fs from 'node:fs/promises';
import path from 'node:path';
import pdf from 'pdf-parse';
export async function extractText(filePath: string, mimeType: string, originalName: string): Promise<string> {
  const buffer = await fs.readFile(filePath);
  const ext = path.extname(originalName).toLowerCase();
  if (mimeType === 'application/pdf' || ext === '.pdf') {
    const parsed = await pdf(buffer);
    const text = parsed.text.trim();
    if (!text) throw new Error('No readable text found. Scanned PDFs require OCR and are not supported in this demo.');
    return text;
  }
  if (['text/plain','text/csv','application/csv','application/vnd.ms-excel'].includes(mimeType) || ['.txt','.csv'].includes(ext)) return buffer.toString('utf8').trim();
  throw new Error('Unsupported file type. Please upload PDF, TXT, or CSV.');
}
