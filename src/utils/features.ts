import { Subject, Mark, Task, Opportunity, StudentProfile, WeakSubject, CategorizedTasks, EligibleOpportunity } from '@/types';

// ==========================================
// FEATURE 3: WHAT-IF CGPA SIMULATOR
// ==========================================

export const getCurrentScore = (marks: Mark[], subjectId: string): number => {
  return marks
    .filter(m => m.subjectId === subjectId)
    .reduce((sum, m) => sum + m.score, 0);
};

export const getMaxScoreSoFar = (marks: Mark[], subjectId: string): number => {
  return marks
    .filter(m => m.subjectId === subjectId)
    .reduce((sum, m) => sum + m.maxScore, 0);
};

export const calculateGradePoint = (percentage: number): number => {
  if (percentage >= 90) return 10;
  if (percentage >= 80) return 9;
  if (percentage >= 70) return 8;
  if (percentage >= 60) return 7;
  if (percentage >= 50) return 6;
  if (percentage >= 40) return 5;
  return 0;
};

export const simulateCGPA = (
  subjects: Subject[],
  currentMarks: Mark[],
  hypotheticalScores: Record<string, number>
): number => {
  let totalWeighted = 0;
  let totalCredits = 0;

  subjects.forEach(subject => {
    const currentScore = getCurrentScore(currentMarks, subject.id);
    const maxSoFar = getMaxScoreSoFar(currentMarks, subject.id);
    const remainingMax = subject.totalMaxScore - maxSoFar;
    
    // Use hypothetical score if provided, else assume same percentage in remaining
    const hypotheticalRemaining = hypotheticalScores[subject.id] !== undefined
      ? hypotheticalScores[subject.id]
      : (maxSoFar > 0 ? (currentScore / maxSoFar) * remainingMax : 0);
    
    const totalScore = currentScore + hypotheticalRemaining;
    const percentage = (totalScore / subject.totalMaxScore) * 100;
    const gradePoint = calculateGradePoint(percentage);

    totalWeighted += gradePoint * subject.credits;
    totalCredits += subject.credits;
  });

  return totalCredits > 0 ? Number((totalWeighted / totalCredits).toFixed(2)) : 0;
};

export const calculateCurrentCGPA = (subjects: Subject[], marks: Mark[]): number => {
  let totalWeighted = 0;
  let totalCredits = 0;

  subjects.forEach(subject => {
    const currentScore = getCurrentScore(marks, subject.id);
    const maxSoFar = getMaxScoreSoFar(marks, subject.id);
    
    if (maxSoFar === 0) return;
    
    const percentage = (currentScore / maxSoFar) * 100;
    const gradePoint = calculateGradePoint(percentage);

    totalWeighted += gradePoint * subject.credits;
    totalCredits += subject.credits;
  });

  return totalCredits > 0 ? Number((totalWeighted / totalCredits).toFixed(2)) : 0;
};

// ==========================================
// FEATURE 4: URGENCY SCORE ALGORITHM
// ==========================================

export const calculateUrgencyScore = (task: Task): number => {
  const now = new Date();
  const due = new Date(task.dueDate);
  const daysUntilDue = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

  const priorityWeight = 
    task.priority === 'high' ? 3 :
    task.priority === 'medium' ? 2 : 1;

  const timeScore = 
    daysUntilDue < 0 ? 20 :  // overdue
    daysUntilDue < 1 ? 10 :   // due today
    daysUntilDue < 3 ? 5 :    // due soon
    daysUntilDue < 7 ? 2 : 0; // this week

  return priorityWeight + timeScore;
};

export const getUrgencyBadge = (score: number): { label: string; color: string; emoji: string } => {
  if (score >= 20) return { label: 'OVERDUE', color: 'bg-red-500', emoji: '🔴' };
  if (score >= 10) return { label: 'Due Today', color: 'bg-red-400', emoji: '🚨' };
  if (score >= 7) return { label: 'Due Soon', color: 'bg-orange-500', emoji: '🟠' };
  if (score >= 4) return { label: 'This Week', color: 'bg-yellow-500', emoji: '🟡' };
  return { label: 'On Track', color: 'bg-green-500', emoji: '🟢' };
};

export const sortTasksByUrgency = (tasks: Task[]): Task[] => {
  return [...tasks].sort((a, b) => calculateUrgencyScore(b) - calculateUrgencyScore(a));
};

// ==========================================
// FEATURE 5: AUTO OVERDUE DETECTION
// ==========================================

export const categorizeTasks = (tasks: Task[]): CategorizedTasks => {
  const now = new Date();
  
  return {
    overdue: tasks.filter(t => 
      new Date(t.dueDate) < now && t.status !== 'done'
    ),
    todo: tasks.filter(t => 
      new Date(t.dueDate) >= now && t.status === 'todo'
    ),
    inProgress: tasks.filter(t => 
      new Date(t.dueDate) >= now && t.status === 'inprogress'
    ),
    done: tasks.filter(t => t.status === 'done'),
  };
};

export const getDaysOverdue = (dueDate: Date): number => {
  const now = new Date();
  const due = new Date(dueDate);
  return Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
};

// ==========================================
// FEATURE 6: ELIGIBILITY AUTO-FILTER
// ==========================================

