// T-FR25–T-FR32: teacher recruitment boundaries at the database. Rolled back except the deadline race,
// which needs two committed connections (residue is synthetic and its vacancy is closed afterwards).
import { afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { pool, world, seedWorld, rejects, type World, type Person } from './module-helpers';

afterAll(() => pool.end());

const PROFILE = {
  displayName: 'Fictional Teacher',
  headline: 'Mathematics teacher (synthetic)',
  subjects: ['Mathematics', 'Physics'],
  levels: ['secondary'],
  experienceYears: 6,
  preferredAreas: ['kigali/kicukiro'],
};

const VACANCY = (deadlineDays = 30) => ({
  title: 'Mathematics teacher (synthetic)',
  subject: 'Mathematics',
  level: 'secondary',
  contract: 'fixed_term',
  requirements: 'Degree in mathematics education and two years of classroom experience (fictional).',
  questions: ['Why do you want to teach at this school?'],
  deadline: new Date(Date.now() + deadlineDays * 86400_000).toISOString(),
  noApplicantFee: true,
});

async function teacherWithCv(w: World, who: Person = 'teacher', clean = true) {
  await w.as(who);
  await w.c.query('select public.save_teacher_profile($1,null)', [PROFILE]);
  await w.c.query(
    "select public.add_teacher_qualification('BEd Mathematics','Fictional College',2018::smallint)",
  );
  const doc = crypto.randomUUID();
  await w.c.query("select public.register_private_document($1,'cv.pdf','application/pdf',2048,$2)", [
    doc,
    'a'.repeat(64),
  ]);
  if (clean) {
    await w.owner();
    await w.c.query('set local role service_role');
    await w.c.query("select public.record_document_scan($1,true,'synthetic-test')", [doc]);
  }
  return doc;
}

async function publishedVacancy(w: World, fields: Record<string, unknown> = VACANCY()) {
  await w.as('hiring');
  const saved = (
    await w.c.query('select public.save_vacancy_draft(null,$1,null,$2,true) s', [
      w.school.institution,
      fields,
    ])
  ).rows[0].s;
  await w.as('moderator', 'aal2');
  await w.c.query(
    "select public.moderate_vacancy_version($1,'approve','Legitimate synthetic vacancy checked.')",
    [saved.versionId],
  );
  return saved.vacancyId as string;
}

const apply = (w: World, vacancy: string, doc: string, key = crypto.randomUUID()) =>
  w.c.query("select public.submit_application($1,$2,$3,'application-sharing-2026-10-13',$4) a", [
    vacancy,
    doc,
    JSON.stringify(['I enjoy teaching mathematics (synthetic).']),
    key,
  ]);

async function appVersion(w: World, id: string) {
  await w.owner();
  return (await w.c.query('select version from public.teacher_applications where id=$1', [id])).rows[0]
    .version as number;
}

describe('FR25 private teacher profile', () => {
  it('keeps profiles private and credentials self-reported', () =>
    world(async (w) => {
      await teacherWithCv(w);
      await w.as('teacher');
      const ws = (await w.c.query('select public.teacher_workspace() w')).rows[0].w;
      expect(ws.qualifications[0].evidenceStatus).toBe('self_reported');
      for (const who of ['otherTeacher', 'hiring', null] as const) {
        await w.as(who);
        await rejects(w.c, async () => w.c.query('select * from public.teacher_profiles'), ['42501']);
      }
      await w.as('otherTeacher');
      expect((await w.c.query('select public.teacher_workspace() w')).rows[0].w.profile).toBeNull();
      await w.owner();
      await rejects(
        w.c,
        async () => w.c.query("update public.teacher_qualifications set evidence_status='verified'"),
        ['23514'],
      );
    }));
});

describe('FR26 vacancy creation and moderation', () => {
  it('needs hiring permission for the right school and a valid deadline', () =>
    world(async (w) => {
      for (const who of ['teacher', 'admissions', 'otherSchool'] as const) {
        await w.as(who);
        await rejects(
          w.c,
          async () =>
            w.c.query('select public.save_vacancy_draft(null,$1,null,$2,true)', [
              w.school.institution,
              VACANCY(),
            ]),
          ['42501'],
        );
      }
      await w.as('hiring');
      await rejects(
        w.c,
        async () =>
          w.c.query('select public.save_vacancy_draft(null,$1,null,$2,true)', [
            w.school.institution,
            VACANCY(-1),
          ]),
        ['23514'],
      );
      await rejects(
        w.c,
        async () =>
          w.c.query('select public.save_vacancy_draft(null,$1,null,$2,true)', [
            w.school.institution,
            { ...VACANCY(), noApplicantFee: false },
          ]),
        ['23514'],
      );
    }));

  it('does not advertise drafts, submissions or cancelled vacancies; moderators are independent', () =>
    world(async (w) => {
      await w.as('hiring');
      const s = (
        await w.c.query('select public.save_vacancy_draft(null,$1,null,$2,true) s', [
          w.school.institution,
          VACANCY(),
        ])
      ).rows[0].s;
      await w.as(null);
      expect((await w.c.query('select public.public_vacancy($1) v', [s.vacancyId])).rows[0].v).toBeNull();
      await w.as('hiring', 'aal2');
      await rejects(
        w.c,
        async () =>
          w.c.query("select public.moderate_vacancy_version($1,'approve','Approving my own vacancy.')", [
            s.versionId,
          ]),
        ['42501'],
      );
      await w.as('moderator', 'aal1');
      await rejects(
        w.c,
        async () =>
          w.c.query("select public.moderate_vacancy_version($1,'approve','Approving without MFA.')", [
            s.versionId,
          ]),
        ['42501'],
      );
      await w.as('moderator', 'aal2');
      await w.c.query(
        "select public.moderate_vacancy_version($1,'approve','Legitimate synthetic vacancy checked.')",
        [s.versionId],
      );
      await w.as(null);
      expect((await w.c.query('select public.public_vacancy($1) v', [s.vacancyId])).rows[0].v.open).toBe(
        true,
      );
      await w.owner();
      const ver = (await w.c.query('select version from public.vacancies where id=$1', [s.vacancyId])).rows[0]
        .version;
      await w.as('hiring');
      await w.c.query(
        "select public.close_vacancy($1,$2,'cancelled','Position no longer funded (synthetic).')",
        [s.vacancyId, ver],
      );
      await w.as(null);
      expect((await w.c.query('select public.public_vacancy($1) v', [s.vacancyId])).rows[0].v).toBeNull();
    }));
});

describe('FR27 public job discovery', () => {
  it('lists published jobs with real facts and keeps missing pay undisclosed', () =>
    world(async (w) => {
      const id = await publishedVacancy(w);
      await w.as(null);
      const list = (
        await w.c.query(
          "select public.public_vacancies(p_subject=>'mathem',p_level=>'secondary',p_institution_slug=>'amahoro-learning-academy') l",
        )
      ).rows[0].l;
      const job = list.find((j: { id: string }) => j.id === id);
      expect(job).toEqual(expect.objectContaining({ subject: 'Mathematics', salary: null, open: true }));
      expect(job.institution.slug).toBe('amahoro-learning-academy');
      const other = (
        await w.c.query("select public.public_vacancies(p_institution_slug=>'umucyo-community-school') l")
      ).rows[0].l;
      expect(other.some((j: { id: string }) => j.id === id)).toBe(false);
      expect(JSON.stringify(list)).not.toMatch(/example\.invalid/);
    }));
});

describe('FR28 application submission and snapshot', () => {
  it('creates one application per retry, rejects duplicates and closed vacancies', () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w);
      await w.as('teacher');
      const key = crypto.randomUUID();
      const first = (await apply(w, vacancy, doc, key)).rows[0].a;
      expect((await apply(w, vacancy, doc, key)).rows[0].a).toEqual(
        expect.objectContaining({ id: first.id, replayed: true }),
      );
      await rejects(w.c, async () => apply(w, vacancy, doc), ['23505']);
    }));

  it('keeps the submitted snapshot after profile and vacancy edits', () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w);
      await w.as('teacher');
      const app = (await apply(w, vacancy, doc)).rows[0].a.id;
      await w.c.query('select public.save_teacher_profile($1,1)', [
        { ...PROFILE, displayName: 'Renamed Teacher' },
      ]);
      await w.as('hiring');
      const s = (
        await w.c.query('select public.save_vacancy_draft($1,$2,null,$3,true) s', [
          vacancy,
          w.school.institution,
          { ...VACANCY(), requirements: 'Changed requirements after applications arrived (fictional).' },
        ])
      ).rows[0].s;
      await w.as('moderator', 'aal2');
      await w.c.query(
        "select public.moderate_vacancy_version($1,'approve','Updated synthetic requirements.')",
        [s.versionId],
      );
      await w.as('hiring');
      const detail = (await w.c.query('select public.school_application_detail($1) d', [app])).rows[0].d;
      expect(detail.snapshot.displayName).toBe('Fictional Teacher');
      expect(detail.appliedToVersion).toBe(1);
      await w.as('teacher');
      expect(
        (await w.c.query('select public.teacher_application_detail($1) d', [app])).rows[0].d
          .vacancyChangedSinceApplying,
      ).toBe(true);
      await w.owner();
      await rejects(
        w.c,
        async () => w.c.query("update public.teacher_applications set answers='[]' where id=$1", [app]),
        ['42501'],
      );
    }));

  it("refuses files that failed scanning and someone else's CV", () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const mine = await teacherWithCv(w, 'teacher', false);
      await w.owner();
      await w.c.query('set local role service_role');
      await w.c.query("select public.record_document_scan($1,false,'synthetic-test')", [mine]);
      await w.as('teacher');
      await rejects(w.c, async () => apply(w, vacancy, mine), ['23514']);
      const theirs = await teacherWithCv(w, 'otherTeacher');
      await w.as('teacher');
      await rejects(w.c, async () => apply(w, vacancy, theirs), ['23514']);
      await w.as('teacher');
      await rejects(
        w.c,
        async () => w.c.query("select public.record_document_scan($1,true,'synthetic-test')", [mine]),
        ['42501'],
      );
    }));
});

