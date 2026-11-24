import { NextResponse } from 'next/server';
import { requireActor, requireSameOrigin } from '@/server/auth/actor';
import { enforceBudget } from '@/server/api/budget';
import { handleError, HttpError, newRequestId } from '@/server/api/http';
import { checkRpc } from '@/server/api/action';
import { DOCUMENT_TYPES, MAX_DOCUMENT_BYTES, scanDocument, sniffDocument } from '@/server/documents/scanner';

/**
 * Uploads a private CV. The file's bytes are checked before storage, registered as "pending", stored under
 * the owner's own folder with their session, then scanned. Reviewers can open it only after a clean scan.
 * File names and contents are never logged.
 */
export async function POST(request: Request) {
  const requestId = newRequestId();
  try {
    requireSameOrigin(request);
    const { db, user } = await requireActor();
    await enforceBudget('upload', user.id);
    const declared = Number(request.headers.get('content-length') ?? '0');
    if (declared > MAX_DOCUMENT_BYTES + 64 * 1024)
      throw new HttpError(413, 'file_too_large', 'Choose a file of 2 MB or less.');
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      throw new HttpError(400, 'invalid_upload', 'The upload could not be read. Choose the file again.');
    }
    const file = form.get('file');
    if (!(file instanceof File)) throw new HttpError(422, 'invalid_upload', 'Choose a CV file to upload.');
    if (file.size === 0 || file.size > MAX_DOCUMENT_BYTES)
      throw new HttpError(413, 'file_too_large', 'Choose a file of 2 MB or less.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniffDocument(bytes, file.type, file.name);
    if (!type) throw new HttpError(415, 'unsupported_file', 'Upload a PDF or Word (.docx) file.');
    const name = file.name.replace(/[^\w .()-]/g, '_').slice(0, 200) || `cv${DOCUMENT_TYPES[type].ext}`;
    const sha256 = Buffer.from(await crypto.subtle.digest('SHA-256', bytes)).toString('hex');
    const id = crypto.randomUUID();
    const { data: path, error } = await db.rpc('register_private_document', {
      p_id: id,
      p_original_name: name,
      p_content_type: type,
      p_byte_size: bytes.byteLength,
      p_sha256: sha256,
    });
    checkRpc(error);
    const upload = await db.storage
      .from('private-documents')
      .upload(String(path), bytes, { contentType: type, upsert: false });
    if (upload.error) {
      // Leave no half-registered document behind.
      await db.rpc('remove_private_document', { p_document: id });
      throw new HttpError(503, 'upload_failed', 'The file could not be stored. Please try again.', [], true);
    }
    const scan = await scanDocument(id, bytes);
    return NextResponse.json(
      { result: { id, name, scanStatus: scan }, requestId },
      { status: 201, headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (e) {
    return handleError(e, requestId, 'private_documents');
  }
}
