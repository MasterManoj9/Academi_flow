import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  TrendingUp,
  AlertTriangle,
  Calendar,
  Target,
  BookOpen,
  Sparkles,
  Clock,
  ArrowRight,
  ChevronRight,
  Zap,
  FileDown,
  Ticket,
  Sun,
  Moon,
} from 'lucide-react';
import { categorizeTasks, detectWeakSubjects, calculateUrgencyScore, getUrgencyBadge } from '@/utils/features';
import { generateSemesterReport } from '@/utils/reportGenerator';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { studentProfile, subjects, marks, tasks, insights, eventTickets, user, isDarkMode, toggleDarkMode } = useApp();

  const categorizedTasks = categorizeTasks(tasks);
  const weakSubjects = detectWeakSubjects(subjects, marks);
  const unreadInsights = insights.filter(i => !i.isRead);
  const upcomingTasks = tasks
    .filter(t => t.status !== 'done' && new Date(t.dueDate) >= new Date())
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  // Event tickets for current user
  const myTickets = eventTickets.filter(t => t.studentId === user?.uid);
  const pendingTickets = myTickets.filter(t => t.status === 'pending').length;
  const approvedTickets = myTickets.filter(t => t.status === 'agreed').length;
  const rejectedTickets = myTickets.filter(t => t.status === 'rejected').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, <span className="gradient-text">{studentProfile.name.split(' ')[0]}</span>! 👋
          </h1>
          <p className="text-gray-500 mt-2">
            Here's your academic overview for today
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={toggleDarkMode}
            className="theme-toggle p-2.5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all"
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? (
              <Moon className="w-5 h-5 text-yellow-400" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
          </button>
          <Button
            variant="gradient"
            size="sm"
            onClick={() => generateSemesterReport(studentProfile, subjects, marks)}
            className="shadow-lg shadow-red-200/40 hover:shadow-xl hover:shadow-red-300/50 transition-all"
          >
            <FileDown className="w-4 h-4 mr-1.5" />
            Report
          </Button>
        </div>
      </div>

      {/* Overdue Banner */}
      {categorizedTasks.overdue.length > 0 && (
        <div
          onClick={() => onNavigate('tasks')}
          className="gradient-danger rounded-2xl p-5 flex items-center gap-4 cursor-pointer hover:shadow-xl hover:shadow-red-200/50 transition-all duration-300 group"
        >
          <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
            <AlertTriangle className="w-7 h-7 text-white" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-white text-lg">
              ⚠️ {categorizedTasks.overdue.length} task{categorizedTasks.overdue.length > 1 ? 's are' : ' is'} overdue
            </p>
            <p className="text-white/80 text-sm">Address them immediately to stay on track</p>
          </div>
          <ChevronRight className="w-6 h-6 text-white group-hover:translate-x-1 transition-transform" />
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hover className="group" onClick={() => onNavigate('cgpa-simulator')}>
          <CardContent className="py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Current CGPA</p>
                <p className="text-3xl font-bold gradient-text mt-1">{studentProfile.currentCGPA}</p>
                <div className="flex items-center gap-1 mt-2">
                  <Target className="w-3 h-3 text-gray-400" />
                  <span className="text-xs text-gray-400">Goal: {studentProfile.cgpaGoal}</span>
                </div>
              </div>
              <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shadow-lg shadow-red-200/40 group-hover:scale-110 transition-transform">
                <TrendingUp className="w-7 h-7 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover className="group" onClick={() => onNavigate('tasks')}>
          <CardContent className="py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Pending Tasks</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">
                  {categorizedTasks.todo.length + categorizedTasks.inProgress.length}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  <AlertTriangle className="w-3 h-3 text-red-500" />
                  <span className="text-xs text-red-500 font-medium">{categorizedTasks.overdue.length} overdue</span>
                </div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-400 flex items-center justify-center shadow-lg shadow-orange-200/50 group-hover:scale-110 transition-transform">
                <Calendar className="w-7 h-7 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover className="group" onClick={() => onNavigate('cgpa-simulator')}>
          <CardContent className="py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Weak Subjects</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{weakSubjects.length}</p>
                <div className="flex items-center gap-1 mt-2">
                  <Zap className="w-3 h-3 text-amber-500" />
                  <span className="text-xs text-gray-400">Need attention</span>
                </div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-400 to-red-500 flex items-center justify-center shadow-lg shadow-red-200/50 group-hover:scale-110 transition-transform">
                <BookOpen className="w-7 h-7 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card hover className="group" onClick={() => onNavigate('insights')}>
          <CardContent className="py-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">AI Insights</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{insights.length}</p>
                <div className="flex items-center gap-1 mt-2">
                  {unreadInsights.length > 0 ? (
                    <>
                      <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      <span className="text-xs text-red-500 font-medium">{unreadInsights.length} unread</span>
                    </>
                  ) : (
                    <span className="text-xs text-gray-400">All read</span>
                  )}
                </div>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#A52422] to-[#8B1A1A] flex items-center justify-center shadow-lg shadow-red-200/40 group-hover:scale-110 transition-transform">
                <Sparkles className="w-7 h-7 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Weak Subject Radar */}
        <Card variant="gradient">
          <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 rounded-t-2xl border-b-0">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-400 to-orange-400 flex items-center justify-center">
                  <Target className="w-4 h-4 text-white" />
                </div>
                Weak Subject Radar
              </h2>
              <button onClick={() => onNavigate('cgpa-simulator')} className="text-sm text-[#8B1A1A] hover:text-[#7a1717] font-medium flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {weakSubjects.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">✅</span>
                </div>
                <p className="font-semibold text-emerald-700">All subjects are on track!</p>
                <p className="text-sm text-gray-500 mt-1">Keep up the great work</p>
              </div>
            ) : (
              weakSubjects.slice(0, 3).map((subject, index) => (
                <div
                  key={subject.id}
                  className={cn(
                    'p-4 rounded-xl border transition-all hover:shadow-md animate-in slide-in-from-right',
                    subject.status === 'critical'
                      ? 'bg-gradient-to-r from-red-50 to-rose-50 border-red-200'
                      : 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200'
                  )}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-900">{subject.name}</span>
                    <Badge variant={subject.status === 'critical' ? 'danger' : 'warning'}>
                      {subject.status === 'critical' ? '🔴 Critical' : '🟠 Weak'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                      Current: <span className="font-bold text-gray-900">{subject.currentPercent}%</span>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Need in finals</p>
                      <p className="text-sm font-bold text-gray-900">{subject.minimumNeeded}/{subject.remainingMax}</p>
                    </div>
                  </div>
                  <div className="mt-3 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        subject.status === 'critical' ? 'bg-gradient-to-r from-red-400 to-rose-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'
                      )}
                      style={{ width: `${subject.currentPercent}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming Tasks */}
        <Card variant="gradient">
          <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-t-2xl border-b-0">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-amber-400 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-white" />
                </div>
                Upcoming Deadlines
              </h2>
              <button onClick={() => onNavigate('tasks')} className="text-sm text-[#8B1A1A] hover:text-[#7a1717] font-medium flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingTasks.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">🎉</span>
                </div>
                <p className="font-semibold text-gray-700">No upcoming tasks</p>
                <p className="text-sm text-gray-500 mt-1">You're all caught up!</p>
              </div>
            ) : (
              upcomingTasks.map((task, index) => {
                const urgencyScore = calculateUrgencyScore(task);
                const badge = getUrgencyBadge(urgencyScore);
                return (
                  <div
                    key={task.id}
                    className="p-4 bg-gradient-to-r from-amber-50/60 to-orange-50/40 rounded-xl border border-amber-200/60 hover:shadow-md transition-all cursor-pointer animate-in slide-in-from-right"
                    style={{ animationDelay: `${index * 100}ms` }}
                    onClick={() => onNavigate('tasks')}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{task.title}</p>
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {format(new Date(task.dueDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                      <span className={cn('px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm', badge.color)}>
                        {badge.emoji} {badge.label}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI Insights — Topic Boxes with colored side-borders */}
      <Card variant="gradient">
        <CardHeader className="bg-gradient-to-r from-red-50 to-red-50 rounded-t-2xl border-b-0">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#A52422] to-[#8B1A1A] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              AI Insights
              {unreadInsights.length > 0 && (
                <Badge variant="gradient" size="sm" className="ml-2">{unreadInsights.length} NEW</Badge>
              )}
            </h2>
            <button onClick={() => onNavigate('insights')} className="text-sm text-[#8B1A1A] hover:text-[#7a1717] font-medium flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {insights.length === 0 ? (
            <div className="text-center py-8">
              <Sparkles className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="font-semibold text-gray-600">No insights yet</p>
              <p className="text-sm text-gray-500 mt-1">
                Go to{' '}
                <button onClick={() => onNavigate('insights')} className="text-[#8B1A1A] font-semibold underline">
                  AI Insights
                </button>{' '}
                and generate your first analysis.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {insights.slice(0, 5).map((insight, index) => {
                const borderColor =
                  insight.priority === 'high' ? 'border-l-red-500' :
                    insight.priority === 'medium' ? 'border-l-amber-500' : 'border-l-blue-400';
                const bgColor =
                  insight.priority === 'high' ? 'bg-red-50/50' :
                    insight.priority === 'medium' ? 'bg-amber-50/50' : 'bg-blue-50/30';
                const typeLabel =
                  insight.type === 'attendance_risk' ? '📋 Attendance' :
                    insight.type === 'grade_risk' ? '📉 Grades' :
                      insight.type === 'opportunity_match' ? '🎯 Opportunity' :
                        insight.type === 'weekly_summary' ? '📊 Weekly Summary' : '💡 General';

                return (
                  <div
                    key={insight.id}
                    className={cn(
                      'p-4 rounded-xl border-l-4 border border-gray-100 transition-all hover:shadow-md animate-in fade-in',
                      borderColor, bgColor,
                      !insight.isRead && 'ring-1 ring-red-200'
                    )}
                    style={{ animationDelay: `${index * 80}ms` }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{typeLabel}</span>
                      {!insight.isRead && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />}
                    </div>
                    <p className="text-sm text-gray-800">{insight.content}</p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Event Attendance Summary */}
      <Card variant="gradient">
        <CardHeader className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-t-2xl border-b-0">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                <Ticket className="w-4 h-4 text-white" />
              </div>
              Event Attendance
            </h2>
            <button onClick={() => onNavigate('event-attendance')} className="text-sm text-[#8B1A1A] hover:text-[#7a1717] font-medium flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {myTickets.length === 0 ? (
            <div className="text-center py-8">
              <Ticket className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="font-semibold text-gray-600">No event tickets</p>
              <p className="text-sm text-gray-500 mt-1">
                Submit a request in{' '}
                <button onClick={() => onNavigate('event-attendance')} className="text-[#8B1A1A] font-semibold underline">
                  Event Attendance
                </button>{' '}
                to track events.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Quick stats row */}
              <div className="grid grid-cols-3 gap-3 mb-2">
                <div className="text-center p-3 bg-amber-50 rounded-xl border border-amber-100">
                  <p className="text-2xl font-bold text-amber-600">{pendingTickets}</p>
                  <p className="text-xs text-gray-500 font-medium">Pending</p>
                </div>
                <div className="text-center p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                  <p className="text-2xl font-bold text-emerald-600">{approvedTickets}</p>
                  <p className="text-xs text-gray-500 font-medium">Approved</p>
                </div>
                <div className="text-center p-3 bg-red-50 rounded-xl border border-red-100">
                  <p className="text-2xl font-bold text-red-600">{rejectedTickets}</p>
                  <p className="text-xs text-gray-500 font-medium">Rejected</p>
                </div>
              </div>
              {/* Recent tickets */}
              {myTickets.slice(0, 3).map((ticket, idx) => (
                <div
                  key={ticket.id}
                  className={cn(
                    'p-3 rounded-xl border transition-all hover:shadow-md animate-in fade-in flex items-center justify-between',
                    ticket.status === 'pending' ? 'bg-amber-50/50 border-amber-200' :
                      ticket.status === 'agreed' ? 'bg-emerald-50/50 border-emerald-200' :
                        'bg-red-50/50 border-red-200'
                  )}
                  style={{ animationDelay: `${idx * 80}ms` }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 text-sm truncate">{ticket.eventName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{ticket.timings}</p>
                  </div>
                  <Badge
                    variant={ticket.status === 'pending' ? 'warning' : ticket.status === 'agreed' ? 'success' : 'danger'}
                    size="sm"
                  >
                    {ticket.status === 'pending' ? 'Pending' : ticket.status === 'agreed' ? 'Approved' : 'Rejected'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