describe('FR29 school applicant review', () => {
  it('scopes applicants to the hiring school, enforces transitions and keeps notes private', () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w);
      await w.as('teacher');
      const app = (await apply(w, vacancy, doc)).rows[0].a.id;
      for (const who of ['otherSchool', 'admissions', 'otherTeacher'] as const) {
        await w.as(who);
        await rejects(w.c, async () => w.c.query('select public.school_application_detail($1)', [app]), [
          '42501',
        ]);
        expect(
          (await w.c.query('select public.authorize_document_access($1,$2) p', [doc, app])).rows[0].p,
        ).toBeNull();
      }
      await w.as('hiring');
      await rejects(
        w.c,
        async () => w.c.query("select public.transition_application($1,1,'hired',null)", [app]),
        ['40001'],
      );
      await w.c.query("select public.transition_application($1,1,'under_review',null)", [app]);
      await rejects(
        w.c,
        async () => w.c.query("select public.transition_application($1,1,'shortlisted',null)", [app]),
        ['40001'],
      );
      await w.c.query("select public.add_application_note($1,'Strong classroom examples (internal).')", [
        app,
      ]);
      await w.as('teacher');
      const mine = (await w.c.query('select public.teacher_application_detail($1) d', [app])).rows[0].d;
      expect(JSON.stringify(mine)).not.toContain('internal');
      expect(mine.applicationStatus).toBe('under_review');
      // Self-granting hiring authority through table writes is impossible.
      await rejects(
        w.c,
        async () =>
          w.c.query(
            "insert into public.school_memberships(user_id,institution_id,approved_by,permissions) values(auth.uid(),$1,auth.uid(),array['hiring'])",
            [w.school.institution],
          ),
        ['42501'],
      );
    }));
});

