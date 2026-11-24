import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireActor, requireSameOrigin } from '@/server/auth/actor';
import { enforceBudget } from '@/server/api/budget';
import { handleError, HttpError, newRequestId } from '@/server/api/http';
import { checkRpc } from '@/server/api/action';
import { serviceDb } from '@/server/db/service-client';

const SIGNED_LINK_SECONDS = 60;
const NO_STORE = { 'Cache-Control': 'private, no-store' };

/**
 * Opens a private document. The caller's own session runs the audited authorisation check (owner, or a
 * current hiring member for a clean CV in that application); only then is a 60-second link signed.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = newRequestId();
  try {
    const { db, user } = await requireActor();
    await enforceBudget('operator', user.id);
    const id = z.uuid().safeParse((await params).id);
    const appRaw = new URL(request.url).searchParams.get('application');
    const app = appRaw ? z.uuid().safeParse(appRaw) : null;
    if (!id.success || (app && !app.success)) throw new HttpError(404, 'not_found', 'Document unavailable.');
    const { data: path, error } = await db.rpc('authorize_document_access', {
      p_document: id.data,
      p_app: app?.success ? app.data : (null as unknown as string),
    });
    checkRpc(error);
    if (!path)
      throw new HttpError(
        403,
        'not_permitted',
        'This document is unavailable. It may still be waiting for its safety check, or your access has ended.',
      );
    const service = serviceDb();
    if (!service)
      throw new HttpError(
        503,
        'document_links_unavailable',
        'Private document links are not configured here.',
        [],
        true,
      );
    const { data, error: signError } = await service.storage
      .from('private-documents')
      .createSignedUrl(String(path), SIGNED_LINK_SECONDS, { download: true });
    if (signError || !data)
      throw new HttpError(
        503,
        'document_links_unavailable',
        'The document could not be opened. Please retry.',
        [],
        true,
      );
    return NextResponse.json(
      { url: data.signedUrl, expiresInSeconds: SIGNED_LINK_SECONDS },
      { headers: NO_STORE },
    );
  } catch (e) {
    return handleError(e, requestId, 'private_document');
  }
}

/** Removes a CV from the owner's list. A CV inside a submitted application stays for that application. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('upload', user.id);
    const id = z.uuid().safeParse((await params).id);
    if (!id.success) throw new HttpError(404, 'not_found', 'Document unavailable.');
    const { data, error } = await db.rpc('remove_private_document', { p_document: id.data });
    checkRpc(error);
    const result = data as { storagePath: string | null; retainedForApplications: boolean };
    if (result.storagePath) await serviceDb()?.storage.from('private-documents').remove([result.storagePath]);
    return NextResponse.json(
      { result: { retainedForApplications: result.retainedForApplications }, requestId },
      { headers: NO_STORE },
    );
  } catch (e) {
    return handleError(e, requestId, 'private_document_delete');
  }
}
