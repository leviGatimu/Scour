// Human wording for the task a return path leads to. Used by sign-in/sign-up context and the account home.

/** A readable label for a known task path, used when there is no record name to show. */
export function describeTask(path: string): string {
  if (/^\/jobs\/[^/]+\/apply/.test(path)) return 'Finish your job application';
  if (/^\/jobs\/[^/]+$/.test(path)) return 'Return to the vacancy you were reading';
  if (/^\/schools\/[^/]+\/introduce/.test(path)) return 'Finish contacting the school';
  if (/^\/schools\//.test(path)) return 'Return to the school you were viewing';
  if (path.startsWith('/referrals')) return 'Open your school introductions';
  if (path.startsWith('/teacher')) return 'Continue in your teaching space';
  if (path.startsWith('/workspace')) return 'Continue claiming your school';
  if (path.startsWith('/school/')) return 'Open your school workspace';
  if (path.startsWith('/admin') || path.startsWith('/review')) return 'Open the staff workspace';
  if (path.startsWith('/security')) return 'Finish setting up two-factor authentication';
  return 'Continue where you left off';
}
