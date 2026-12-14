import type { Account, Transaction } from '../types/finance.ts';
import { CATEGORIES } from './categories.ts';
import { loadPdfBrandLogo } from './pdfBrand.ts';
import { formatPdfCurrency, PDF_FONT, PDF_THEME } from './pdfDesign.ts';

const PAGE_WIDTH = 1240;
const PAGE_HEIGHT = 1754;
const ROWS_PER_PAGE = 10;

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

function roundedRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function drawPaperclip(context: CanvasRenderingContext2D, x: number, y: number, color: string) {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = 2.5;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(x + 10, y + 1);
  context.bezierCurveTo(x + 17, y + 1, x + 17, y + 8, x + 13, y + 12);
  context.lineTo(x + 7, y + 18);
  context.bezierCurveTo(x + 1, y + 24, x - 5, y + 15, x + 1, y + 9);
  context.lineTo(x + 9, y + 1);
  context.bezierCurveTo(x + 13, y - 3, x + 19, y + 3, x + 15, y + 7);
  context.lineTo(x + 7, y + 15);
  context.stroke();
  context.restore();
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

  context.fillStyle = PDF_THEME.paper;
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.fillStyle = PDF_THEME.forest;
  context.fillRect(0, 0, PAGE_WIDTH, 310);

  context.textAlign = 'left';
  context.fillStyle = PDF_THEME.sage;
  if (logo) context.drawImage(logo, 74, 38, 96, 96);
  context.font = `700 28px ${PDF_FONT}`;
  context.fillText('HM WALLET', 190, 78);
  context.fillStyle = '#ffffff';
  context.font = `700 42px ${PDF_FONT}`;
  context.fillText(reportTitle, 76, 156, 1080);
  context.font = `500 23px ${PDF_FONT}`;
  context.fillStyle = '#EAF1E9';
  context.fillText(date, 76, 220);
  context.fillText(userName, 76, 271, 1080);

  const income = allTransactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0);
  const expenses = allTransactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0);
  const summary = [
    { label: lang === 'si' ? 'ආදායම' : 'Income', value: income, color: PDF_THEME.income },
    { label: lang === 'si' ? 'වියදම' : 'Expenses', value: expenses, color: PDF_THEME.expense },
    { label: lang === 'si' ? 'ශුද්ධ වෙනස' : 'Net change', value: income - expenses, color: PDF_THEME.forest },
  ];
  const monthlyLayout = /monthly|මාසික/i.test(reportTitle);
  summary.forEach((item, index) => {
    const x = monthlyLayout ? 76 : 76 + index * 370;
    const y = monthlyLayout ? 360 + index * 172 : 384;
    const width = monthlyLayout ? 278 : 340;
    const height = monthlyLayout ? 145 : 116;
    context.fillStyle = monthlyLayout && index === 0 ? PDF_THEME.forest : PDF_THEME.white;
    roundedRect(context, x, y, width, height, monthlyLayout ? 9 : 18);
    context.fill();
    context.fillStyle = monthlyLayout && index === 0 ? PDF_THEME.sage : PDF_THEME.muted;
    context.font = `600 19px ${PDF_FONT}`;
    context.fillText(item.label, x + 22, y + 42, width - 44);
    context.fillStyle = monthlyLayout && index === 0 ? PDF_THEME.white : item.color;
    context.font = `700 ${monthlyLayout ? 21 : 25}px ${PDF_FONT}`;
    context.fillText(formatPdfCurrency(item.value, currency, locale), x + 22, y + 88, width - 44);
  });

  const ledgerX = monthlyLayout ? 390 : 76;
  const ledgerWidth = monthlyLayout ? 774 : 1088;
  const ledgerTop = monthlyLayout ? 360 : 535;
  context.fillStyle = '#0f172a';
  context.font = '700 26px "Plus Jakarta Sans", "Noto Sans Sinhala", Arial, sans-serif';
  context.fillText(`${lang === 'si' ? 'ගනුදෙනු' : 'Transactions'} (${allTransactions.length})`, ledgerX, ledgerTop - 24);
  context.fillStyle = PDF_THEME.forest;
  context.fillRect(ledgerX, ledgerTop, ledgerWidth, 40);
  context.fillStyle = PDF_THEME.white;
  context.font = `600 15px ${PDF_FONT}`;
  context.fillText(lang === 'si' ? 'වේලාව / දිනය' : 'TIME / DATE', ledgerX + 14, ledgerTop + 26, 135);
  context.fillText(lang === 'si' ? 'විස්තරය' : 'DESCRIPTION', ledgerX + 150, ledgerTop + 26, ledgerWidth - 360);
  context.textAlign = 'right';
  context.fillText(lang === 'si' ? 'මුදල' : 'AMOUNT', ledgerX + ledgerWidth - 14, ledgerTop + 26, 220);
  context.textAlign = 'left';

  const accountById = new Map(accounts.map((account) => [account.id, account.name]));
  pageTransactions.forEach((transaction, index) => {
    const y = ledgerTop + 40 + index * 110;
    context.fillStyle = transaction.receiptUrl?.startsWith('data:image/') ? PDF_THEME.sage : (index % 2 ? '#F5F2E9' : PDF_THEME.paper);
    context.fillRect(ledgerX, y, ledgerWidth, 102);
    if (transaction.receiptUrl?.startsWith('data:image/')) {
      context.fillStyle = PDF_THEME.champagne;
      context.fillRect(ledgerX, y, 4, 102);
    }
    context.strokeStyle = PDF_THEME.rule;
    context.lineWidth = 1;
    context.beginPath(); context.moveTo(ledgerX, y + 102); context.lineTo(ledgerX + ledgerWidth, y + 102); context.stroke();

    const typeLabel = transaction.type === 'income'
      ? (lang === 'si' ? 'ආදායම' : 'INCOME')
      : transaction.type === 'expense'
        ? (lang === 'si' ? 'වියදම' : 'EXPENSE')
        : (lang === 'si' ? 'මාරු කිරීම' : 'TRANSFER');
    context.fillStyle = transaction.type === 'income' ? PDF_THEME.income : transaction.type === 'expense' ? PDF_THEME.expense : PDF_THEME.transfer;
    context.font = `700 18px ${PDF_FONT}`;
    context.fillText(typeLabel, ledgerX + 12, y + 31, 126);
    context.fillStyle = PDF_THEME.muted;
    context.font = `500 16px ${PDF_FONT}`;
    context.fillText(transaction.time || transaction.date || '', ledgerX + 12, y + 60, 130);

    const category = CATEGORIES[transaction.category];
    context.fillStyle = PDF_THEME.olive;
    context.font = `700 19px ${PDF_FONT}`;
    context.fillText(category ? (lang === 'si' ? category.nameSi : category.nameEn) : String(transaction.category), ledgerX + 150, y + 28, ledgerWidth - 380);
    context.fillStyle = PDF_THEME.muted;
    context.font = `500 16px ${PDF_FONT}`;
    const detail = [transaction.description, accountById.get(transaction.accountId)].filter(Boolean).join(' · ');
    context.fillText(detail || '—', ledgerX + 150, y + 54, ledgerWidth - 380);

    const receiptIndex = allTransactions.filter((item) => item.receiptUrl?.startsWith('data:image/')).findIndex((item) => item.id === transaction.id);
    if (receiptIndex >= 0) {
      context.fillStyle = PDF_THEME.forest;
      context.font = `600 13px ${PDF_FONT}`;
      const attachmentId = `A${String(receiptIndex + 1).padStart(2, '0')}`;
      const attachmentPage = Math.ceil(allTransactions.length / ROWS_PER_PAGE) + receiptIndex + 1;
      drawPaperclip(context, ledgerX + 151, y + 68, PDF_THEME.forest);
      context.fillText(`${lang === 'si' ? 'බිල ඇත' : 'Receipt attached'} · ${attachmentId} · ${lang === 'si' ? 'පිටුව' : 'Page'} ${String(attachmentPage).padStart(2, '0')}`, ledgerX + 174, y + 84, ledgerWidth - 404);
    }
    context.textAlign = 'right';
    context.fillStyle = transaction.type === 'expense' ? PDF_THEME.expense : transaction.type === 'income' ? PDF_THEME.income : PDF_THEME.transfer;
    context.font = `700 18px ${PDF_FONT}`;
    context.fillText(`${transaction.type === 'expense' ? '−' : transaction.type === 'income' ? '+' : ''}${formatPdfCurrency(transaction.amount, currency, locale)}`, ledgerX + ledgerWidth - 14, y + 54, 240);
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
  attachmentId: string,
  reportPageNumber: number,
  accountName: string,
  logo: HTMLImageElement | null,
): Promise<Uint8Array> {
  if (!transaction.receiptUrl?.startsWith('data:image/')) throw new Error('This receipt format cannot be included in the PDF.');
  const image = new Image();
  image.src = transaction.receiptUrl;
  try {
    await image.decode();
  } catch {
    throw new Error(`Could not load the saved receipt for ${transaction.description || transaction.date}.`);
  }
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the receipt attachment page.');
  context.fillStyle = PDF_THEME.paper;
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.fillStyle = PDF_THEME.forest;
  context.fillRect(0, 0, PAGE_WIDTH, 230);
  if (logo) context.drawImage(logo, 74, 36, 96, 96);
  context.fillStyle = PDF_THEME.sage;
  context.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
  context.fillText('HM WALLET', 190, 72);
  context.fillStyle = '#fff';
  context.font = `700 38px ${PDF_FONT}`;
  context.fillText(`${lang === 'si' ? 'බිල්පත් ඇමුණුම' : 'Receipt attachment'} · ${attachmentId}`, 76, 142, 1080);
  context.fillStyle = PDF_THEME.olive;
  context.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
  context.fillText(transaction.description || (lang === 'si' ? 'ගනුදෙනුව' : 'Transaction'), 76, 285, 1080);
  context.font = '500 22px "Plus Jakarta Sans", Arial, sans-serif';
  context.fillStyle = PDF_THEME.muted;
  context.fillText(`${lang === 'si' ? 'දිනය' : 'Date'}: ${transaction.date}  ·  ${lang === 'si' ? 'ගිණුම' : 'Account'}: ${accountName || '—'}`, 76, 330, 1080);
  context.fillText(`${lang === 'si' ? 'වාර්තා පිටුව' : 'Report page'}: ${String(reportPageNumber).padStart(2, '0')}  ·  ${userName}`, 76, 354, 1080);
  context.fillText(formatPdfCurrency(transaction.amount, currency, locale), 76, 372, 1080);
  const maxWidth = 1050;
  const maxHeight = 1180;
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.fillStyle = PDF_THEME.white;
  roundedRect(context, 75, 420, 1090, 1225, 18);
  context.fill();
  context.strokeStyle = PDF_THEME.champagne;
  context.lineWidth = 2;
  context.stroke();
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
    const transaction = receiptTransactions[index];
    const reportPage = Math.floor(sorted.findIndex((item) => item.id === transaction.id) / ROWS_PER_PAGE) + 1;
    const account = accounts.find((item) => item.id === transaction.accountId)?.name || '';
    const receiptPage = await renderReceiptPage(transaction, userName, currency, locale, lang, transactionPageCount + index + 1, pageCount, `A${String(index + 1).padStart(2, '0')}`, reportPage, account, logo);
    images.push(receiptPage);
  }
  return pdfBlobFromJpegs(images);
}
