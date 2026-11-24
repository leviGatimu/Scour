import 'server-only';
import { describeTask } from '@/lib/task-label';
import type { PublicVacancy } from '@/domain/recruitment';
import { kigaliToday } from '../api/http';
import { fetchInstitutionOfferings } from '../catalogue/repository';
import { publicDb } from '../db/public-client';

/**
 * Names the task behind a safe return path ("Apply for Maths teacher at X"), using public published data
 * only, so sign-in and sign-up can show the person their task will resume. Any lookup failure falls back to
 * a generic label; this is display text, never authorisation.
 */
export async function taskContext(next: string): Promise<string | null> {
  if (!next || next === '/account') return null;
  try {
    const job = /^\/jobs\/([0-9a-f-]{36})(\/apply)?$/.exec(next);
    if (job) {
      const { data } = await publicDb().rpc('public_vacancy', { p_id: job[1]! });
      const v = data as PublicVacancy | null;
      if (v) return `${job[2] ? 'Apply for' : 'Return to'} ${v.title} at ${v.institution.name}`;
    }
    const school = /^\/schools\/([a-z0-9-]{1,120})(\/introduce)?$/.exec(next);
    if (school) {
      const records = await fetchInstitutionOfferings(school[1]!, kigaliToday());
      const name = records[0]?.institution.name;
      if (name) return `${school[2] ? 'Contact' : 'Return to'} ${name}${school[2] ? ' through Scour' : ''}`;
    }
  } catch {
    // Fall through to the generic wording.
  }
  return describeTask(next);
}
