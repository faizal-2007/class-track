import { Course } from '@/types';

export interface SubjectTemplate {
  code: string;
  name: string;
  semester: number;
  credits: number;
}

// Clean production state: ready for Program Manager & Admin manual addition or PDF-guided subject creation
export const OFFICIAL_YSET_CURRICULUM_ROADMAP: SubjectTemplate[] = [];

export function buildRoadmapCourses(): Course[] {
  return [];
}
