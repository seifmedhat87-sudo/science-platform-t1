import { PENDING_SOURCE, SAMPLE_MARKER, type Profile, type SchoolClass, type SampleRow } from "../types";

/**
 * People and classes are not book content, but they are still empty until the
 * school supplies real accounts. One sample row shows the expected shape.
 */


const now = "2026-01-01T00:00:00.000Z";

export const SAMPLE_PROFILE: SampleRow<Profile> = {
  _sample: SAMPLE_MARKER,
  id: "sample-profile",
  fullName: "SAMPLE_NOT_CONTENT",
  role: "student",
  email: "sample@example.invalid",
  classId: null,
  avatarUrl: null,
  createdAt: now,
};

export const SAMPLE_CLASS: SampleRow<SchoolClass> = {
  _sample: SAMPLE_MARKER,
  id: "sample-class",
  name: "SAMPLE_NOT_CONTENT",
  grade: "SAMPLE_NOT_CONTENT",
  teacherId: "sample-teacher",
  academicYear: "SAMPLE_NOT_CONTENT",
  studentIds: [],
};

/** Kept so a future importer can assert it always writes a pending source. */
export const DEFAULT_SOURCE = PENDING_SOURCE;
