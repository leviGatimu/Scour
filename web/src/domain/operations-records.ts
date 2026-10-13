/** Serializable records sent to operator client components; database access stays on the server. */
export interface CorrectionReport {
  id: string;
  institution_id: string;
  offering_id: string;
  fact_reference: string;
  description: string;
  source_note: string | null;
  status: string;
  decision_reason: string | null;
}
export interface ImportBatch {
  id: string;
  status: string;
  source_note: string;
}
export interface ImportRow {
  id: string;
  batch_id: string;
  row_number: number;
  validation_error: string | null;
  proposal_id: string | null;
}