export const filterEligibleOpportunities = (
  opportunities: Opportunity[],
  studentProfile: StudentProfile
): EligibleOpportunity[] => {
  return opportunities.map(opp => {
    // Check CGPA requirement
    const cgpaMatch = studentProfile.currentCGPA >= opp.eligibilityCGPA;

    // Check branch requirement (empty array means all branches)
    const branchMatch = 
      opp.eligibleBranches.length === 0 ||
      opp.eligibleBranches.includes(studentProfile.branch);

    // Check semester requirement (empty array means all semesters)
    const semesterMatch = 
      opp.eligibleSemesters.length === 0 ||
      opp.eligibleSemesters.includes(studentProfile.semester);

    // Check deadline not passed
    const deadlineValid = new Date(opp.deadline) > new Date();

    const isEligible = cgpaMatch && branchMatch && semesterMatch && deadlineValid;
    
    let ineligibleReason: string | undefined;
    if (!isEligible) {
      if (!deadlineValid) ineligibleReason = 'Deadline passed';
      else if (!cgpaMatch) ineligibleReason = `Requires ${opp.eligibilityCGPA} CGPA`;
      else if (!branchMatch) ineligibleReason = 'Not open for your branch';
      else if (!semesterMatch) ineligibleReason = 'Not for your semester';
    }

    return {
      ...opp,
      isEligible,
      ineligibleReason,
    };
  });
};

export const getDaysUntilDeadline = (deadline: Date): number => {
  const now = new Date();
  const due = new Date(deadline);
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
};

// ==========================================
// FEATURE 8: WEAK SUBJECT RADAR
// ==========================================

export const detectWeakSubjects = (
  subjects: Subject[],
  marksData: Mark[]
): WeakSubject[] => {
  return subjects
    .map(subject => {
      const subjectMarks = marksData.filter(m => m.subjectId === subject.id);

      const scored = subjectMarks.reduce((sum, m) => sum + m.score, 0);
      const maxSoFar = subjectMarks.reduce((sum, m) => sum + m.maxScore, 0);

      const currentPercent = maxSoFar > 0 ? (scored / maxSoFar) * 100 : 0;
      const isWeak = currentPercent < 50;

      // Calculate minimum needed in remaining assessments to pass (60%)
      const remainingMax = subject.totalMaxScore - maxSoFar;
      const targetScore = subject.totalMaxScore * 0.60;
      const minimumNeeded = Math.max(0, targetScore - scored);
      const minimumPercent = remainingMax > 0 ? (minimumNeeded / remainingMax) * 100 : 0;

      const status: 'critical' | 'weak' | 'ok' = 
        currentPercent < 40 ? 'critical' :
        currentPercent < 50 ? 'weak' : 'ok';

      return {
        ...subject,
        currentPercent: Math.round(currentPercent),
        isWeak,
        minimumNeeded: Math.ceil(minimumNeeded),
        minimumPercent: Math.ceil(minimumPercent),
        remainingMax,
        status,
      };
    })
    .filter(s => s.isWeak)
    .sort((a, b) => a.currentPercent - b.currentPercent);
};

export const getAllSubjectsWithStatus = (
  subjects: Subject[],
  marksData: Mark[]
): WeakSubject[] => {
  return subjects.map(subject => {
    const subjectMarks = marksData.filter(m => m.subjectId === subject.id);

    const scored = subjectMarks.reduce((sum, m) => sum + m.score, 0);
    const maxSoFar = subjectMarks.reduce((sum, m) => sum + m.maxScore, 0);

    const currentPercent = maxSoFar > 0 ? (scored / maxSoFar) * 100 : 0;
    const isWeak = currentPercent < 50;

    const remainingMax = subject.totalMaxScore - maxSoFar;
    const targetScore = subject.totalMaxScore * 0.60;
    const minimumNeeded = Math.max(0, targetScore - scored);
    const minimumPercent = remainingMax > 0 ? (minimumNeeded / remainingMax) * 100 : 0;

    const status: 'critical' | 'weak' | 'ok' = 
      currentPercent < 40 ? 'critical' :
      currentPercent < 50 ? 'weak' : 'ok';

    return {
      ...subject,
      currentPercent: Math.round(currentPercent),
      isWeak,
      minimumNeeded: Math.ceil(minimumNeeded),
      minimumPercent: Math.ceil(minimumPercent),
      remainingMax,
      status,
    };
  });
};

// ==========================================
// FEATURE 1: MENTOR SHARE LINK
// ==========================================

export const generateShareToken = (): string => {
  return crypto.randomUUID();
};

export const getExpiryCountdown = (expiresAt: Date): string => {
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diffMs = expiry.getTime() - now.getTime();
  
  if (diffMs <= 0) return 'Expired';
  
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days > 0) return `Expires in ${days} day${days > 1 ? 's' : ''}`;
  
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours > 0) return `Expires in ${hours} hour${hours > 1 ? 's' : ''}`;
  
  const minutes = Math.floor(diffMs / (1000 * 60));
  return `Expires in ${minutes} minute${minutes > 1 ? 's' : ''}`;
};

export const isTokenValid = (token: { isActive: boolean; expiresAt: Date }): boolean => {
  return token.isActive && new Date(token.expiresAt) > new Date();
};
