// T-FR25–T-FR32, UC11/UC12: the teacher recruitment journey through the real UI, local Supabase and Storage.
// Fictional people and vacancies only. Created vacancies are closed and granted roles revoked afterwards.
import { test, expect, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import {
  ORIGIN,
  assertSynthetic,
  database,
  grantMembership,
  grantStaff,
  revokeAll,
  school,
  signUp,
  verifyMfa,
  type Person,
} from './helpers';

test.use({ trace: 'off', video: 'off', screenshot: 'off', actionTimeout: 15000 });

const CONSENT = 'application-sharing-2026-10-13';
const PDF = Buffer.from('%PDF-1.4\n%synthetic recruitment fixture\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const EICAR = Buffer.from(
  '%PDF-1.4\nX5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*\n%%EOF\n',
);

function kigaliLocal(daysAhead: number) {
  return new Date(Date.now() + daysAhead * 86_400_000 + 2 * 3_600_000).toISOString().slice(0, 16);
}

async function createVacancyViaUi(page: Page, institution: string, title: string) {
  await page.goto(`/school/${institution}/jobs/new`);
  await page.getByLabel('Job title').fill(title);
  await page.getByLabel('Subject', { exact: true }).fill('Mathematics');
  await page.getByLabel('Education level').selectOption('secondary');
  await page.getByLabel('Contract').selectOption('permanent');
  await page
    .getByLabel('Requirements')
    .fill('A mathematics teaching qualification and two years of classroom experience (fictional).');
  await page.getByLabel('Application deadline (Kigali time)').fill(kigaliLocal(10));
  await page.getByRole('button', { name: 'Add a question' }).click();
  await page.getByLabel('Question 1').fill('Why do you want this role?');
  await page.getByLabel('Applicants are never charged a fee to apply, be interviewed or be hired.').check();
  await page.getByRole('button', { name: 'Submit for moderation' }).click();
  await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]{36}\?saved=submitted$/);
  return page.url().match(/jobs\/([0-9a-f-]{36})/)![1]!;
}

