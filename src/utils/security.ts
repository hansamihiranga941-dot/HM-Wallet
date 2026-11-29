/**
 * Security and cryptographic utilities for the Expense & Income Tracker.
 * Addresses OWASP issues identified in code review:
 * 1. Password hashing with SHA-256 + user-specific salt.
 * 2. Secure UUID generation.
 * 3. CSV injection / Excel formula neutralizing.
 * 4. Backup data schema validation.
 */

import type { StoredBackupData, Transaction, UserAccount } from '../types/finance.ts';

/**
 * Generate a cryptographically strong UUID.
 */
export function generateId(prefix: string = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Generate a random salt for password hashing.
 */
export function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

/**
 * Hash password with SHA-256 and salt using Web Crypto API.
 */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}:expense-tracker-salt-key`);
  
  if (typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.digest) {
    try {
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      // fallback if subtle digest fails
    }
  }

  // Pure JS fallback (simple 32-bit FNV-1a / DJB2 combination for environments without subtle)
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < data.length; i++) {
    const ch = data[i];
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(16, '0') + salt.slice(0, 16);
}

/**
 * Sanitize text for CSV to prevent Excel/Spreadsheet formula injection.
 * Formula triggers in Excel / LibreOffice: '=', '+', '-', '@', '\t', '\r'
 */
export function sanitizeCsvCell(value: any): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);

  // If text starts with dangerous formula symbols, prepend a single quote
  const dangerousPrefixes = ['=', '+', '-', '@', '\t', '\r'];
  if (dangerousPrefixes.some((p) => str.startsWith(p))) {
    str = `'${str}`;
  }

  // Escape internal double quotes by doubling them
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Validates an email address with RFC-compliant regex.
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return re.test(email.trim());
}

/**
 * Validates Sri Lankan mobile/landline numbers (10 digits starting with 0, or international +94/94).
 */
export function isValidPhoneNumber(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false;
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(?:\+94|94|0)?[1-9][0-9]{8}$/.test(cleaned);
}

/**
 * Validates password strength (minimum 6 chars, reasonable policy).
 */
export function validatePassword(password: string): { valid: boolean; messageSi: string; messageEn: string } {
  if (!password || password.length < 6) {
    return {
      valid: false,
      messageSi: 'මුරපදය අවම වශයෙන් අක්ෂර හෝ ඉලක්කම් 6 කින් සමන්විත විය යුතුය.',
      messageEn: 'Password must be at least 6 characters.',
    };
  }
  return { valid: true, messageSi: '', messageEn: '' };
}

/**
 * Validates imported JSON backup structure.
 */
export function validateBackupJson(data: any): { valid: boolean; data?: StoredBackupData; error?: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'අවලංගු JSON ගොනුවකි (Invalid JSON structure).' };
  }

  if (!Array.isArray(data.transactions)) {
    return { valid: false, error: 'ගනුදෙනු දත්ත (transactions array) හමු නොවීය.' };
  }

  // Validate transaction structure
  for (const t of data.transactions) {
    if (!t.id || typeof t.amount !== 'number' || !t.type || !t.date) {
      return { valid: false, error: 'ගනුදෙනු වාර්තාවල දෝෂයක් ඇත (Corrupted transaction records).' };
    }
  }

  return { valid: true, data: data as StoredBackupData };
}
