import { CategoryId, TransactionType } from '../types/finance.ts';

export interface ScannedReceiptResult {
  success: boolean;
  amount?: number;
  category?: CategoryId;
  type?: TransactionType;
  date?: string;
  description?: string;
  confidence?: 'high' | 'medium' | 'low';
  rawText?: string;
  error?: string;
}

/**
 * AI receipt scanning stays disabled until Firebase AI Logic and production
 * App Check are configured. Never return a fabricated successful transaction.
 */
export async function analyzeReceiptWithGemini(
  _imageBase64: string,
  lang: 'si' | 'en' = 'si'
): Promise<ScannedReceiptResult> {
  return {
    success: false,
    error: lang === 'si'
      ? 'රිසිට්පත් ස්වයංක්‍රීයව ස්කෑන් කිරීම තවම සකසා නැත. විස්තර අතින් ඇතුළත් කරන්න.'
      : 'Automatic receipt scanning is not configured yet. Please enter the details manually.',
  };
}
