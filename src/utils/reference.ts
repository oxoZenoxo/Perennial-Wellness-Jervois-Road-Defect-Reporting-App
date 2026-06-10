/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Defect } from '../types';

/**
 * Greedily generates the next unique reference ID PWJ-YYYYMMDD-XXXX
 * by inspecting the defect history (local or remote) for existing entries on the target date.
 */
export function generateReferenceNumber(existingDefects: Defect[], inputDateStr?: string): string {
  // Use current date or custom input date (YYYY-MM-DD or similar)
  const d = inputDateStr ? new Date(inputDateStr) : new Date();
  
  if (isNaN(d.getTime())) {
    return `PWJ-${new Date().toISOString().slice(0,10).replace(/-/g, '')}-0001`;
  }
  
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const todayStr = `${yyyy}${mm}${dd}`; // e.g. "20260607"

  // Count how many defects exist for this PWJ-YYYYMMDD pattern
  const prefix = `PWJ-${todayStr}`;
  
  let maxSeq = 0;
  for (const defect of existingDefects) {
    if (defect.refNo && defect.refNo.startsWith(prefix)) {
      const parts = defect.refNo.split('-');
      if (parts.length === 3) {
        const seqNum = parseInt(parts[2], 10);
        if (!isNaN(seqNum) && seqNum > maxSeq) {
          maxSeq = seqNum;
        }
      }
    }
  }

  const nextSeq = maxSeq + 1;
  const seqFormatted = String(nextSeq).padStart(4, '0');
  return `${prefix}-${seqFormatted}`;
}
