-- Read-only: lists published demo (synthetic) offerings for rehearsal.
select
  i.name            as school_name,
  c.name            as campus,
  o.programme_name  as programme,
  o.level::text     as education_level,
  o.id              as offering_id
from public.offerings o
join public.institutions i on i.id = o.institution_id
join public.campuses c     on c.id = o.campus_id
where o.status = 'published'
  and i.status = 'published'
  and i.environment = 'synthetic'
order by i.name, o.programme_name, o.id;