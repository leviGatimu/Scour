// Shapes returned by the recruitment RPCs (see supabase/migrations/20261013093000_recruitment.sql).
import type { PublicVacancy } from '@/domain/recruitment';

export interface TeacherProfileJson {
  displayName: string;
  headline: string | null;
  subjects: string[];
  levels: string[];
  experienceYears: number | null;
  preferredAreas: string[];
  contactEmail: string;
  contactPhone: string | null;
  about: string | null;
  version: number;
  updatedAt: string;
}

export interface QualificationJson {
  id: string;
  title: string;
  institution: string;
  year: number | null;
  evidenceStatus: string;
}

export interface DocumentJson {
  id: string;
  name: string;
  contentType: string;
  byteSize: number;
  scanStatus: 'pending' | 'clean' | 'rejected';
  createdAt: string;
}

export interface TeacherWorkspace {
  profile: TeacherProfileJson | null;
  qualifications: QualificationJson[];
  documents: DocumentJson[];
}

export type TeacherApplicationSummary = Omit<PublicVacancy, 'questions'> & {
  applicationId: string;
  applicationVersion: number;
  applicationStatus: string;
  submittedAt: string;
  appliedToVersion: number;
  vacancyChangedSinceApplying: boolean;
  hireConfirmation: 'confirmed_employment' | 'disputed' | null;
};

export interface TeacherApplicationDetail extends TeacherApplicationSummary {
  snapshot: SnapshotJson;
  answers: string[];
  cvDocumentId: string;
  questions: string[];
  updates: { status: string | null; message: string | null; at: string }[];
}

export interface SnapshotJson {
  displayName: string;
  headline: string | null;
  subjects: string[];
  levels: string[];
  experienceYears: number | null;
  preferredAreas: string[];
  contactEmail: string;
  contactPhone: string | null;
  about: string | null;
  profileVersion: number;
  qualifications: { title: string; institution: string; year: number | null; evidenceStatus: string }[];
  cv: { name: string; contentType: string; byteSize: number; sha256: string };
}

export interface VacancyVersionJson {
  id: string;
  version: number;
  reviewStatus: string;
  moderationReason: string | null;
  title: string;
  subject: string;
  level: string;
  contract: string;
  requirements: string;
  description: string | null;
  questions: string[];
  deadline: string;
  salaryMinMinor: string | null;
  salaryMaxMinor: string | null;
  salaryCurrency: string | null;
  salaryPeriod: string | null;
}

export interface SchoolVacancyJson {
  id: string;
  status: string;
  version: number;
  campusId: string | null;
  statusReason: string | null;
  published: PublicVacancy | null;
  openVersion: VacancyVersionJson | null;
  applicationCount: number;
}

export interface SchoolApplicationRow {
  id: string;
  version: number;
  status: string;
  submittedAt: string;
  displayName: string;
  headline: string | null;
  experienceYears: number | null;
  subjects: string[];
}

export interface SchoolApplicationDetail {
  id: string;
  version: number;
  status: string;
  submittedAt: string;
  vacancyId: string;
  vacancyStatus: string;
  snapshot: SnapshotJson;
  answers: string[];
  questions: string[];
  appliedToVersion: number;
  cv: { id: string; name: string; scanStatus: string };
  events: {
    from: string | null;
    to: string | null;
    actorKind: string;
    visible: boolean;
    message: string | null;
    at: string;
  }[];
  notes: { note: string; at: string }[];
  hireConfirmation: string | null;
}

export interface ModerationItem {
  versionId: string;
  vacancyId: string;
  version: number;
  institutionName: string;
  institutionSlug: string;
  title: string;
  subject: string;
  level: string;
  contract: string;
  requirements: string;
  description: string | null;
  questions: string[];
  deadline: string;
  salaryMinMinor: string | null;
  salaryMaxMinor: string | null;
  salaryCurrency: string | null;
  salaryPeriod: string | null;
  noApplicantFee: boolean;
  authorIsYou: boolean;
  submittedAt: string;
}

/** Converts an ISO instant to the value of a datetime-local input in Kigali time (UTC+2, no DST). */
export function toKigaliLocal(iso: string): string {
  return new Date(new Date(iso).getTime() + 2 * 3600_000).toISOString().slice(0, 16);
}

/** Converts a datetime-local value entered as Kigali time to an ISO instant with offset. */
export function fromKigaliLocal(local: string): string {
  return `${local}:00+02:00`;
}

export function fileSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** School-side wording: withdrawal was the teacher's action, not "you". */
export const SCHOOL_APPLICATION_STATUS = {
  received: { label: 'Received', tone: 'neutral' },
  under_review: { label: 'Under review', tone: 'teal' },
  shortlisted: { label: 'Shortlisted', tone: 'teal' },
  interview: { label: 'Interview', tone: 'teal' },
  offer: { label: 'Offer made', tone: 'ok' },
  hired: { label: 'Hired (reported by your school)', tone: 'ok' },
  rejected: { label: 'Not progressing', tone: 'neutral' },
  withdrawn: { label: 'Withdrawn by the teacher', tone: 'neutral' },
  vacancy_cancelled: { label: 'Vacancy cancelled', tone: 'warn' },
} as const;
