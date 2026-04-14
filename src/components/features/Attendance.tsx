import { useState, useCallback, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
    ClipboardList, Save, AlertTriangle, CheckCircle, Info, XCircle,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { saveAttendanceToFirestore } from '@/utils/firestoreSync';

interface SubjectAttendance {
    subjectId: string;
    totalClasses: number;
    attendedClasses: number;
    totalLabs: number;
    attendedLabs: number;
}

const STORAGE_KEY = 'academiflow_attendance';

export function Attendance() {
    const { subjects, showToast, user, isDataLoading } = useApp();
    const [isEditing, setIsEditing] = useState(false);

    const [attendance, setAttendance] = useState<SubjectAttendance[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch { /* ignore */ }
        // Start fresh — all zeros, one row per subject
        return subjects.map(s => ({
            subjectId: s.id,
            totalClasses: 0,
            attendedClasses: 0,
            totalLabs: 0,
            attendedLabs: 0,
        }));
    });

    // Re-read attendance from localStorage after Firestore data finishes loading
    useEffect(() => {
        if (!isDataLoading && user?.uid) {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        setAttendance(parsed);
                        return;
                    }
                }
            } catch { /* ignore */ }
            // No saved data — start fresh with current subjects
            setAttendance(subjects.map(s => ({
                subjectId: s.id,
                totalClasses: 0,
                attendedClasses: 0,
                totalLabs: 0,
                attendedLabs: 0,
            })));
        }
    }, [isDataLoading, user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── KEY: Sync attendance rows when subjects change (add/remove in CGPA Simulator) ──
    useEffect(() => {
        setAttendance(prev => {
            const existingIds = new Set(prev.map(a => a.subjectId));
            const currentSubjectIds = new Set(subjects.map(s => s.id));

            // Add attendance rows for new subjects
            const newRows = subjects
                .filter(s => !existingIds.has(s.id))
                .map(s => ({
                    subjectId: s.id,
                    totalClasses: 0,
                    attendedClasses: 0,
                    totalLabs: 0,
                    attendedLabs: 0,
                }));

            // Keep only rows for subjects that still exist
            const filteredPrev = prev.filter(a => currentSubjectIds.has(a.subjectId));

            if (newRows.length === 0 && filteredPrev.length === prev.length) {
                return prev; // No changes needed
            }

            const updated = [...filteredPrev, ...newRows];
            // Persist the synced data
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
    }, [subjects]);

    const REQUIRED_PERCENT = 80;

    const getSubjectName = (id: string) => subjects.find(s => s.id === id)?.name || 'Unknown';
    const getSubjectCode = (id: string) => subjects.find(s => s.id === id)?.code || '';

    const getAttendanceAnalysis = useCallback((att: SubjectAttendance) => {
        const totalTotal = att.totalClasses + att.totalLabs;
        const totalAttended = att.attendedClasses + att.attendedLabs;
        const percent = totalTotal > 0 ? (totalAttended / totalTotal) * 100 : 0;

        const requiredAttended = Math.ceil(REQUIRED_PERCENT / 100 * totalTotal);
        const canMiss = Math.max(0, totalAttended - requiredAttended);

        let needToAttend = 0;
        if (percent < REQUIRED_PERCENT && totalTotal > 0) {
            needToAttend = Math.ceil((REQUIRED_PERCENT / 100 * totalTotal - totalAttended) / (1 - REQUIRED_PERCENT / 100));
            if (needToAttend < 0) needToAttend = 0;
        }

        let status: 'safe' | 'warning' | 'danger' = 'safe';
        if (totalTotal === 0) status = 'safe';
        else if (percent < 75) status = 'danger';
        else if (percent < REQUIRED_PERCENT) status = 'warning';

        return { percent: Math.round(percent * 10) / 10, canMiss, needToAttend, status, requiredAttended, totalTotal, totalAttended };
    }, []);

    const handleUpdate = (subjectId: string, field: keyof SubjectAttendance, value: number) => {
        setAttendance(prev => prev.map(a =>
            a.subjectId === subjectId ? { ...a, [field]: Math.max(0, value) } : a
        ));
    };

    const handleSave = () => {
        for (const att of attendance) {
            if (att.attendedClasses > att.totalClasses) {
                showToast(`Attended classes cannot exceed total classes for ${getSubjectName(att.subjectId)}`, 'error');
                return;
            }
            if (att.attendedLabs > att.totalLabs) {
                showToast(`Attended labs cannot exceed total labs for ${getSubjectName(att.subjectId)}`, 'error');
                return;
            }
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(attendance));
        // Also sync to Firestore
        if (user?.uid) saveAttendanceToFirestore(user.uid, attendance);
        setIsEditing(false);
        showToast('Attendance saved successfully!', 'success');
    };

    const overallAttended = attendance.reduce((s, a) => s + a.attendedClasses + a.attendedLabs, 0);
    const overallTotal = attendance.reduce((s, a) => s + a.totalClasses + a.totalLabs, 0);
    const overallPercent = overallTotal > 0 ? Math.round((overallAttended / overallTotal) * 1000) / 10 : 0;
    const dangerCount = attendance.filter(a => getAttendanceAnalysis(a).status === 'danger').length;
    const warningCount = attendance.filter(a => getAttendanceAnalysis(a).status === 'warning').length;

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-200/50">
                            <ClipboardList className="w-6 h-6 text-white" />
                        </div>
                        Attendance Tracker
                    </h1>
                    <p className="text-gray-500 mt-2">Manage and monitor your attendance across subjects</p>
                </div>
                {subjects.length > 0 && (
                    <Button variant={isEditing ? 'secondary' : 'gradient'} size="sm" onClick={() => isEditing ? handleSave() : setIsEditing(true)}>
                        {isEditing ? <><Save className="w-4 h-4 mr-1.5" /> Save Changes</> : <><ClipboardList className="w-4 h-4 mr-1.5" /> Edit Attendance</>}
                    </Button>
                )}
            </div>

            {/* Empty State */}
            {subjects.length === 0 ? (
                <Card>
                    <CardContent className="py-16 text-center">
                        <ClipboardList className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                        <h3 className="text-lg font-bold text-gray-700">No subjects to track</h3>
                        <p className="text-sm text-gray-500 mt-2">Add your subjects in the <strong>CGPA Simulator</strong> first, then come back here to track attendance.</p>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* Overall Stats */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <Card hover className="group">
                            <CardContent className="py-5">
                                <p className="text-sm text-gray-500 font-medium">Overall Attendance</p>
                                <p className={cn("text-3xl font-bold mt-1", overallPercent >= 80 ? 'text-emerald-600' : overallPercent >= 75 ? 'text-amber-600' : overallTotal === 0 ? 'text-gray-400' : 'text-red-600')}>
                                    {overallPercent}%
                                </p>
                            </CardContent>
                        </Card>
                        <Card hover>
                            <CardContent className="py-5">
                                <p className="text-sm text-gray-500 font-medium">Classes Attended</p>
                                <p className="text-3xl font-bold text-gray-900 mt-1">{overallAttended}<span className="text-lg text-gray-400">/{overallTotal}</span></p>
                            </CardContent>
                        </Card>
                        <Card hover>
                            <CardContent className="py-5">
                                <p className="text-sm text-gray-500 font-medium">Subjects at Risk</p>
                                <p className="text-3xl font-bold text-red-600 mt-1">{dangerCount}</p>
                            </CardContent>
                        </Card>
                        <Card hover>
                            <CardContent className="py-5">
                                <p className="text-sm text-gray-500 font-medium">Warnings</p>
                                <p className="text-3xl font-bold text-amber-600 mt-1">{warningCount}</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Alerts */}
                    {dangerCount > 0 && (
                        <div className="bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3 animate-in slide-in-from-top-2">
                            <XCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                            <div>
                                <p className="font-bold text-red-800">⚠️ Critical: {dangerCount} subject{dangerCount > 1 ? 's' : ''} below 75% attendance!</p>
                                <p className="text-sm text-red-700 mt-1">You must attend upcoming classes to avoid being debarred. Do NOT skip any more classes in these subjects.</p>
                            </div>
                        </div>
                    )}

                    {/* Subject Cards */}
                    <div className="space-y-4">
                        {attendance.map((att, idx) => {
                            const analysis = getAttendanceAnalysis(att);
                            return (
                                <Card key={att.subjectId} hover className={cn("overflow-hidden animate-in fade-in", analysis.status === 'danger' && 'ring-2 ring-red-300')} style={{ animationDelay: `${idx * 50}ms` }}>
                                    <CardContent className="p-0">
                                        <div className="flex flex-col lg:flex-row">
                                            {/* Subject Info & Progress */}
                                            <div className="flex-1 p-5">
                                                <div className="flex items-center justify-between mb-3">
                                                    <div>
                                                        <h3 className="font-bold text-gray-900">{getSubjectName(att.subjectId)}</h3>
                                                        <p className="text-xs text-gray-500">{getSubjectCode(att.subjectId)}</p>
                                                    </div>
                                                    {analysis.totalTotal > 0 ? (
                                                        <Badge variant={analysis.status === 'safe' ? 'success' : analysis.status === 'warning' ? 'warning' : 'danger'} size="sm">
                                                            {analysis.status === 'safe' && <><CheckCircle className="w-3 h-3 mr-1" /> Safe</>}
                                                            {analysis.status === 'warning' && <><AlertTriangle className="w-3 h-3 mr-1" /> Warning</>}
                                                            {analysis.status === 'danger' && <><XCircle className="w-3 h-3 mr-1" /> Critical</>}
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="default" size="sm">No data yet</Badge>
                                                    )}
                                                </div>

                                                {/* Progress Bar */}
                                                {analysis.totalTotal > 0 ? (
                                                    <>
                                                        <div className="mb-3">
                                                            <div className="flex items-center justify-between text-sm mb-1">
                                                                <span className="font-medium text-gray-600">Attendance</span>
                                                                <span className={cn("font-bold", analysis.status === 'safe' ? 'text-emerald-600' : analysis.status === 'warning' ? 'text-amber-600' : 'text-red-600')}>
                                                                    {analysis.percent}%
                                                                </span>
                                                            </div>
                                                            <div className="h-3 bg-gray-100 rounded-full overflow-hidden relative">
                                                                <div className="absolute top-0 bottom-0 w-0.5 bg-gray-400 z-10" style={{ left: '80%' }} />
                                                                <div className={cn("h-full rounded-full transition-all duration-700",
                                                                    analysis.status === 'safe' ? 'bg-gradient-to-r from-emerald-400 to-green-500' :
                                                                        analysis.status === 'warning' ? 'bg-gradient-to-r from-amber-400 to-orange-500' :
                                                                            'bg-gradient-to-r from-red-400 to-rose-500'
                                                                )} style={{ width: `${Math.min(100, analysis.percent)}%` }} />
                                                            </div>
                                                            <p className="text-xs text-gray-400 mt-1 text-right">80% required ↑</p>
                                                        </div>

                                                        {/* Analysis Message */}
                                                        <div className={cn("rounded-xl p-3 text-sm", analysis.status === 'safe' ? 'bg-emerald-50 text-emerald-700' : analysis.status === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700')}>
                                                            {analysis.status === 'safe' && (
                                                                <p className="flex items-center gap-2"><CheckCircle className="w-4 h-4 flex-shrink-0" /> You can miss up to <strong>{analysis.canMiss}</strong> more class{analysis.canMiss !== 1 ? 'es' : ''} and stay above 80%.</p>
                                                            )}
                                                            {analysis.status === 'warning' && (
                                                                <p className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 flex-shrink-0" /> Below 80%! Attend the next <strong>{analysis.needToAttend}</strong> class{analysis.needToAttend !== 1 ? 'es' : ''} consecutively to recover.</p>
                                                            )}
                                                            {analysis.status === 'danger' && (
                                                                <p className="flex items-center gap-2"><XCircle className="w-4 h-4 flex-shrink-0" /> 🚨 Below 75%! Attend the next <strong>{analysis.needToAttend}</strong> class{analysis.needToAttend !== 1 ? 'es' : ''} without fail. Do NOT skip!</p>
                                                            )}
                                                        </div>
                                                    </>
                                                ) : (
                                                    <div className="bg-gray-50 rounded-xl p-3 text-sm text-gray-500">
                                                        <p className="flex items-center gap-2">
                                                            <Info className="w-4 h-4 flex-shrink-0" />
                                                            Click "Edit Attendance" to enter your class and lab counts for this subject.
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Edit Fields */}
                                            {isEditing && (
                                                <div className="lg:w-72 p-5 bg-gray-50 border-t lg:border-t-0 lg:border-l border-gray-100">
                                                    <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Update Counts</p>
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                            <label className="text-xs font-medium text-gray-500">Total Classes</label>
                                                            <input type="number" min={0} value={att.totalClasses}
                                                                onChange={e => handleUpdate(att.subjectId, 'totalClasses', Number(e.target.value))}
                                                                className="w-full mt-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-medium text-gray-500">Attended</label>
                                                            <input type="number" min={0} max={att.totalClasses} value={att.attendedClasses}
                                                                onChange={e => handleUpdate(att.subjectId, 'attendedClasses', Number(e.target.value))}
                                                                className="w-full mt-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-medium text-gray-500">Total Labs</label>
                                                            <input type="number" min={0} value={att.totalLabs}
                                                                onChange={e => handleUpdate(att.subjectId, 'totalLabs', Number(e.target.value))}
                                                                className="w-full mt-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-medium text-gray-500">Attended</label>
                                                            <input type="number" min={0} max={att.totalLabs} value={att.attendedLabs}
                                                                onChange={e => handleUpdate(att.subjectId, 'attendedLabs', Number(e.target.value))}
                                                                className="w-full mt-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500" />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Info */}
                    <Card>
                        <CardContent className="p-5">
                            <div className="flex items-start gap-3">
                                <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                                <div className="text-sm text-gray-600">
                                    <p className="font-semibold text-gray-800 mb-1">How it works</p>
                                    <ul className="list-disc ml-4 space-y-1">
                                        <li>Subjects are <strong>automatically synced</strong> from CGPA Simulator — add a subject there and it appears here.</li>
                                        <li>Click <strong>Edit Attendance</strong> to enter your total classes/labs and attended count for each subject.</li>
                                        <li>The system requires <strong>80% attendance</strong> in each subject.</li>
                                        <li>Green = Safe (can miss classes), Yellow = Warning (below 80%), Red = Critical (below 75%).</li>
                                        <li>The analysis shows exactly how many classes you can miss or need to attend.</li>
                                    </ul>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}
