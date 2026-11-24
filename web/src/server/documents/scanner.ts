import 'server-only';
import { serverEnv } from '../env';
import { serviceDb } from '../db/service-client';
import { log } from '../log';

export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024;
export const DOCUMENT_TYPES = {
  'application/pdf': { ext: '.pdf', label: 'PDF' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: '.docx',
    label: 'Word (.docx)',
  },
} as const;
export type DocumentType = keyof typeof DOCUMENT_TYPES;

/** Checks the file's own bytes, not just its name, before anything is stored. */
export function sniffDocument(bytes: Uint8Array, declared: string, name: string): DocumentType | null {
  const lower = name.toLowerCase();
  if (declared === 'application/pdf' && lower.endsWith('.pdf')) {
    const head = new TextDecoder().decode(bytes.slice(0, 5));
    return head === '%PDF-' ? 'application/pdf' : null;
  }
  if (
    declared === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' &&
    lower.endsWith('.docx')
  ) {
    const zip = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
    const text = new TextDecoder('latin1').decode(bytes.slice(0, Math.min(bytes.length, 65536)));
    return zip && text.includes('word/') ? declared : null;
  }
  return null;
}

/** A replaceable scanning boundary. Real scanning is not configured; see OPERATIONS.md. */
interface Scanner {
  name: string;
  scan(bytes: Uint8Array): Promise<'clean' | 'rejected'>;
}

// Test adapter: rejects the standard EICAR anti-malware test string. It proves the quarantine workflow only and
// is refused for production catalogues by both configuration validation and the database.
const syntheticTestScanner: Scanner = {
  name: 'synthetic-test',
  async scan(bytes) {
    const text = new TextDecoder('latin1').decode(bytes);
    return text.includes('EICAR-STANDARD-ANTIVIRUS-TEST-FILE') ? 'rejected' : 'clean';
  },
};

/**
 * Scans and records the result. With no scanner configured the document stays "pending", which keeps it
 * unavailable to school reviewers. Failures also leave it pending rather than guessing.
 */
export async function scanDocument(
  documentId: string,
  bytes: Uint8Array,
): Promise<'clean' | 'rejected' | 'pending'> {
  const env = serverEnv();
  const scanner =
    env.SCOUR_DOCUMENT_SCANNER === 'synthetic-test' && env.SCOUR_ENVIRONMENT === 'synthetic'
      ? syntheticTestScanner
      : null;
  const service = serviceDb();
  if (!scanner || !service) return 'pending';
  try {
    const result = await scanner.scan(bytes);
    const { error } = await service.rpc('record_document_scan', {
      p_document: documentId,
      p_clean: result === 'clean',
      p_scanner: scanner.name,
    });
    if (error) throw new Error(error.code);
    return result;
  } catch (e) {
    log('error', 'document_scan_failed', { errorType: e instanceof Error ? e.message : 'unknown' });
    return 'pending';
  }
}
