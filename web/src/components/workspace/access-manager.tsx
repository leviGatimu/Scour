'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PERMISSIONS, PERMISSION_LABEL, type Permission } from '@/domain/account';
import { callApi, useAction } from '@/lib/action-client';
import { Button } from '../ui/button';
import { ConfirmDialog } from '../ui/dialog';
import { Checkbox, ErrorSummary, TextArea } from '../ui/form';
import { Notice } from '../ui/notice';
import { Pill } from '../ui/pill';

export interface AccessRow {
  userId: string;
  institutionId: string;
  institutionName: string;
  campusLimited: boolean;
  permissions: Permission[];
  approvedAt: string;
  revokedAt: string | null;
  role: string | null;
  isYou: boolean;
}

function Member({ row }: { row: AccessRow }) {
  const router = useRouter();
  const { run, busy, failure, success } = useAction();
  const [perms, setPerms] = useState<Permission[]>(row.permissions);
  const [reason, setReason] = useState('');
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const changed = perms.slice().sort().join() !== row.permissions.slice().sort().join();
  return (
    <li className="grid gap-4 rounded-[16px] border border-line bg-field p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-heading text-lg font-black break-words">{row.institutionName}</p>
          <p className="text-sm text-muted">
            {row.role ?? 'Role not recorded'} · member {row.userId.slice(0, 8)}
            {row.campusLimited ? ' · one campus' : ''}
            {row.isYou ? ' · this is you' : ''}
          </p>
        </div>
        {row.revokedAt ? <Pill tone="stop">Revoked</Pill> : <Pill tone="ok">Active</Pill>}
      </div>
      {failure && <ErrorSummary message={failure.message} fields={failure.fieldErrors} />}
      {success && <Notice role="status">{success}</Notice>}
      {row.revokedAt ? (
        <p className="text-sm text-muted">
          Revoked members regain access only through a new, independently approved claim.
        </p>
      ) : row.isYou ? (
        <p className="text-sm text-muted">Another reviewer must change your own access.</p>
      ) : (
        <>
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-1 text-sm font-bold">Permissions</legend>
            {PERMISSIONS.map((p) => (
              <Checkbox
                key={p}
                label={PERMISSION_LABEL[p]}
                checked={perms.includes(p)}
                onChange={(e) => setPerms(e.target.checked ? [...perms, p] : perms.filter((x) => x !== p))}
              />
            ))}
          </fieldset>
          <TextArea
            label="Reason for this change"
            hint="Recorded in the audit history. At least 10 characters."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={2000}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="teal"
              disabled={busy || !changed || perms.length === 0}
              onClick={async () => {
                const ok = await run(
                  () =>
                    callApi('memberships/permissions', {
                      body: {
                        userId: row.userId,
                        institutionId: row.institutionId,
                        permissions: perms,
                        reason,
                      },
                    }),
                  'Permissions saved.',
                );
                if (ok) {
                  setReason('');
                  router.refresh();
                }
              }}
            >
              Save permissions
            </Button>
            <Button disabled={busy} onClick={() => setConfirmRevoke(true)}>
              Revoke all access
            </Button>
          </div>
          <ConfirmDialog
            open={confirmRevoke}
            title="Revoke this member's access?"
            impact={
              <>
                They immediately lose every permission at {row.institutionName}, including access to
                introductions, applicants, CVs and invoices. Their past actions stay in the history. Restoring
                access needs a new claim.
              </>
            }
            confirmLabel="Revoke access"
            busy={busy}
            onClose={() => setConfirmRevoke(false)}
            onConfirm={async () => {
              const ok = await run(
                () =>
                  callApi('memberships/revoke', {
                    body: { userId: row.userId, institutionId: row.institutionId, reason },
                  }),
                'Access revoked.',
              );
              setConfirmRevoke(false);
              if (ok) router.refresh();
            }}
          >
            {reason.trim().length < 10 && (
              <p className="text-sm font-bold text-stop-ink">
                Write a reason of at least 10 characters first.
              </p>
            )}
          </ConfirmDialog>
        </>
      )}
    </li>
  );
}

export function AccessManager({ rows }: { rows: AccessRow[] }) {
  return (
    <ul className="grid gap-4">
      {rows.map((r) => (
        <Member key={r.userId + r.institutionId} row={r} />
      ))}
    </ul>
  );
}