describe('FR30/FR31 progress, withdrawal and outcomes', () => {
  it('lets teachers see only their own applications, withdraw, and keep records after closure', () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w);
      await w.as('teacher');
      const app = (await apply(w, vacancy, doc)).rows[0].a.id;
      await w.as('otherTeacher');
      await rejects(w.c, async () => w.c.query('select public.teacher_application_detail($1)', [app]), [
        '42501',
      ]);
      expect((await w.c.query('select public.teacher_applications_list() l')).rows[0].l).toEqual([]);
      await w.owner();
      const ver = (await w.c.query('select version from public.vacancies where id=$1', [vacancy])).rows[0]
        .version;
      await w.as('hiring');
      await w.c.query(
        "select public.close_vacancy($1,$2,'closed','Enough applications received (synthetic).')",
        [vacancy, ver],
      );
      await w.as('teacher');
      const list = (await w.c.query('select public.teacher_applications_list() l')).rows[0].l;
      expect(list[0]).toEqual(
        expect.objectContaining({ applicationId: app, status: 'closed', applicationStatus: 'received' }),
      );
      await w.c.query("select public.withdraw_application($1,$2,'Accepted another post.')", [
        app,
        await appVersion(w, app),
      ]);
      await w.as('teacher');
      expect(
        (await w.c.query('select public.teacher_application_detail($1) d', [app])).rows[0].d
          .applicationStatus,
      ).toBe('withdrawn');
    }));

  it('distinguishes a school-reported hire from teacher confirmation, and cancellation from rejection', () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w);
      await w.as('teacher');
      const app = (await apply(w, vacancy, doc)).rows[0].a.id;
      await w.as('hiring');
      for (const to of ['under_review', 'shortlisted', 'offer', 'hired'])
        await w.c.query('select public.transition_application($1,$2,$3,null)', [
          app,
          await appVersion(w, app),
          to,
        ]);
      await w.as('teacher');
      expect(
        (await w.c.query('select public.teacher_application_detail($1) d', [app])).rows[0].d.hireConfirmation,
      ).toBeNull();
      await w.c.query("select public.confirm_hire($1,'confirmed_employment',null)", [app]);
      await w.as('hiring');
      expect(
        (await w.c.query('select public.school_application_detail($1) d', [app])).rows[0].d.hireConfirmation,
      ).toBe('confirmed_employment');
    }));

  it('marks active applications as vacancy cancelled, not rejected', () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w);
      await w.as('teacher');
      const app = (await apply(w, vacancy, doc)).rows[0].a.id;
      await w.owner();
      const ver = (await w.c.query('select version from public.vacancies where id=$1', [vacancy])).rows[0]
        .version;
      await w.as('hiring');
      await w.c.query("select public.close_vacancy($1,$2,'cancelled','Budget withdrawn (synthetic).')", [
        vacancy,
        ver,
      ]);
      await w.as('teacher');
      const d = (await w.c.query('select public.teacher_application_detail($1) d', [app])).rows[0].d;
      expect(d.applicationStatus).toBe('vacancy_cancelled');
      expect(d.updates.at(-1).message).toContain('Budget withdrawn');
    }));
});

