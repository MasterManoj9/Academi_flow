// User & Auth Types
export interface User {
  uid: string;
  email: string;
  name: string;
  photoURL: string;
  role: 'student' | 'admin';
  isOnboarded: boolean;
  institutionId?: string;
  createdAt: Date;
}

export interface StudentProfile {
  uid: string;
  name: string;
  email: string;
  branch: string;
  semester: number;
  currentCGPA: number;
  cgpaGoal: number;
  lastSemesterGPA: number;
  photoURL: string;
}

// Share Token Types
export interface ShareToken {
  id: string;
  studentId: string;
  token: string;
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
}

// Subject & Marks Types
export interface Subject {
  id: string;
  name: string;
  code: string;
  credits: number;
  totalMaxScore: number;
  attendancePercentage: number;
}

export interface Mark {
  id: string;
  subjectId: string;
  assessmentType: 'quiz' | 'midterm' | 'assignment' | 'final';
  score: number;
  maxScore: number;
  date: Date;
}

export interface WeakSubject extends Subject {
  currentPercent: number;
  isWeak: boolean;
  minimumNeeded: number;
  minimumPercent: number;
  remainingMax: number;
  status: 'critical' | 'weak' | 'ok';
}

// Task Types
export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'inprogress' | 'done';

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: Date;
  priority: TaskPriority;
  status: TaskStatus;
  subjectId?: string;
  createdAt: Date;
}

export interface CategorizedTasks {
  overdue: Task[];
  todo: Task[];
  inProgress: Task[];
  done: Task[];
}

// Opportunity Types
export interface Opportunity {
  id: string;
  title: string;
  company: string;
  type: 'internship' | 'placement' | 'scholarship' | 'competition';
  description: string;
  eligibilityCGPA: number;
  eligibleBranches: string[];
  eligibleSemesters: number[];
  deadline: Date;
  applicationLink: string;
  postedAt: Date;
}

export interface EligibleOpportunity extends Opportunity {
  isEligible: boolean;
  ineligibleReason?: string;
}

// AI Insight Types
export type InsightType = 'attendance_risk' | 'grade_risk' | 'opportunity_match' | 'weekly_summary' | 'general';
export type InsightPriority = 'high' | 'medium' | 'low';

export interface AIInsight {
  id: string;
  studentId: string;
  type: InsightType;
  content: string;
  priority: InsightPriority;
  isRead: boolean;
  createdAt: Date;
}

// Event Attendance Ticket Types
export type EventTicketStatus = 'pending' | 'agreed' | 'rejected';
export type EventVenue = 'campus' | 'outside';

export interface EventTicket {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  eventName: string;
  purpose: string;
  timings: string;
  venue: EventVenue;
  status: EventTicketStatus;
  submittedAt: Date;
  reviewedAt?: Date;
  adminNote?: string;
}

// Admin Whitelist
export interface AdminWhitelist {
  email: string;
  institutionId: string;
  addedBy: string;
  createdAt: Date;
}
