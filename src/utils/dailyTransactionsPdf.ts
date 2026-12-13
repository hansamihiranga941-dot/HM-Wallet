import type { Account, Transaction } from '../types/finance.ts';
import { CATEGORIES } from './categories.ts';
import { loadPdfBrandLogo } from './pdfBrand.ts';

const PAGE_WIDTH = 1240;
const PAGE_HEIGHT = 1754;
const ROWS_PER_PAGE = 12;

function textEncoder(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function concatenate(parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function currencyText(value: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString(locale, { minimumFractionDigits: 2 })}`;
  }
}

function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function renderPage(
  pageTransactions: Transaction[],
  allTransactions: Transaction[],
  userName: string,
  date: string,
  currency: string,
  locale: string,
  lang: 'si' | 'en',
  accounts: Account[],
  pageNumber: number,
  pageCount: number,
  reportTitle: string,
  logo: HTMLImageElement | null,
): Uint8Array {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the daily report.');

  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  const header = context.createLinearGradient(0, 0, PAGE_WIDTH, 340);
  header.addColorStop(0, '#111c45');
  header.addColorStop(1, '#5829b9');
  context.fillStyle = header;
  context.fillRect(0, 0, PAGE_WIDTH, 350);

  context.textAlign = 'left';
  context.fillStyle = '#c4b5fd';
  if (logo) context.drawImage(logo, 74, 38, 96, 96);
  context.font = '700 28px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
  context.fillText('HM WALLET', 190, 78);
  context.fillStyle = '#ffffff';
  context.font = '800 48px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
  context.fillText(reportTitle, 76, 156, 1080);
  context.font = '500 27px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
  context.fillStyle = '#e0e7ff';
  context.fillText(date, 76, 220);
  context.fillText(userName, 76, 271, 1080);

  const income = allTransactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0);
  const expenses = allTransactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0);
  const summary = [
    { label: lang === 'si' ? 'ආදායම' : 'Income', value: income, color: '#059669' },
    { label: lang === 'si' ? 'වියදම' : 'Expenses', value: expenses, color: '#e11d48' },
    { label: lang === 'si' ? 'ශේෂය' : 'Net', value: income - expenses, color: '#4f46e5' },
  ];
  summary.forEach((item, index) => {
    const x = 76 + index * 370;
    context.fillStyle = '#ffffff';
    roundedRect(context, x, 384, 340, 116, 22);
    context.fill();
    context.fillStyle = '#64748b';
    context.font = '600 22px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
    context.fillText(item.label, x + 24, 424);
    context.fillStyle = item.color;
    context.font = '800 26px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
    context.fillText(currencyText(item.value, currency, locale), x + 24, 468, 292);
  });

  context.fillStyle = '#0f172a';
  context.font = '700 26px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
  context.fillText(`${lang === 'si' ? 'ගනුදෙනු' : 'Transactions'} (${allTransactions.length})`, 76, 552);

  const accountById = new Map(accounts.map((account) => [account.id, account.name]));
  pageTransactions.forEach((transaction, index) => {
    const y = 585 + index * 88;
    context.fillStyle = '#ffffff';
    roundedRect(context, 76, y, 1088, 78, 16);
    context.fill();
    context.strokeStyle = '#e2e8f0';
    context.lineWidth = 2;
    context.stroke();

    const typeLabel = transaction.type === 'income'
      ? (lang === 'si' ? 'ආදායම' : 'INCOME')
      : transaction.type === 'expense'
        ? (lang === 'si' ? 'වියදම' : 'EXPENSE')
        : (lang === 'si' ? 'මාරු කිරීම' : 'TRANSFER');
    context.fillStyle = transaction.type === 'income' ? '#059669' : transaction.type === 'expense' ? '#e11d48' : '#4f46e5';
    context.font = '700 18px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
    context.fillText(typeLabel, 96, y + 31, 190);
    context.fillStyle = '#64748b';
    context.font = '500 17px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
    context.fillText(transaction.time || '', 96, y + 58, 180);

    const category = CATEGORIES[transaction.category];
    context.fillStyle = '#0f172a';
    context.font = '700 19px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
    context.fillText(category ? (lang === 'si' ? category.nameSi : category.nameEn) : String(transaction.category), 300, y + 29, 560);
    context.fillStyle = '#475569';
    context.font = '500 17px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
    const detail = [transaction.description, accountById.get(transaction.accountId)].filter(Boolean).join(' · ');
    context.fillText(detail || '—', 300, y + 57, 610);

    context.textAlign = 'right';
    context.fillStyle = transaction.type === 'expense' ? '#be123c' : transaction.type === 'income' ? '#047857' : '#4338ca';
    context.font = '700 19px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
    context.fillText(`${transaction.type === 'expense' ? '−' : transaction.type === 'income' ? '+' : ''}${currencyText(transaction.amount, currency, locale)}`, 1138, y + 45, 250);
    context.textAlign = 'left';
  });

  context.fillStyle = '#64748b';
  context.font = '500 18px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
  context.textAlign = 'right';
  context.fillText(`${pageNumber} / ${pageCount}  ·  HM Wallet`, 1164, 1680);
  context.textAlign = 'left';

  const jpeg = canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
  const binary = atob(jpeg);
  const imageBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) imageBytes[i] = binary.charCodeAt(i);
  return imageBytes;
}

async function renderReceiptPage(
  transaction: Transaction,
  userName: string,
  currency: string,
  locale: string,
  lang: 'si' | 'en',
  pageNumber: number,
  pageCount: number,
  logo: HTMLImageElement | null,
): Promise<Uint8Array | null> {
  if (!transaction.receiptUrl?.startsWith('data:image/')) return null;
  const image = new Image();
  image.src = transaction.receiptUrl;
  try {
    await image.decode();
  } catch {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = '#f8fafc';
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.fillStyle = '#312e81';
  context.fillRect(0, 0, PAGE_WIDTH, 230);
  if (logo) context.drawImage(logo, 74, 36, 96, 96);
  context.fillStyle = '#c4b5fd';
  context.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
  context.fillText('HM WALLET', 190, 72);
  context.fillStyle = '#fff';
  context.font = '800 42px "Plus Jakarta Sans", Arial, sans-serif';
  context.fillText(lang === 'si' ? 'ගනුදෙනු රිසිට්පත' : 'Transaction receipt', 76, 142, 1080);
  context.fillStyle = '#0f172a';
  context.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
  context.fillText(transaction.description || (lang === 'si' ? 'ගනුදෙනුව' : 'Transaction'), 76, 285, 1080);
  context.font = '500 22px "Plus Jakarta Sans", Arial, sans-serif';
  context.fillStyle = '#475569';
  context.fillText(`${transaction.date} · ${userName}`, 76, 330, 1080);
  context.fillText(currencyText(transaction.amount, currency, locale), 76, 372, 1080);
  const maxWidth = 1050;
  const maxHeight = 1180;
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.fillStyle = '#fff';
  roundedRect(context, 75, 420, 1090, 1225, 18);
  context.fill();
  context.drawImage(image, 95 + (1050 - width) / 2, 440 + (1180 - height) / 2, width, height);
  context.fillStyle = '#64748b';
  context.font = '500 18px "Plus Jakarta Sans", Arial, sans-serif';
  context.textAlign = 'right';
  context.fillText(`${pageNumber} / ${pageCount} · HM Wallet`, 1164, 1700);
  const jpeg = canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
  const binary = atob(jpeg);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export function pdfBlobFromJpegs(images: Uint8Array[]): Blob {
  if (!images.length) throw new Error('No report pages to export.');
  const pageCount = images.length;
  const objects: Uint8Array[] = [];
  const pageIds = images.map((_, index) => 3 + index * 3);
  objects.push(textEncoder('<< /Type /Catalog /Pages 2 0 R >>'));
  objects.push(textEncoder(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`));
  images.forEach((image, index) => {
    const pageId = pageIds[index];
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    objects.push(textEncoder(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`));
    const content = textEncoder('q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n');
    objects.push(concatenate([textEncoder(`<< /Length ${content.length} >>\nstream\n`), content, textEncoder('endstream')]));
    objects.push(concatenate([
      textEncoder(`<< /Type /XObject /Subtype /Image /Width ${PAGE_WIDTH} /Height ${PAGE_HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`),
      image,
      textEncoder('\nendstream'),
    ]));
  });

  const parts: Uint8Array[] = [new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10])];
  const offsets = [0];
  let byteLength = parts[0].length;
  objects.forEach((object, index) => {
    offsets.push(byteLength);
    const wrapped = concatenate([textEncoder(`${index + 1} 0 obj\n`), object, textEncoder('\nendobj\n')]);
    parts.push(wrapped);
    byteLength += wrapped.length;
  });
  const xrefOffset = byteLength;
  const xref = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`, ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`)];
  parts.push(textEncoder(`${xref.join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`));
  const pdfBytes = concatenate(parts);
  const pdfBuffer = new ArrayBuffer(pdfBytes.byteLength);
  new Uint8Array(pdfBuffer).set(pdfBytes);
  return new Blob([pdfBuffer], { type: 'application/pdf' });
}

export async function createDailyTransactionsPdf(
  transactions: Transaction[],
  userName: string,
  date: string,
  currency: string,
  lang: 'si' | 'en',
  accounts: Account[],
  reportTitle?: string,
): Promise<Blob> {
  if (!transactions.length) throw new Error('No transactions to export for today.');
  if (document.fonts?.ready) await document.fonts.ready;
  const logo = await loadPdfBrandLogo();

  const sorted = [...transactions].sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.createdAt - b.createdAt);
  const transactionPageCount = Math.ceil(sorted.length / ROWS_PER_PAGE);
  const receiptTransactions = sorted.filter((transaction) => transaction.receiptUrl?.startsWith('data:image/'));
  const pageCount = transactionPageCount + receiptTransactions.length;
  const locale = lang === 'si' ? 'si-LK' : 'en';
  const images = Array.from({ length: transactionPageCount }, (_, index) => renderPage(
    sorted.slice(index * ROWS_PER_PAGE, (index + 1) * ROWS_PER_PAGE),
    sorted,
    userName,
    date,
    currency,
    locale,
    lang,
    accounts,
    index + 1,
    pageCount,
    reportTitle || (lang === 'si' ? 'දෛනික ගනුදෙනු වාර්තාව' : 'Daily Transactions Report'),
    logo,
  ));
  for (let index = 0; index < receiptTransactions.length; index += 1) {
    const receiptPage = await renderReceiptPage(receiptTransactions[index], userName, currency, locale, lang, transactionPageCount + index + 1, pageCount, logo);
    if (receiptPage) images.push(receiptPage);
  }
  return pdfBlobFromJpegs(images);
}