describe('FR32 private document access', () => {
  it('requires a clean scan and current hiring permission, and audits access', () =>
    world(async (w) => {
      const vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w, 'teacher', false);
      await w.as('teacher');
      const app = (await apply(w, vacancy, doc)).rows[0].a.id;
      await w.as('hiring');
      expect(
        (await w.c.query('select public.authorize_document_access($1,$2) p', [doc, app])).rows[0].p,
      ).toBeNull();
      await w.owner();
      await w.c.query('set local role service_role');
      await w.c.query("select public.record_document_scan($1,true,'synthetic-test')", [doc]);
      await w.as('hiring');
      expect(
        (await w.c.query('select public.authorize_document_access($1,$2) p', [doc, app])).rows[0].p,
      ).toMatch(/^[0-9a-f-]+\/[0-9a-f-]+$/);
      await w.owner();
      await w.c.query('update public.school_memberships set revoked_at=now() where user_id=$1', [
        w.id.hiring,
      ]);
      await w.as('hiring');
      expect(
        (await w.c.query('select public.authorize_document_access($1,$2) p', [doc, app])).rows[0].p,
      ).toBeNull();
      await w.as(null);
      await rejects(
        w.c,
        async () => w.c.query('select public.authorize_document_access($1,$2)', [doc, app]),
        ['42501'],
      );
      await w.owner();
      const audit = (
        await w.c.query('select action from scour_private.audit_events where entity_id=$1 order by id', [doc])
      ).rows.map((r) => r.action);
      expect(audit).toEqual(expect.arrayContaining(['document_access_granted', 'document_access_denied']));
    }));
});

