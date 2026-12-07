import { Injectable } from '@nestjs/common';
import { Db } from '../database/pool';

const SEQUENCES = {
  invoice: ['invoice_number_seq', 'INV'],
  return: ['return_number_seq', 'RT'],
  po: ['po_number_seq', 'PO'],
} as const;

export type NumberKind = keyof typeof SEQUENCES;

@Injectable()
export class NumberingService {
  /** Next document number from a PostgreSQL sequence, e.g. INV-000012. */
  async next(tx: Db, kind: NumberKind): Promise<string> {
    const [seq, prefix] = SEQUENCES[kind];
    const row = await tx.one<{ n: number }>('SELECT nextval($1::regclass)::int AS n', [seq]);
    return `${prefix}-${String(row!.n).padStart(6, '0')}`;
  }
}
