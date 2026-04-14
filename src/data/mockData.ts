import { Subject, Mark, Task, AIInsight, StudentProfile, ShareToken } from '@/types';

// ── Default blank profile — every new student starts here ──
export const defaultStudentProfile: StudentProfile = {
  uid: '',
  name: '',
  email: '',
  branch: '',
  semester: 1,
  currentCGPA: 0,
  cgpaGoal: 0,
  lastSemesterGPA: 0,
  photoURL: '',
};

export const mockAdminWhitelist = [
  'admin@university.edu',
  'hod.cs@university.edu',
  'placement@university.edu',
];

// Everything starts empty — student creates their own data
export const defaultSubjects: Subject[] = [];
export const defaultMarks: Mark[] = [];
export const defaultTasks: Task[] = [];
export const defaultInsights: AIInsight[] = [];
export const defaultShareToken: ShareToken | null = null;
