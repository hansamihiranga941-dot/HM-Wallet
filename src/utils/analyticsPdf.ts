import type { CategoryBreakdown, MonthlySummary } from '../types/finance.ts';
import type { MonthlyComparisonItem } from './finance.ts';
import { pdfBlobFromJpegs } from './dailyTransactionsPdf.ts';
import { loadPdfBrandLogo } from './pdfBrand.ts';
import { formatPdfCurrency, PDF_FONT, PDF_THEME } from './pdfDesign.ts';

const WIDTH = 1240;
const HEIGHT = 1754;

export async function createAnalyticsPdf(
  summary: MonthlySummary,
  monthly: MonthlyComparisonItem[],
  categories: CategoryBreakdown[],
  period: string,
  currencyCode: string,
  averageDailyExpense: number,
  spendingDays: number,
  lang: 'si' | 'en',
): Promise<Blob> {
  if (document.fonts?.ready) await document.fonts.ready;
  const logo = await loadPdfBrandLogo();
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not prepare the analytics PDF.');

  ctx.fillStyle = PDF_THEME.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = PDF_THEME.forest;
  ctx.fillRect(0, 0, WIDTH, 260);
  if (logo) ctx.drawImage(logo, 74, 34, 96, 96);
  ctx.fillStyle = PDF_THEME.sage;
  ctx.font = `700 26px ${PDF_FONT}`;
  ctx.fillText('HM WALLET', 190, 62);
  ctx.fillStyle = '#fff';
  ctx.font = `700 42px ${PDF_FONT}`;
  ctx.fillText(lang === 'si' ? 'මුදල් විශ්ලේෂණ වාර්තාව' : 'Financial Analytics Report', 68, 132, 1080);
  ctx.font = `500 24px ${PDF_FONT}`;
  ctx.fillStyle = '#EAF1E9';
  ctx.fillText(`${lang === 'si' ? 'කාලය' : 'Period'}: ${period}`, 68, 195, 1080);

  const metrics = [
    { label: lang === 'si' ? 'මුළු ආදායම' : 'Total income', value: summary.totalIncome, color: PDF_THEME.income },
    { label: lang === 'si' ? 'මුළු වියදම' : 'Total expenses', value: summary.totalExpense, color: PDF_THEME.expense },
    { label: lang === 'si' ? 'ශුද්ධ වෙනස' : 'Net change', value: summary.balance, color: summary.balance >= 0 ? PDF_THEME.forest : PDF_THEME.expense },
  ];
  metrics.forEach((metric, index) => {
    const x = 68 + index * 370;
    ctx.fillStyle = PDF_THEME.white;
    ctx.beginPath(); ctx.roundRect(x, 292, 340, 135, 10); ctx.fill();
    ctx.strokeStyle = PDF_THEME.rule; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = PDF_THEME.muted;
    ctx.font = `600 21px ${PDF_FONT}`;
    ctx.fillText(metric.label, x + 22, 332, 295);
    ctx.fillStyle = metric.color;
    ctx.font = `700 28px ${PDF_FONT}`;
    ctx.fillText(formatPdfCurrency(metric.value, currencyCode, lang === 'si' ? 'si-LK' : 'en'), x + 22, 382, 295);
  });
  ctx.fillStyle = PDF_THEME.muted;
  ctx.font = `600 19px ${PDF_FONT}`;
  ctx.fillText(`${lang === 'si' ? 'ඉතිරි කිරීමේ අනුපාතය' : 'Savings rate'}: ${summary.savingsRate}%  ·  ${lang === 'si' ? 'ගනුදෙනු' : 'Transactions'}: ${summary.transactionCount}`, 72, 454, 1080);
  ctx.fillText(`${lang === 'si' ? `වියදම් වූ දින ${spendingDays}ක දෛනික සාමාන්‍යය` : `Average per spending day (${spendingDays} days)`}: ${formatPdfCurrency(averageDailyExpense, currencyCode, lang === 'si' ? 'si-LK' : 'en')}`, 72, 482, 1080);

  // Monthly chart (income and expense columns for the selected 3/6-month range).
  if (categories[0]) {
    ctx.fillStyle = PDF_THEME.forest;
    ctx.font = `600 17px ${PDF_FONT}`;
    const topLabel = lang === 'si'
      ? `වැඩිම කාණ්ඩය: ${categories[0].nameSi} · ${categories[0].percentage}%`
      : `Top category: ${categories[0].nameEn} · ${categories[0].percentage}%`;
    ctx.fillText(topLabel, 74, 928, 1060);
  }
  ctx.fillStyle = PDF_THEME.olive;
  ctx.font = `700 26px ${PDF_FONT}`;
  ctx.fillText(lang === 'si' ? 'මාසික ආදායම් හා වියදම්' : 'Monthly income and expenses', 72, 530);
  const chartTop = 575;
  const chartHeight = 300;
  const chartBottom = chartTop + chartHeight;
  const maxValue = Math.max(1, ...monthly.flatMap((item) => [item.income, item.expense]));
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(85, chartBottom); ctx.lineTo(1155, chartBottom); ctx.stroke();
  const groupWidth = 1060 / Math.max(monthly.length, 1);
  monthly.forEach((item, index) => {
    const center = 100 + groupWidth * index + groupWidth / 2;
    const incomeHeight = item.income > 0 ? Math.max(2, (item.income / maxValue) * chartHeight) : 0;
    const expenseHeight = item.expense > 0 ? Math.max(2, (item.expense / maxValue) * chartHeight) : 0;
    ctx.fillStyle = PDF_THEME.income;
    ctx.fillRect(center - 30, chartBottom - incomeHeight, 25, incomeHeight);
    ctx.fillStyle = PDF_THEME.expense;
    ctx.fillRect(center + 5, chartBottom - expenseHeight, 25, expenseHeight);
    ctx.fillStyle = '#475569';
    ctx.font = `600 17px ${PDF_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'si' ? item.labelSi : item.labelEn, center, chartBottom + 32, groupWidth - 5);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = PDF_THEME.income; ctx.fillRect(830, 505, 18, 18);
  ctx.fillStyle = PDF_THEME.olive; ctx.font = `600 17px ${PDF_FONT}`;
  ctx.fillText(lang === 'si' ? 'ආදායම' : 'Income', 857, 520);
  ctx.fillStyle = PDF_THEME.expense; ctx.fillRect(960, 505, 18, 18);
  ctx.fillStyle = '#334155'; ctx.fillText(lang === 'si' ? 'වියදම' : 'Expenses', 987, 520);

  ctx.fillStyle = PDF_THEME.olive;
  ctx.font = `700 26px ${PDF_FONT}`;
  ctx.fillText(lang === 'si' ? 'කාණ්ඩ අනුව බෙදාහැරීම' : 'Category breakdown', 72, 960);
  const rows = categories.slice(0, 15);
  if (!rows.length) {
    ctx.fillStyle = PDF_THEME.muted; ctx.font = `500 21px ${PDF_FONT}`;
    ctx.fillText(lang === 'si' ? 'මෙම කාලය සඳහා දත්ත නොමැත.' : 'No category data for this period.', 74, 1010);
  }
  const categoryTotal = categories.reduce((total, item) => total + item.amount, 0);
  rows.forEach((item, index) => {
    const y = 1000 + index * 44;
    ctx.fillStyle = item.color;
    ctx.beginPath(); ctx.arc(84, y + 2, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PDF_THEME.olive; ctx.font = `600 19px ${PDF_FONT}`;
    ctx.fillText(lang === 'si' ? item.nameSi : item.nameEn, 108, y + 9, 440);
    ctx.fillStyle = PDF_THEME.muted; ctx.font = `500 17px ${PDF_FONT}`;
    ctx.fillText(`${item.count} ${lang === 'si' ? 'වාර්තා' : 'entries'}`, 565, y + 9, 150);
    ctx.fillStyle = PDF_THEME.olive; ctx.font = `700 18px ${PDF_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(formatPdfCurrency(item.amount, currencyCode, lang === 'si' ? 'si-LK' : 'en'), 1110, y + 9, 280);
    ctx.fillStyle = PDF_THEME.muted; ctx.font = `600 16px ${PDF_FONT}`;
    ctx.fillText(`${item.percentage}%`, 1160, y + 9, 60);
    ctx.textAlign = 'left';
    ctx.fillStyle = PDF_THEME.rule; ctx.fillRect(108, y + 18, 1040, 5);
    ctx.fillStyle = item.color; ctx.fillRect(108, y + 18, categoryTotal > 0 ? Math.max(1, 1040 * item.amount / categoryTotal) : 0, 5);
  });
  ctx.fillStyle = PDF_THEME.muted; ctx.font = `500 17px ${PDF_FONT}`;
  ctx.textAlign = 'right'; ctx.fillText('HM Wallet', 1150, 1690); ctx.textAlign = 'left';

  const jpeg = canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
  const binary = atob(jpeg);
  const imageBytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return pdfBlobFromJpegs([imageBytes]);
}