test('UC11/UC12: vacancy moderation, private application, school review, hire confirmation and withdrawal', async ({
  browser,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'One isolated recruitment fixture; runs on desktop only.');
  test.setTimeout(240_000);
  const db = database();
  await assertSynthetic(db);
  const s = await school(db, 'horizon-international-demo');
  const other = await school(db, 'umucyo-community-school');
  const people: Person[] = [];
  const vacancies: string[] = [];
  try {
    const hiring = await signUp(browser, 'hiring');
    const moderator = await signUp(browser, 'moderator');
    const outsider = await signUp(browser, 'outsider');
    people.push(hiring, moderator, outsider);
    await grantMembership(db, hiring.id, s.institution, ['hiring']);
    await grantMembership(db, outsider.id, other.institution, ['hiring']);
    await grantStaff(db, moderator.id, 'vacancy_moderator');
    await verifyMfa(moderator.page);

    // T-FR26: a hiring member drafts and submits; nothing is public before moderation.
    const title = `Synthetic maths teacher ${randomBytes(3).toString('hex')}`;
    const vacancy = await createVacancyViaUi(hiring.page, s.institution, title);
    vacancies.push(vacancy);
    const before = await hiring.page.request.get(`/api/v1/jobs/${vacancy}`);
    expect(before.status()).toBe(404);

    await moderator.page.goto('/admin/vacancy-reviews');
    const card = moderator.page
      .locator('section')
      .filter({ has: moderator.page.getByRole('heading', { name: `${title} (version 1)` }) });
    await card.getByLabel('Decision reason').fill('Legitimate synthetic vacancy from the named school.');
    await card.getByRole('button', { name: 'Approve and publish' }).click();
    await expect(
      moderator.page.getByRole('status').filter({ hasText: 'Approved and published.' }),
    ).toBeVisible();

    // T-FR27: published jobs appear on the job list; missing pay stays undisclosed.
    await moderator.page.goto(`/jobs?subject=${encodeURIComponent(title)}`);
    const listed = moderator.page.locator('article').filter({ hasText: title });
    await expect(listed).toHaveCount(1);
    await expect(listed.getByText('Not disclosed')).toBeVisible();

    // T-FR25/T-FR28: sign up with the intended task, create a private profile, upload a CV, apply.
    const teacher = await signUp(browser, 'teacher', `/jobs/${vacancy}/apply`);
    people.push(teacher);
    await teacher.page.getByRole('link', { name: 'Create teacher profile' }).click();
    await teacher.page.getByLabel('Name shown to schools').fill('Fictional Teacher');
    await teacher.page.getByLabel('Subjects you teach').fill('Mathematics, Physics');
    await teacher.page.getByRole('checkbox', { name: 'Secondary', exact: true }).check();
    await teacher.page.getByRole('button', { name: 'Create teacher profile' }).click();
    await expect(teacher.page).toHaveURL(new RegExp(`/jobs/${vacancy}/apply$`));
    await teacher.page
      .getByLabel('Upload a CV')
      .setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: PDF });
    await expect(teacher.page.getByText('cv.pdf uploaded. It passed the safety check.')).toBeVisible();
    await teacher.page
      .getByLabel('Why do you want this role?')
      .fill('I enjoy teaching mathematics (synthetic).');
    await teacher.page.getByLabel(/I want to send this application to/).check();
    await teacher.page.getByRole('button', { name: 'Send application' }).click();
    await expect(teacher.page).toHaveURL(/\/teacher\/applications\/[0-9a-f-]{36}\?submitted=1$/);
    const appId = teacher.page.url().match(/applications\/([0-9a-f-]{36})/)![1]!;
    await teacher.page.goto(`/teacher/applications/${appId}`);
    await expect(teacher.page.getByText('Received').first()).toBeVisible();

    const cv = (
      await db.query("select id from public.private_documents where owner_id=$1 and scan_status='clean'", [
        teacher.id,
      ])
    ).rows[0].id as string;

    // Duplicate applications are refused by the database, not just the form.
    const duplicate = await teacher.page.request.post(`/api/v1/jobs/${vacancy}/applications`, {
      headers: ORIGIN,
      data: {
        cvDocumentId: cv,
        answers: ['Again'],
        consentVersion: CONSENT,
        idempotencyKey: crypto.randomUUID(),
      },
    });
    expect(duplicate.status()).toBe(409);

    // T-FR28/T-FR32: an unsafe file fails the safety check and cannot be sent.
    await teacher.page.goto('/teacher/profile');
    await teacher.page
      .getByLabel('Upload a CV')
      .setInputFiles({ name: 'unsafe.pdf', mimeType: 'application/pdf', buffer: EICAR });
    await expect(teacher.page.getByText(/unsafe\.pdf uploaded\. It failed the safety check/)).toBeVisible();
    const unsafe = (
      await db.query("select id from public.private_documents where owner_id=$1 and scan_status='rejected'", [
        teacher.id,
      ])
    ).rows[0].id as string;

    // T-FR29/T-FR32: only this school's hiring staff see the applicant and CV.
    const outsiderPage = await outsider.page.goto(`/school/${s.institution}/applications/${appId}`);
    expect(outsiderPage?.status()).toBe(404);
    const outsiderCv = await outsider.page.request.get(
      `/api/v1/private-documents/${cv}?application=${appId}`,
    );
    expect(outsiderCv.status()).toBe(403);
    const hiringCv = await hiring.page.request.get(`/api/v1/private-documents/${cv}?application=${appId}`);
    expect(hiringCv.status()).toBe(200);
    expect((await hiringCv.json()).expiresInSeconds).toBe(60);

    await hiring.page.goto(`/school/${s.institution}/applications/${appId}`);
    for (const [click, next] of [
      ['Start review', 'Shortlist'],
      ['Shortlist', 'Record an offer'],
      ['Record an offer', 'Record as hired'],
    ] as const) {
      await hiring.page.getByRole('button', { name: click, exact: true }).click();
      await expect(hiring.page.getByRole('button', { name: next, exact: true })).toBeVisible();
    }
    await hiring.page.getByRole('button', { name: 'Record as hired', exact: true }).click();
    await expect(hiring.page.getByText('Your school reported this hire.')).toBeVisible();
    const marker = `internal-note-${randomBytes(4).toString('hex')}`;
    await hiring.page.getByLabel('Add a private note').fill(marker);
    await hiring.page.getByRole('button', { name: 'Save note' }).click();
    await expect(hiring.page.getByText(marker)).toBeVisible();

    // T-FR30/T-FR31: the teacher sees visible updates only, and confirms the school-reported hire separately.
    await teacher.page.goto(`/teacher/applications/${appId}`);
    await expect(teacher.page.getByText('Not confirmed by you yet')).toBeVisible();
    await expect(teacher.page.getByText(marker)).toHaveCount(0);
    await teacher.page.getByRole('button', { name: 'Yes, I am employed in this role' }).click();
    await expect(teacher.page.getByText('You confirmed employment')).toBeVisible();
    await hiring.page.reload();
    await expect(hiring.page.getByText('The teacher confirmed their employment.')).toBeVisible();

    // Second vacancy: a rejected file cannot be submitted; the teacher applies with a safe CV and withdraws.
    const second = await hiring.page.request.post(`/api/v1/school/${s.institution}/jobs`, {
      headers: ORIGIN,
      data: {
        campusId: null,
        submit: true,
        fields: {
          title: `Synthetic physics teacher ${randomBytes(3).toString('hex')}`,
          subject: 'Physics',
          level: 'secondary',
          contract: 'fixed_term',
          requirements: 'Physics teaching qualification (fictional requirement).',
          description: null,
          questions: [],
          deadline: new Date(Date.now() + 9 * 86_400_000).toISOString(),
          salaryMinMinor: '300000',
          salaryMaxMinor: null,
          salaryCurrency: 'RWF',
          salaryPeriod: 'month',
          noApplicantFee: true,
        },
      },
    });
    expect(second.status()).toBe(201);
    const secondResult = (await second.json()).result as { vacancyId: string; versionId: string };
    vacancies.push(secondResult.vacancyId);
    const approved = await moderator.page.request.post('/api/v1/admin/vacancies', {
      headers: ORIGIN,
      data: {
        versionId: secondResult.versionId,
        decision: 'approve',
        reason: 'Legitimate synthetic vacancy, checked.',
      },
    });
    expect(approved.status()).toBe(200);
    const unsafeApply = await teacher.page.request.post(
      `/api/v1/jobs/${secondResult.vacancyId}/applications`,
      {
        headers: ORIGIN,
        data: {
          cvDocumentId: unsafe,
          answers: [],
          consentVersion: CONSENT,
          idempotencyKey: crypto.randomUUID(),
        },
      },
    );
    expect(unsafeApply.status()).toBe(422);
    const applied = await teacher.page.request.post(`/api/v1/jobs/${secondResult.vacancyId}/applications`, {
      headers: ORIGIN,
      data: { cvDocumentId: cv, answers: [], consentVersion: CONSENT, idempotencyKey: crypto.randomUUID() },
    });
    expect(applied.status()).toBe(201);
    const secondApp = (await applied.json()).result.id as string;
    await teacher.page.goto(`/teacher/applications/${secondApp}`);
    await teacher.page.getByRole('button', { name: 'Withdraw application' }).click();
    await teacher.page.getByRole('dialog').getByRole('button', { name: 'Withdraw', exact: true }).click();
    await expect(teacher.page.getByText('Withdrawn by you').first()).toBeVisible();
    await teacher.page.reload();
    await expect(teacher.page.getByText('Withdrawn by you').first()).toBeVisible();
  } finally {
    if (vacancies.length)
      await db.query(
        "update public.vacancies set status='closed',status_reason='Synthetic browser test finished.',version=version+1 where id=any($1) and status='published'",
        [vacancies],
      );
    await revokeAll(
      db,
      people.map((p) => p.id),
    );
    for (const p of people) await p.context.close();
    await db.end();
  }
});
