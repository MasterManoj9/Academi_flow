import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  GraduationCap,
  TrendingUp,
  Calendar,
  BookOpen,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Shield,
  Eye,
  Loader2,
} from 'lucide-react';
import { categorizeTasks, calculateUrgencyScore, getUrgencyBadge } from '@/utils/features';
import { loadStudentDataByToken } from '@/utils/firestoreSync';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';
import type { Subject, Task } from '@/types';

interface MentorViewProps {
  token: string;
}

interface StudentProfile {
  name: string;
  email: string;
  branch: string;
  semester: number;
  currentCGPA: number;
  cgpaGoal: number;
}

interface SubjectAttendance {
  subjectId: string;
  totalClasses: number;
  attendedClasses: number;
  totalLabs: number;
  attendedLabs: number;
}

export function MentorView({ token }: MentorViewProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [attendance, setAttendance] = useState<SubjectAttendance[] | null>(null);

  useEffect(() => {
    const validateAndLoad = async () => {
      setIsLoading(true);

      if (!token || token.length < 10) {
        setError('This link has expired or been revoked.');
        setIsLoading(false);
        return;
      }

      try {
        const data = await loadStudentDataByToken(token);
        if (data) {
          setStudent(data.profile);
          setSubjects(data.subjects);
          setTasks(data.tasks);
          setAttendance(data.attendance as SubjectAttendance[] | null);
          setIsValid(true);
        } else {
          setError('This link has expired, been revoked, or is invalid.');
        }
      } catch (err) {
        console.error('Failed to load student data:', err);
        setError('Failed to load student data. Please try again later.');
      }

      setIsLoading(false);
    };

    validateAndLoad();
  }, [token]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-2xl border-0">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-6 animate-pulse">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <Loader2 className="w-12 h-12 text-[#8B1A1A] animate-spin mx-auto mb-6" />
            <h2 className="font-bold text-xl text-gray-900">Loading student data...</h2>
            <p className="text-sm text-gray-500 mt-2">Please wait while we fetch the information</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isValid || error || !student) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-2xl border-0">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-red-100 to-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-10 h-10 text-red-500" />
            </div>
            <h2 className="font-bold text-2xl text-gray-900">Link Invalid</h2>
            <p className="text-gray-500 mt-3">{error || 'This link has expired or been revoked.'}</p>
            <div className="mt-8 p-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-600">
                Please contact the student for a new link.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const categorizedTasks = categorizeTasks(tasks);
  const upcomingTasks = tasks
    .filter(t => t.status !== 'done')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 7);

  // Build attendance display from attendance data if available
  const attendanceDisplay = attendance && subjects.length > 0
    ? subjects.map(sub => {
      const att = attendance.find(a => a.subjectId === sub.id);
      if (!att) return { name: sub.name, code: sub.code, percentage: sub.attendancePercentage };
      const total = att.totalClasses + att.totalLabs;
      const attended = att.attendedClasses + att.attendedLabs;
      const percentage = total > 0 ? Math.round((attended / total) * 1000) / 10 : 0;
      return { name: sub.name, code: sub.code, percentage };
    })
    : subjects.map(sub => ({ name: sub.name, code: sub.code, percentage: sub.attendancePercentage }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-red-200/40">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl gradient-text">AcademiFlow</h1>
                <p className="text-sm text-gray-500">Shared by {student.name}</p>
              </div>
            </div>
            <Badge variant="info" size="md" className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              Read-Only View
            </Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="space-y-6">
          {/* Student Info Card */}
          <Card className="overflow-hidden border-0 shadow-xl">
            <div className="gradient-primary p-8">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="w-24 h-24 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border-2 border-white/30">
                  <span className="text-4xl font-bold text-white">
                    {student.name.charAt(0)}
                  </span>
                </div>
                <div className="flex-1">
                  <h2 className="text-3xl font-bold text-white">{student.name}</h2>
                  <p className="text-white/80 mt-1">{student.email}</p>
                  <div className="flex flex-wrap gap-3 mt-4">
                    <span className="px-3 py-1.5 bg-white/20 backdrop-blur-sm text-white rounded-lg text-sm font-medium">
                      {student.branch}
                    </span>
                    <span className="px-3 py-1.5 bg-white/20 backdrop-blur-sm text-white rounded-lg text-sm font-medium">
                      Semester {student.semester}
                    </span>
                  </div>
                </div>
                <div className="text-center md:text-right p-6 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20">
                  <p className="text-sm text-white/80">Current CGPA</p>
                  <p className="text-5xl font-bold text-white mt-1">{student.currentCGPA.toFixed(2)}</p>
                  {student.cgpaGoal > 0 && (
                    <p className="text-sm text-white/60 mt-2">Goal: {student.cgpaGoal}</p>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Overdue Alert */}
          {categorizedTasks.overdue.length > 0 && (
            <div className="gradient-danger rounded-2xl p-5 flex items-center gap-4 shadow-lg shadow-red-200/30">
              <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                <AlertTriangle className="w-7 h-7 text-white" />
              </div>
              <div>
                <p className="font-bold text-white text-lg">
                  ⚠️ {categorizedTasks.overdue.length} overdue task{categorizedTasks.overdue.length > 1 ? 's' : ''}
                </p>
                <p className="text-white/80 text-sm">
                  These require immediate attention
                </p>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Attendance */}
            <Card>
              <CardHeader className="bg-gradient-to-r from-blue-50 to-red-50 rounded-t-2xl border-b-0">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-400 to-red-500 flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-white" />
                  </div>
                  Attendance Overview
                </h3>
              </CardHeader>
              <CardContent className="space-y-4">
                {attendanceDisplay.length === 0 ? (
                  <div className="text-center py-8">
                    <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No subjects added yet</p>
                  </div>
                ) : (
                  attendanceDisplay.map((subject, index) => {
                    const isLow = subject.percentage < 75;
                    return (
                      <div
                        key={subject.code}
                        className="animate-in slide-in-from-right"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 truncate">{subject.name}</p>
                            <p className="text-xs text-gray-500">{subject.code}</p>
                          </div>
                          <span className={cn(
                            'text-sm font-bold',
                            isLow ? 'text-red-600' : 'text-emerald-600'
                          )}>
                            {subject.percentage}%
                          </span>
                        </div>
                        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all duration-700',
                              isLow ? 'bg-gradient-to-r from-red-400 to-rose-500' : 'bg-gradient-to-r from-emerald-400 to-green-500'
                            )}
                            style={{ width: `${Math.min(100, subject.percentage)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {/* Upcoming Tasks */}
            <Card>
              <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-t-2xl border-b-0">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
                    <Calendar className="w-4 h-4 text-white" />
                  </div>
                  Upcoming Tasks
                </h3>
              </CardHeader>
              <CardContent className="space-y-3">
                {upcomingTasks.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="w-7 h-7 text-emerald-500" />
                    </div>
                    <p className="text-gray-500 font-medium">No upcoming tasks</p>
                  </div>
                ) : (
                  upcomingTasks.map((task, index) => {
                    const urgency = getUrgencyBadge(calculateUrgencyScore(task));
                    return (
                      <div
                        key={task.id}
                        className="p-4 bg-gray-50 rounded-xl border border-gray-100 animate-in slide-in-from-right"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-gray-900">{task.title}</p>
                            <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                              <Clock className="w-3 h-3" />
                              {format(new Date(task.dueDate), 'MMM dd, yyyy')}
                            </p>
                          </div>
                          <span className={cn('px-3 py-1 rounded-full text-xs font-bold text-white', urgency.color)}>
                            {urgency.label}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>

          {/* Task Summary */}
          <Card>
            <CardHeader className="bg-gradient-to-r from-red-50 to-red-50 rounded-t-2xl border-b-0">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#A52422] to-[#8B1A1A] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-white" />
                </div>
                Task Summary
              </h3>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-5 bg-gradient-to-br from-red-50 to-rose-50 rounded-xl border border-red-100">
                  <p className="text-4xl font-bold text-red-600">{categorizedTasks.overdue.length}</p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">Overdue</p>
                </div>
                <div className="text-center p-5 bg-gradient-to-br from-gray-50 to-slate-50 rounded-xl border border-gray-100">
                  <p className="text-4xl font-bold text-gray-700">{categorizedTasks.todo.length}</p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">To Do</p>
                </div>
                <div className="text-center p-5 bg-gradient-to-br from-blue-50 to-red-50 rounded-xl border border-blue-100">
                  <p className="text-4xl font-bold text-blue-600">{categorizedTasks.inProgress.length}</p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">In Progress</p>
                </div>
                <div className="text-center p-5 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-100">
                  <p className="text-4xl font-bold text-emerald-600">{categorizedTasks.done.length}</p>
                  <p className="text-sm text-gray-600 mt-1 font-medium">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white/80 backdrop-blur-xl border-t border-gray-100 py-8 mt-12">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Shield className="w-5 h-5 text-[#8B1A1A]" />
            <span className="font-medium text-gray-700">Read-Only Access</span>
          </div>
          <p className="text-sm text-gray-500">
            This is a read-only view. Powered by <span className="font-bold gradient-text">AcademiFlow</span>.
          </p>
          <p className="text-xs text-gray-400 mt-2">
            The student controls access to this page and can revoke it at any time.
          </p>
        </div>
      </footer>
    </div>
  );
}
