import { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Calculator,
  TrendingUp,
  Target,
  AlertTriangle,
  Info,
  Plus,
  Trash2,
  Pencil,
  Check,
  Lightbulb,
  ArrowUp,
  ArrowDown,
  Star
} from 'lucide-react';
import {
  getAllSubjectsWithStatus,
  getMaxScoreSoFar,
  getCurrentScore,
  calculateGradePoint
} from '@/utils/features';
import { Subject, Mark } from '@/types';
import { cn } from '@/utils/cn';

export function CGPASimulator() {
  const { subjects, setSubjects, marks, setMarks, studentProfile, setStudentProfile } = useApp();

  // ── Editable GPA fields ──
  const [isEditingCurrentGPA, setIsEditingCurrentGPA] = useState(false);
  const [currentGPAInput, setCurrentGPAInput] = useState(studentProfile.currentCGPA.toString());

  const [isEditingLastGPA, setIsEditingLastGPA] = useState(false);
  const [lastGPAInput, setLastGPAInput] = useState(studentProfile.lastSemesterGPA.toString());

  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(studentProfile.cgpaGoal.toString());

  // ── Add subject form ──
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [newSubject, setNewSubject] = useState({ name: '', code: '', credits: '3', totalMaxScore: '100' });

  // ── Add marks form ──
  const [addingMarksForSubject, setAddingMarksForSubject] = useState<string | null>(null);
  const [newMark, setNewMark] = useState({ assessmentType: 'quiz' as 'quiz' | 'midterm' | 'assignment' | 'final', score: '', maxScore: '' });

  // ── Hypothetical scores ──
  const [hypotheticalScores, setHypotheticalScores] = useState<Record<string, number>>({});

  const subjectsWithStatus = useMemo(() => getAllSubjectsWithStatus(subjects, marks), [subjects, marks]);
  const weakSubjects = useMemo(() => subjectsWithStatus.filter(s => s.isWeak), [subjectsWithStatus]);
  const strongSubjects = useMemo(() => subjectsWithStatus.filter(s => !s.isWeak && s.currentPercent > 0), [subjectsWithStatus]);

  // ── Predicted GPA: average of current + last semester ──
  const predictedGPA = useMemo(() => {
    const curr = studentProfile.currentCGPA;
    const last = studentProfile.lastSemesterGPA;
    if (curr > 0 && last > 0) {
      return Number(((curr + last) / 2).toFixed(2));
    }
    if (curr > 0) return curr;
    if (last > 0) return last;
    return 0;
  }, [studentProfile.currentCGPA, studentProfile.lastSemesterGPA]);

  // ── Goal gap ──
  const goalGap = studentProfile.cgpaGoal > 0 ? Number((studentProfile.cgpaGoal - predictedGPA).toFixed(2)) : 0;
  const isOnTrack = predictedGPA >= studentProfile.cgpaGoal && studentProfile.cgpaGoal > 0;

  // ── Save handlers ──
  const handleSaveCurrentGPA = () => {
    const val = parseFloat(currentGPAInput);
    if (!isNaN(val) && val >= 0 && val <= 10) {
      setStudentProfile(prev => ({ ...prev, currentCGPA: val }));
    }
    setIsEditingCurrentGPA(false);
  };

  const handleSaveLastGPA = () => {
    const val = parseFloat(lastGPAInput);
    if (!isNaN(val) && val >= 0 && val <= 10) {
      setStudentProfile(prev => ({ ...prev, lastSemesterGPA: val }));
    }
    setIsEditingLastGPA(false);
  };

  const handleSaveGoal = () => {
    const val = parseFloat(goalInput);
    if (!isNaN(val) && val >= 0 && val <= 10) {
      setStudentProfile(prev => ({ ...prev, cgpaGoal: val }));
    }
    setIsEditingGoal(false);
  };

  // ── Subject actions ──
  const handleAddSubject = () => {
    if (!newSubject.name.trim()) return;
    const id = `sub-${Date.now()}`;
    const subject: Subject = {
      id,
      name: newSubject.name.trim(),
      code: newSubject.code.trim() || 'N/A',
      credits: parseInt(newSubject.credits) || 3,
      totalMaxScore: parseInt(newSubject.totalMaxScore) || 100,
      attendancePercentage: 0,
    };
    setSubjects(prev => [...prev, subject]);
    setNewSubject({ name: '', code: '', credits: '3', totalMaxScore: '100' });
    setShowAddSubject(false);
  };

  const handleRemoveSubject = (id: string) => {
    setSubjects(prev => prev.filter(s => s.id !== id));
    setMarks(prev => prev.filter(m => m.subjectId !== id));
  };

  // ── Mark actions ──
  const handleAddMark = (subjectId: string) => {
    if (!newMark.score || !newMark.maxScore) return;
    const mark: Mark = {
      id: `m-${Date.now()}`,
      subjectId,
      assessmentType: newMark.assessmentType,
      score: parseFloat(newMark.score),
      maxScore: parseFloat(newMark.maxScore),
      date: new Date(),
    };
    setMarks(prev => [...prev, mark]);
    setNewMark({ assessmentType: 'quiz', score: '', maxScore: '' });
    setAddingMarksForSubject(null);
  };

  const handleRemoveMark = (markId: string) => {
    setMarks(prev => prev.filter(m => m.id !== markId));
  };

  // ── Hypothetical score handlers ──
  const handleScoreChange = (subjectId: string, value: string) => {
    const numValue = value === '' ? undefined : Number(value);
    setHypotheticalScores(prev => {
      if (numValue === undefined) {
        const { [subjectId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [subjectId]: numValue };
    });
  };

  // Get status for hypothetical score
  const getHypotheticalStatus = (subjectId: string, hypotheticalScore: number | undefined) => {
    if (hypotheticalScore === undefined) return null;
    const currentScore = getCurrentScore(marks, subjectId);
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return null;

    const totalScore = currentScore + hypotheticalScore;
    const totalMax = subject.totalMaxScore;
    const finalPercent = (totalScore / totalMax) * 100;

    if (finalPercent < 40) return { label: '🔴 Critical', variant: 'danger' as const, text: 'Very low — failing risk' };
    if (finalPercent < 50) return { label: '🟠 Weak', variant: 'warning' as const, text: 'Below average' };
    if (finalPercent < 60) return { label: '🟡 Average', variant: 'default' as const, text: 'Passing, can improve' };
    if (finalPercent < 75) return { label: '🟢 Good', variant: 'success' as const, text: 'Solid performance' };
    return { label: '⭐ Excellent', variant: 'success' as const, text: 'Outstanding!' };
  };

  // ── Generate smart tips based on goal ──
  const tips = useMemo(() => {
    const tipsList: { icon: React.ReactNode; text: string; priority: 'high' | 'medium' | 'low' }[] = [];

    if (studentProfile.cgpaGoal <= 0) return tipsList;

    // Tip 1: Goal status
    if (isOnTrack) {
      tipsList.push({
        icon: <Star className="w-4 h-4 text-emerald-500" />,
        text: `Great job! Your predicted GPA (${predictedGPA}) meets your goal of ${studentProfile.cgpaGoal}. Keep maintaining your performance!`,
        priority: 'low',
      });
    } else {
      tipsList.push({
        icon: <ArrowUp className="w-4 h-4 text-red-500" />,
        text: `You need to improve by ${goalGap} points to reach your goal of ${studentProfile.cgpaGoal}. Focus on weak subjects to make the biggest impact.`,
        priority: 'high',
      });
    }

    // Tip 2: Weak subjects — highest priority
    if (weakSubjects.length > 0) {
      const weakNames = weakSubjects.map(s => s.name).join(', ');
      tipsList.push({
        icon: <AlertTriangle className="w-4 h-4 text-red-500" />,
        text: `🔴 HIGH PRIORITY — Focus most on: ${weakNames}. These subjects are pulling your GPA down significantly. Score 70%+ in finals to recover.`,
        priority: 'high',
      });

      // Individual weak subject tips
      weakSubjects.forEach(s => {
        tipsList.push({
          icon: <Target className="w-4 h-4 text-orange-500" />,
          text: `${s.name} (${s.currentPercent}%): You need at least ${s.minimumNeeded}/${s.remainingMax} marks in remaining assessments to pass. Dedicate extra study hours here.`,
          priority: 'high',
        });
      });
    }

    // Tip 3: Strong subjects — lower priority
    if (strongSubjects.length > 0) {
      const strongNames = strongSubjects.map(s => `${s.name} (${s.currentPercent}%)`).join(', ');
      tipsList.push({
        icon: <ArrowDown className="w-4 h-4 text-blue-500" />,
        text: `📘 LOWER PRIORITY — ${strongNames}. These are your strong subjects. Maintain your performance but allocate more time to weak areas.`,
        priority: 'low',
      });
    }

    // Tip 4: GPA improvement strategy
    if (!isOnTrack && studentProfile.currentCGPA > 0) {
      const neededGPA = Number((studentProfile.cgpaGoal * 2 - studentProfile.lastSemesterGPA).toFixed(2));
      if (studentProfile.lastSemesterGPA > 0 && neededGPA <= 10) {
        tipsList.push({
          icon: <Calculator className="w-4 h-4 text-purple-500" />,
          text: `To achieve a predicted GPA of ${studentProfile.cgpaGoal}, you need a current semester GPA of at least ${neededGPA} (since predicted = average of current + last semester).`,
          priority: 'medium',
        });
      }
    }

    // Tip 5: If no subjects added
    if (subjects.length === 0) {
      tipsList.push({
        icon: <Info className="w-4 h-4 text-blue-500" />,
        text: 'Add your subjects and marks below to get detailed, subject-specific improvement tips.',
        priority: 'medium',
      });
    }

    return tipsList;
  }, [studentProfile.cgpaGoal, studentProfile.currentCGPA, studentProfile.lastSemesterGPA, predictedGPA, isOnTrack, goalGap, weakSubjects, strongSubjects, subjects.length]);

  // ── Editable GPA Card component ──
  const EditableGPACard = ({
    label,
    value,
    isEditing,
    inputValue,
    onInputChange,
    onSave,
    onStartEditing,
    colorClass,
    subtitle,
  }: {
    label: string;
    value: number;
    isEditing: boolean;
    inputValue: string;
    onInputChange: (val: string) => void;
    onSave: () => void;
    onStartEditing: () => void;
    colorClass: string;
    subtitle?: string;
  }) => (
    <Card className="bg-gradient-to-br from-gray-50 to-gray-100">
      <CardContent className="py-6 text-center">
        <p className="text-sm text-gray-500 mb-1">{label}</p>
        {isEditing ? (
          <div className="flex items-center justify-center gap-2 mt-1">
            <input
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={inputValue}
              onChange={e => onInputChange(e.target.value)}
              className={cn(
                'w-24 text-center text-2xl font-bold border rounded-lg py-1 focus:outline-none focus:ring-2',
                colorClass === 'text-gray-900' ? 'border-gray-300 focus:ring-gray-500' :
                  colorClass === 'text-blue-700' ? 'border-blue-300 focus:ring-blue-500' :
                    'border-red-300 focus:ring-red-500'
              )}
              autoFocus
              onKeyDown={e => e.key === 'Enter' && onSave()}
            />
            <button
              onClick={onSave}
              className="p-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div
            className="cursor-pointer group"
            onClick={() => onStartEditing()}
          >
            <p className={cn('text-4xl font-bold', colorClass)}>{value.toFixed(2)}</p>
            {subtitle ? (
              <p className="text-xs text-gray-400 mt-2">{subtitle}</p>
            ) : (
              <p className="text-xs text-gray-400 mt-2 group-hover:text-gray-600 transition-colors">
                <Pencil className="w-3 h-3 inline mr-1" />Click to edit
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Calculator className="w-7 h-7 text-[#8B1A1A]" />
          CGPA Simulator
        </h1>
        <p className="text-gray-500 mt-1">
          Enter your GPA, set goals, and get personalized tips to improve
        </p>
      </div>

      {/* 4 GPA Cards — all default to 0.00 */}
      <div className="grid md:grid-cols-4 gap-4">
        {/* Current GPA — Editable */}
        <EditableGPACard
          label="Current GPA"
          value={studentProfile.currentCGPA}
          isEditing={isEditingCurrentGPA}
          inputValue={currentGPAInput}
          onInputChange={setCurrentGPAInput}
          onSave={handleSaveCurrentGPA}
          onStartEditing={() => { setCurrentGPAInput(studentProfile.currentCGPA.toString()); setIsEditingCurrentGPA(true); }}
          colorClass="text-gray-900"
        />

        {/* Last Semester GPA — Editable */}
        <EditableGPACard
          label="Last Semester GPA"
          value={studentProfile.lastSemesterGPA}
          isEditing={isEditingLastGPA}
          inputValue={lastGPAInput}
          onInputChange={setLastGPAInput}
          onSave={handleSaveLastGPA}
          onStartEditing={() => { setLastGPAInput(studentProfile.lastSemesterGPA.toString()); setIsEditingLastGPA(true); }}
          colorClass="text-blue-700"
        />

        {/* Predicted GPA — Auto-calculated */}
        <Card className={cn(
          'bg-gradient-to-br',
          predictedGPA >= studentProfile.cgpaGoal && studentProfile.cgpaGoal > 0
            ? 'from-green-50 to-emerald-100'
            : predictedGPA > 0
              ? 'from-blue-50 to-indigo-100'
              : 'from-gray-50 to-gray-100'
        )}>
          <CardContent className="py-6 text-center">
            <p className="text-sm text-gray-500 mb-1">Predicted GPA</p>
            <p className={cn(
              'text-4xl font-bold',
              predictedGPA >= studentProfile.cgpaGoal && studentProfile.cgpaGoal > 0 ? 'text-emerald-700' : 'text-indigo-700'
            )}>
              {predictedGPA.toFixed(2)}
            </p>
            <p className="text-xs text-gray-400 mt-2">
              {studentProfile.currentCGPA > 0 && studentProfile.lastSemesterGPA > 0
                ? 'Avg of Current + Last Sem'
                : 'Enter both GPAs above'}
            </p>
          </CardContent>
        </Card>

        {/* Your Goal — Editable */}
        <EditableGPACard
          label="Your Goal"
          value={studentProfile.cgpaGoal}
          isEditing={isEditingGoal}
          inputValue={goalInput}
          onInputChange={setGoalInput}
          onSave={handleSaveGoal}
          onStartEditing={() => { setGoalInput(studentProfile.cgpaGoal.toString()); setIsEditingGoal(true); }}
          colorClass="text-[#7a1717]"
        />
      </div>

      {/* Goal Status Banner */}
      {studentProfile.cgpaGoal > 0 && (
        <div className={cn(
          'rounded-xl p-4 flex items-center gap-3 border',
          isOnTrack
            ? 'bg-green-50 border-green-200'
            : predictedGPA > 0
              ? 'bg-amber-50 border-amber-200'
              : 'bg-gray-50 border-gray-200'
        )}>
          <Target className={cn(
            'w-5 h-5 flex-shrink-0',
            isOnTrack ? 'text-green-600' : predictedGPA > 0 ? 'text-amber-600' : 'text-gray-400'
          )} />
          <p className="text-sm font-medium text-gray-900">
            {isOnTrack
              ? `✅ On track! Your predicted GPA (${predictedGPA}) meets your goal of ${studentProfile.cgpaGoal}`
              : predictedGPA > 0
                ? `Need ${goalGap} more to reach your goal of ${studentProfile.cgpaGoal}`
                : `Set your Current GPA and Last Semester GPA to see your predicted GPA`
            }
          </p>
        </div>
      )}

      {/* ── Smart Tips Section ── */}
      {tips.length > 0 && studentProfile.cgpaGoal > 0 && (
        <Card className="border-amber-200 bg-gradient-to-br from-amber-50/50 to-orange-50/30">
          <CardHeader className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-t-2xl border-b-0">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-white" />
              </div>
              Tips to Reach Your Goal
            </h2>
            <p className="text-sm text-gray-500 mt-1">Personalized advice based on your performance</p>
          </CardHeader>
          <CardContent className="space-y-3">
            {tips.map((tip, index) => (
              <div
                key={index}
                className={cn(
                  'p-4 rounded-xl border flex items-start gap-3 transition-all',
                  tip.priority === 'high'
                    ? 'bg-red-50 border-red-200'
                    : tip.priority === 'medium'
                      ? 'bg-blue-50 border-blue-200'
                      : 'bg-green-50 border-green-200'
                )}
              >
                <div className="mt-0.5 flex-shrink-0">{tip.icon}</div>
                <div>
                  <Badge
                    size="sm"
                    variant={tip.priority === 'high' ? 'danger' : tip.priority === 'medium' ? 'info' : 'success'}
                    className="mb-1"
                  >
                    {tip.priority === 'high' ? 'High Priority' : tip.priority === 'medium' ? 'Suggestion' : 'Keep It Up'}
                  </Badge>
                  <p className="text-sm text-gray-700">{tip.text}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* How to Use */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-medium">How to use</p>
          <p className="mt-1">
            1. Click on <strong>Current GPA</strong> and <strong>Last Semester GPA</strong> to enter your scores — the <strong>Predicted GPA</strong> auto-calculates.<br />
            2. Set your <strong>Goal</strong> to get personalized tips.<br />
            3. Add subjects and marks below, then use the <strong>Hypothetical Final Score</strong> to project each subject's outcome.
          </p>
        </div>
      </div>

      {/* Weak Subject Radar */}
      {weakSubjects.length > 0 && (
        <Card className="border-red-200">
          <CardHeader className="bg-red-50">
            <h2 className="font-semibold text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Weak Subject Radar
            </h2>
            <p className="text-sm text-red-600 mt-1">
              Subjects scoring below 50% — focus on these first!
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-red-100">
              {weakSubjects.map(subject => (
                <div
                  key={subject.id}
                  className={`p-4 ${subject.status === 'critical' ? 'bg-red-50' : 'bg-orange-50'}`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{subject.status === 'critical' ? '🔴' : '🟠'}</span>
                        <h3 className="font-semibold text-gray-900">{subject.name}</h3>
                        <Badge variant={subject.status === 'critical' ? 'danger' : 'warning'}>
                          {subject.status.charAt(0).toUpperCase() + subject.status.slice(1)}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        Current: <span className="font-semibold">{subject.currentPercent}%</span>
                        {' · '}GPA Points: <span className="font-semibold">{calculateGradePoint(subject.currentPercent)}</span>
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <p className="text-sm text-gray-500">To recover:</p>
                      <p className="text-lg font-bold text-gray-900">
                        Need {subject.minimumNeeded}/{subject.remainingMax} in finals
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Strong Subjects */}
      {strongSubjects.length > 0 && (
        <Card className="border-emerald-200">
          <CardHeader className="bg-emerald-50">
            <h2 className="font-semibold text-emerald-800 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Strong Subjects — Lower Priority
            </h2>
            <p className="text-sm text-emerald-600 mt-1">
              These are going well — maintain but allocate less time
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-emerald-100">
              {strongSubjects.map(subject => (
                <div key={subject.id} className="p-4 bg-emerald-50/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🟢</span>
                      <h3 className="font-semibold text-gray-900">{subject.name}</h3>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-emerald-700">{subject.currentPercent}%</span>
                      <span className="text-gray-400 text-sm ml-2">GPA: {calculateGradePoint(subject.currentPercent)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subject-wise Score Simulator */}
      <div className="flex justify-between items-center">
        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
          <Target className="w-5 h-5 text-[#8B1A1A]" />
          Subject-wise Score Simulator
        </h2>
        <Button variant="gradient" size="sm" onClick={() => setShowAddSubject(!showAddSubject)}>
          <Plus className="w-4 h-4 mr-1" />
          Add Subject
        </Button>
      </div>

      {showAddSubject && (
        <Card className="border-2 border-red-200 shadow-lg">
          <CardContent className="space-y-4 py-4">
            <div className="grid md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Subject Name *</label>
                <input
                  type="text"
                  value={newSubject.name}
                  onChange={e => setNewSubject(p => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                  placeholder="e.g., Data Structures"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Code</label>
                <input
                  type="text"
                  value={newSubject.code}
                  onChange={e => setNewSubject(p => ({ ...p, code: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                  placeholder="e.g., CS201"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Credits</label>
                <input
                  type="number"
                  min="1"
                  max="6"
                  value={newSubject.credits}
                  onChange={e => setNewSubject(p => ({ ...p, credits: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Total Max Score</label>
                <input
                  type="number"
                  min="10"
                  max="200"
                  value={newSubject.totalMaxScore}
                  onChange={e => setNewSubject(p => ({ ...p, totalMaxScore: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="gradient" size="sm" onClick={handleAddSubject}>Add Subject</Button>
              <Button variant="secondary" size="sm" onClick={() => setShowAddSubject(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subjects Table */}
      {subjects.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Calculator className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="font-medium text-gray-600">No subjects added yet</p>
            <p className="text-sm text-gray-500 mt-1">Click "Add Subject" to start tracking your scores</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase">Subject</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Credits</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Current Score</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">GPA Points</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Remaining</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">
                      <span className="text-[#8B1A1A]">Hypothetical Final</span>
                    </th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="text-center px-4 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {subjectsWithStatus.map(subject => {
                    const currentScore = getCurrentScore(marks, subject.id);
                    const maxSoFar = getMaxScoreSoFar(marks, subject.id);
                    const remainingMax = subject.totalMaxScore - maxSoFar;
                    const gradePoint = maxSoFar > 0 ? calculateGradePoint(subject.currentPercent) : 0;
                    const subjectMarks = marks.filter(m => m.subjectId === subject.id);
                    const hypoStatus = getHypotheticalStatus(subject.id, hypotheticalScores[subject.id]);

                    return (
                      <tr key={subject.id} className={subject.isWeak ? 'bg-red-50/50' : ''}>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-gray-900">{subject.name}</p>
                            <p className="text-xs text-gray-500">{subject.code}</p>
                            {subjectMarks.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {subjectMarks.map(m => (
                                  <span
                                    key={m.id}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-xs text-gray-600 cursor-pointer hover:bg-red-100 hover:text-red-700 transition-colors"
                                    title="Click to remove"
                                    onClick={() => handleRemoveMark(m.id)}
                                  >
                                    {m.assessmentType}: {m.score}/{m.maxScore}
                                    <Trash2 className="w-2.5 h-2.5 opacity-50" />
                                  </span>
                                ))}
                              </div>
                            )}
                            {addingMarksForSubject === subject.id ? (
                              <div className="mt-2 flex items-center gap-2 flex-wrap">
                                <select
                                  value={newMark.assessmentType}
                                  onChange={e => setNewMark(p => ({ ...p, assessmentType: e.target.value as Mark['assessmentType'] }))}
                                  className="px-2 py-1 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-red-500"
                                >
                                  <option value="quiz">Quiz</option>
                                  <option value="midterm">Midterm</option>
                                  <option value="assignment">Assignment</option>
                                  <option value="final">Final</option>
                                </select>
                                <input
                                  type="number"
                                  placeholder="Score"
                                  value={newMark.score}
                                  onChange={e => setNewMark(p => ({ ...p, score: e.target.value }))}
                                  className="w-16 px-2 py-1 text-xs border rounded-lg text-center focus:outline-none focus:ring-1 focus:ring-red-500"
                                />
                                <span className="text-xs text-gray-400">/</span>
                                <input
                                  type="number"
                                  placeholder="Max"
                                  value={newMark.maxScore}
                                  onChange={e => setNewMark(p => ({ ...p, maxScore: e.target.value }))}
                                  className="w-16 px-2 py-1 text-xs border rounded-lg text-center focus:outline-none focus:ring-1 focus:ring-red-500"
                                />
                                <button
                                  onClick={() => handleAddMark(subject.id)}
                                  className="px-2 py-1 bg-red-500 text-white text-xs rounded-lg hover:bg-red-600"
                                >
                                  Add
                                </button>
                                <button
                                  onClick={() => setAddingMarksForSubject(null)}
                                  className="px-2 py-1 bg-gray-200 text-gray-600 text-xs rounded-lg hover:bg-gray-300"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setAddingMarksForSubject(subject.id)}
                                className="mt-1 text-xs text-[#8B1A1A] hover:text-[#7a1717] font-medium flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" /> Add marks
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center text-gray-600">{subject.credits}</td>
                        <td className="px-4 py-3 text-center">
                          {maxSoFar > 0 ? (
                            <>
                              <span className="font-semibold text-gray-900">{currentScore}</span>
                              <span className="text-gray-500">/{maxSoFar}</span>
                              <p className="text-xs text-gray-500">{subject.currentPercent}%</p>
                            </>
                          ) : (
                            <span className="text-xs text-gray-400">No marks</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={cn(
                            'font-bold text-lg',
                            gradePoint >= 8 ? 'text-emerald-600' : gradePoint >= 6 ? 'text-amber-600' : gradePoint > 0 ? 'text-red-600' : 'text-gray-300'
                          )}>
                            {gradePoint}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-gray-600">
                          {remainingMax > 0 ? `${remainingMax} pts` : '—'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {remainingMax > 0 ? (
                            <input
                              type="number"
                              min="0"
                              max={remainingMax}
                              placeholder={`0-${remainingMax}`}
                              value={hypotheticalScores[subject.id] ?? ''}
                              onChange={(e) => handleScoreChange(subject.id, e.target.value)}
                              className="w-24 px-3 py-2 border border-red-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                            />
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {hypoStatus ? (
                            <div>
                              <Badge variant={hypoStatus.variant}>{hypoStatus.label}</Badge>
                              <p className="text-xs text-gray-500 mt-1">{hypoStatus.text}</p>
                            </div>
                          ) : subject.status === 'critical' ? (
                            <Badge variant="danger">🔴 Critical</Badge>
                          ) : subject.status === 'weak' ? (
                            <Badge variant="warning">🟠 Weak</Badge>
                          ) : maxSoFar > 0 ? (
                            <Badge variant="success">🟢 OK</Badge>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleRemoveSubject(subject.id)}
                            className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remove subject"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
