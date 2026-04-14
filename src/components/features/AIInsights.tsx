import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { 
  Sparkles, 
  AlertTriangle,
  TrendingDown,
  Target,
  Calendar,
  Check,
  RefreshCw,
  Lightbulb
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';
import { AIInsight } from '@/types';

export function AIInsights() {
  const { insights, markInsightAsRead, setInsights, studentProfile, subjects, marks, tasks, showToast } = useApp();
  const [isGenerating, setIsGenerating] = useState(false);

  const unreadCount = insights.filter(i => !i.isRead).length;

  const getInsightIcon = (type: AIInsight['type']) => {
    switch (type) {
      case 'attendance_risk': return <AlertTriangle className="w-5 h-5 text-orange-500" />;
      case 'grade_risk': return <TrendingDown className="w-5 h-5 text-red-500" />;
      case 'opportunity_match': return <Target className="w-5 h-5 text-green-500" />;
      case 'weekly_summary': return <Calendar className="w-5 h-5 text-blue-500" />;
      default: return <Lightbulb className="w-5 h-5 text-red-500" />;
    }
  };

  const getInsightColor = (_type: AIInsight['type'], priority: AIInsight['priority']) => {
    if (priority === 'high') return 'border-red-200 bg-red-50';
    if (priority === 'medium') return 'border-yellow-200 bg-yellow-50';
    return 'border-blue-200 bg-blue-50';
  };

  const getTypeLabel = (type: AIInsight['type']) => {
    return type.replace('_', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  // Feature 7: Simulate AI insight generation
  const generateNewInsights = async () => {
    setIsGenerating(true);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Generate mock AI insights based on current data
    const weakSubjectsCount = subjects.filter(s => {
      const subjectMarks = marks.filter(m => m.subjectId === s.id);
      const scored = subjectMarks.reduce((sum, m) => sum + m.score, 0);
      const maxSoFar = subjectMarks.reduce((sum, m) => sum + m.maxScore, 0);
      return maxSoFar > 0 && (scored / maxSoFar) * 100 < 50;
    }).length;

    const lowAttendance = subjects.filter(s => s.attendancePercentage < 75);
    const pendingTasks = tasks.filter(t => t.status !== 'done').length;

    const newInsights: AIInsight[] = [
      {
        id: `ai-${Date.now()}-1`,
        studentId: studentProfile.uid,
        type: lowAttendance.length > 0 ? 'attendance_risk' : 'general',
        content: lowAttendance.length > 0 
          ? `⚠️ ${lowAttendance[0].name} attendance is at ${lowAttendance[0].attendancePercentage}%. Attend the next 6 classes to reach the 75% minimum before end of semester.`
          : `✅ Your attendance is above 75% in all subjects. Keep maintaining regular attendance.`,
        priority: lowAttendance.length > 0 ? 'high' : 'low',
        isRead: false,
        createdAt: new Date(),
      },
      {
        id: `ai-${Date.now()}-2`,
        studentId: studentProfile.uid,
        type: weakSubjectsCount > 0 ? 'grade_risk' : 'general',
        content: weakSubjectsCount > 0
          ? `📉 You have ${weakSubjectsCount} weak subject${weakSubjectsCount > 1 ? 's' : ''} pulling your CGPA down. Focus on scoring 65%+ in finals to achieve your ${studentProfile.cgpaGoal} CGPA goal.`
          : `📈 All subjects are above 50%. Current projected CGPA: ${studentProfile.currentCGPA}. Target: ${studentProfile.cgpaGoal}.`,
        priority: weakSubjectsCount > 0 ? 'high' : 'medium',
        isRead: false,
        createdAt: new Date(),
      },
      {
        id: `ai-${Date.now()}-3`,
        studentId: studentProfile.uid,
        type: 'weekly_summary',
        content: `📋 This week: ${pendingTasks} pending tasks. Your strongest subject is Web Technologies at 80%. Consider spending more time on weak subjects.`,
        priority: 'medium',
        isRead: false,
        createdAt: new Date(),
      },
    ];

    setInsights(prev => [...newInsights, ...prev]);
    setIsGenerating(false);
    showToast('New AI insights generated!', 'success');
  };

  const markAllAsRead = () => {
    setInsights(prev => prev.map(i => ({ ...i, isRead: true })));
    showToast('All insights marked as read', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-[#8B1A1A]" />
            AI Weekly Insights
          </h1>
          <p className="text-gray-500 mt-1">
            Personalized recommendations based on your academic data
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Button variant="ghost" onClick={markAllAsRead}>
              <Check className="w-4 h-4 mr-1" />
              Mark all read
            </Button>
          )}
          <Button 
            variant="primary" 
            onClick={generateNewInsights}
            isLoading={isGenerating}
          >
            <RefreshCw className={cn('w-4 h-4 mr-1', isGenerating && 'animate-spin')} />
            Generate Insights
          </Button>
        </div>
      </div>

      {/* Insight Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-3xl font-bold text-gray-900">{insights.length}</p>
            <p className="text-sm text-gray-500">Total Insights</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-3xl font-bold text-[#8B1A1A]">{unreadCount}</p>
            <p className="text-sm text-gray-500">Unread</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-3xl font-bold text-red-600">
              {insights.filter(i => i.priority === 'high' && !i.isRead).length}
            </p>
            <p className="text-sm text-gray-500">High Priority</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-4 text-center">
            <p className="text-3xl font-bold text-green-600">
              {insights.filter(i => i.type === 'opportunity_match').length}
            </p>
            <p className="text-sm text-gray-500">Opportunities</p>
          </CardContent>
        </Card>
      </div>

      {/* Feature 7: How it works */}
      <Card className="bg-gradient-to-r from-red-50 to-red-50 border-red-200">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-6 h-6 text-[#8B1A1A] flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-[#5a1111]">How AI Insights Work</h3>
              <p className="text-sm text-[#7a1717] mt-1">
                Our AI analyzes your attendance, marks, CGPA, upcoming deadlines, and available opportunities 
                to generate 3 specific, actionable insights every week. Each insight uses your actual numbers 
                — not generic advice.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Insights List */}
      {insights.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Sparkles className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="font-medium text-gray-600">No insights yet</h3>
            <p className="text-sm text-gray-500 mt-1">
              Click "Generate Insights" to get personalized recommendations
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Unread Insights */}
          {unreadCount > 0 && (
            <div className="space-y-4">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                New Insights ({unreadCount})
              </h2>
              {insights.filter(i => !i.isRead).map(insight => (
                <Card 
                  key={insight.id}
                  className={cn('border-2 transition-all', getInsightColor(insight.type, insight.priority))}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 mt-1">
                        {getInsightIcon(insight.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <Badge 
                            variant={
                              insight.type.includes('risk') ? 'danger' : 
                              insight.type === 'opportunity_match' ? 'success' : 'info'
                            }
                          >
                            {getTypeLabel(insight.type)}
                          </Badge>
                          <Badge 
                            variant={
                              insight.priority === 'high' ? 'danger' : 
                              insight.priority === 'medium' ? 'warning' : 'default'
                            }
                          >
                            {insight.priority.toUpperCase()}
                          </Badge>
                          <span className="text-xs text-gray-400">
                            {format(new Date(insight.createdAt), 'MMM dd, h:mm a')}
                          </span>
                        </div>
                        <p className="text-gray-800">{insight.content}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markInsightAsRead(insight.id)}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Read Insights */}
          {insights.filter(i => i.isRead).length > 0 && (
            <div className="space-y-4 mt-8">
              <h2 className="font-semibold text-gray-500">Previous Insights</h2>
              {insights.filter(i => i.isRead).map(insight => (
                <Card 
                  key={insight.id}
                  className="border-gray-200 bg-gray-50 opacity-75"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 mt-1 opacity-50">
                        {getInsightIcon(insight.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <Badge variant="default">{getTypeLabel(insight.type)}</Badge>
                          <span className="text-xs text-gray-400">
                            {format(new Date(insight.createdAt), 'MMM dd, h:mm a')}
                          </span>
                        </div>
                        <p className="text-gray-600">{insight.content}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