describe('deadline race (committed synthetic rows)', () => {
  it('either accepts before closing or refuses after; never both silently', async () => {
    const c = await pool.connect();
    let vacancy = '';
    let ids: Record<Person, string>;
    try {
      await c.query('begin');
      const w = { ...(await seedWorld(c, 'icyizere-academy')), c } as World;
      ids = w.id;
      vacancy = await publishedVacancy(w);
      const doc = await teacherWithCv(w);
      await w.owner();
      await c.query('commit');
      const [closer, applicant] = await Promise.all([pool.connect(), pool.connect()]);
      const claims = (sub: string) => JSON.stringify({ sub, role: 'authenticated', aal: 'aal1' });
      try {
        await closer.query('begin');
        await closer.query("select set_config('request.jwt.claims',$1,true)", [claims(ids.hiring)]);
        await closer.query('set local role authenticated');
        const ver = (await pool.query('select version from public.vacancies where id=$1', [vacancy])).rows[0]
          .version;
        await closer.query(
          "select public.close_vacancy($1,$2,'closed','Closing during a submission (synthetic).')",
          [vacancy, ver],
        );
        await applicant.query('begin');
        await applicant.query("select set_config('request.jwt.claims',$1,true)", [claims(ids.teacher)]);
        await applicant.query("set local lock_timeout='3s'");
        await applicant.query('set local role authenticated');
        const attempt = applicant
          .query(
            "select public.submit_application($1,$2,'[\"Race answer (synthetic).\"]','application-sharing-2026-10-13',$3)",
            [vacancy, doc, crypto.randomUUID()],
          )
          .then(
            () => 'accepted',
            (e: { code: string }) => e.code,
          );
        await closer.query('commit');
        expect(await attempt).toBe('40001');
        await applicant.query('rollback');
        expect(
          (
            await pool.query('select count(*)::int n from public.teacher_applications where vacancy_id=$1', [
              vacancy,
            ])
          ).rows[0].n,
        ).toBe(0);
      } finally {
        closer.release();
        applicant.release();
      }
    } finally {
      c.release();
      if (vacancy) {
        await pool.query(
          'update public.school_memberships set revoked_at=now() where user_id=any($1) and revoked_at is null',
          [Object.values(ids!)],
        );
        await pool.query(
          'update scour_private.staff_roles set revoked_at=now() where user_id=any($1) and revoked_at is null',
          [Object.values(ids!)],
        );
      }
    }
  });
});

void pg;

describe('private document storage policy (regression: owner uploads were refused)', () => {
  it('lets only the owner upload once into their own registered, pending path', () =>
    world(async (w) => {
      await w.as('teacher');
      const doc = crypto.randomUUID();
      const path = (
        await w.c.query("select public.register_private_document($1,'cv.pdf','application/pdf',20,$2) p", [
          doc,
          'b'.repeat(64),
        ])
      ).rows[0].p as string;
      const put = (name: string) =>
        w.c.query(
          "insert into storage.objects(bucket_id,name,owner_id) values('private-documents',$1,auth.uid()::text)",
          [name],
        );
      await w.as('otherTeacher');
      await rejects(w.c, async () => put(path), ['42501']);
      await w.as('teacher');
      await rejects(w.c, async () => put(`${w.id.teacher}/${crypto.randomUUID()}`), ['42501']);
      await put(path);
      await rejects(w.c, async () => put(path), ['42501', '23505']);
    }));
});
