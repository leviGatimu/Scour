// Illustrative photography mapped by education level. No school in the catalogue supplied these images, so
// every use must carry an "Illustrative" label (web/public/images/stock/CREDITS.md). Frontend-only: nothing
// here is stored against a record.
import type { EducationLevel } from '@/domain/catalogue';

export interface Photo {
  /** Base path without the width suffix. */
  base: string;
  alt: string;
}

const P = (name: string, alt: string): Photo => ({ base: `/images/stock/${name}`, alt });

export const PHOTOS = {
  classroomTeacher: P('classroom-teacher', 'A pupil reads aloud to a class from a textbook'),
  teacherInstructs: P('teacher-instructs', 'A teacher holds up a worksheet in front of a class'),
  studentRuler: P('student-ruler', 'A student draws lines with a ruler on graph paper'),
  studentsGroup: P('students-group', 'Secondary students in uniform talking outside their school'),
  readersBooks: P('readers-books', 'Young learners holding up their reading books'),
  workshop: P('workshop-machines', 'A sewing workshop with rows of machines'),
  studentLaptop: P('student-laptop', 'A student working on a laptop'),
  campusBuilding: P('campus-building', 'A brick teaching building around a courtyard'),
  kigaliHills: P('kigali-hills', 'Hillside neighbourhoods of a city in Rwanda'),
  greenHills: P('green-hills', 'Green hills and farmland under a cloudy sky'),
} as const;

const BY_LEVEL: Record<EducationLevel, Photo[]> = {
  nursery: [PHOTOS.readersBooks, PHOTOS.classroomTeacher],
  primary: [PHOTOS.classroomTeacher, PHOTOS.readersBooks, PHOTOS.teacherInstructs],
  secondary: [PHOTOS.studentsGroup, PHOTOS.studentRuler, PHOTOS.teacherInstructs],
  tvet: [PHOTOS.workshop, PHOTOS.studentRuler],
  university: [PHOTOS.studentLaptop, PHOTOS.campusBuilding],
};

/** Stable choice per school, so the same school keeps the same picture across pages and visits. */
export function photoFor(level: EducationLevel, key: string): Photo {
  const list = BY_LEVEL[level] ?? [PHOTOS.classroomTeacher];
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length]!;
}

export function levelPhoto(level: EducationLevel): Photo {
  return BY_LEVEL[level]?.[0] ?? PHOTOS.classroomTeacher;
}
