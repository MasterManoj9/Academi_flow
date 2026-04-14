import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useApp } from '@/context/AppContext';
import {
    Code2, Link2, Save, RefreshCw, Trophy, Star, TrendingUp,
    CheckCircle, AlertCircle, ExternalLink,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { saveCodingProfilesToFirestore, saveCodingStatsToFirestore } from '@/utils/firestoreSync';

interface PlatformProfile { username: string; connected: boolean; }
interface PlatformStats {
    totalSolved: number; easy: number; medium: number; hard: number;
    score: number; rank?: string; badges?: number; loading: boolean; error: string | null;
}
interface CodingProfiles { leetcode: PlatformProfile; hackerrank: PlatformProfile; codechef: PlatformProfile; }
interface AllStats { leetcode: PlatformStats; hackerrank: PlatformStats; codechef: PlatformStats; }

const defaultStats: PlatformStats = { totalSolved: 0, easy: 0, medium: 0, hard: 0, score: 0, loading: false, error: null };
const STORAGE_KEY = 'academiflow_coding_profiles';
const STATS_KEY = 'academiflow_coding_stats';

async function fetchLeetCodeStats(username: string): Promise<Partial<PlatformStats>> {
    try {
        const res = await fetch(`https://leetcode-stats-api.herokuapp.com/${username}`);
        if (!res.ok) throw new Error('fail');
        const d = await res.json();
        if (d.status === 'error') throw new Error(d.message);
        return {
            totalSolved: d.totalSolved || 0, easy: d.easySolved || 0, medium: d.mediumSolved || 0, hard: d.hardSolved || 0,
            score: (d.totalSolved || 0) * 10 + (d.mediumSolved || 0) * 5 + (d.hardSolved || 0) * 15,
            rank: d.ranking ? `#${d.ranking}` : undefined
        };
    } catch {
        try {
            const r2 = await fetch(`https://alfa-leetcode-api.onrender.com/${username}/solved`);
            if (!r2.ok) throw new Error('fail');
            const d2 = await r2.json();
            return {
                totalSolved: d2.solvedProblem || 0, easy: d2.easySolved || 0, medium: d2.mediumSolved || 0, hard: d2.hardSolved || 0,
                score: (d2.solvedProblem || 0) * 10 + (d2.mediumSolved || 0) * 5 + (d2.hardSolved || 0) * 15
            };
        } catch { return {}; }
    }
}

async function fetchCodeChefStats(username: string): Promise<Partial<PlatformStats>> {
    try {
        const res = await fetch(`https://codechef-api.vercel.app/handle/${username}`);
        if (!res.ok) throw new Error('fail');
        const d = await res.json();
        return { score: d.currentRating || 0, rank: d.stars || undefined, totalSolved: d.fullysolvedcount || 0 };
    } catch { return {}; }
}

export function ProductiveScore() {
    const { showToast, user, isDataLoading } = useApp();
    const [isEditing, setIsEditing] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const [profiles, setProfiles] = useState<CodingProfiles>(() => {
        try { const s = localStorage.getItem(STORAGE_KEY); if (s) return JSON.parse(s); } catch { }
        return { leetcode: { username: '', connected: false }, hackerrank: { username: '', connected: false }, codechef: { username: '', connected: false } };
    });

    const [stats, setStats] = useState<AllStats>(() => {
        try { const s = localStorage.getItem(STATS_KEY); if (s) return JSON.parse(s); } catch { }
        return { leetcode: { ...defaultStats }, hackerrank: { ...defaultStats }, codechef: { ...defaultStats } };
    });

    const [manualInputs, setManualInputs] = useState({ hackerrank: { totalSolved: 0, score: 0 }, codechef: { totalSolved: 0, score: 0 } });

    const saveStats = useCallback((ns: AllStats) => {
        try { localStorage.setItem(STATS_KEY, JSON.stringify(ns)); } catch { }
        // Also sync to Firestore
        if (user?.uid) saveCodingStatsToFirestore(user.uid, ns);
    }, [user?.uid]);

    // Re-read from localStorage after Firestore data finishes loading
    useEffect(() => {
        if (!isDataLoading && user?.uid) {
            try {
                const s = localStorage.getItem(STORAGE_KEY);
                if (s) {
                    const parsed = JSON.parse(s);
                    if (parsed) setProfiles(parsed);
                }
            } catch { /* ignore */ }
            try {
                const s = localStorage.getItem(STATS_KEY);
                if (s) {
                    const parsed = JSON.parse(s);
                    if (parsed) setStats(parsed);
                }
            } catch { /* ignore */ }
        }
    }, [isDataLoading, user?.uid]);

    const refreshStats = useCallback(async () => {
        setIsRefreshing(true);
        const ns = { ...stats };
        if (profiles.leetcode.username && profiles.leetcode.connected) {
            ns.leetcode = { ...ns.leetcode, loading: true, error: null };
            setStats({ ...ns });
            const d = await fetchLeetCodeStats(profiles.leetcode.username);
            ns.leetcode = { ...ns.leetcode, ...d, loading: false };
        }
        if (profiles.codechef.username && profiles.codechef.connected) {
            ns.codechef = { ...ns.codechef, loading: true, error: null };
            setStats({ ...ns });
            const d = await fetchCodeChefStats(profiles.codechef.username);
            ns.codechef = { ...ns.codechef, ...d, loading: false };
        }
        setStats(ns); saveStats(ns); setIsRefreshing(false);
        showToast('Stats refreshed!', 'success');
    }, [profiles, stats, saveStats, showToast]);

    useEffect(() => {
        const hasAny = profiles.leetcode.connected || profiles.codechef.connected;
        const empty = stats.leetcode.totalSolved === 0 && stats.codechef.totalSolved === 0;
        if (hasAny && empty) refreshStats();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSaveProfiles = () => {
        const up = {
            leetcode: { ...profiles.leetcode, connected: !!profiles.leetcode.username.trim() },
            hackerrank: { ...profiles.hackerrank, connected: !!profiles.hackerrank.username.trim() },
            codechef: { ...profiles.codechef, connected: !!profiles.codechef.username.trim() },
        };
        setProfiles(up);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(up)); } catch { }
        // Sync to Firestore
        if (user?.uid) saveCodingProfilesToFirestore(user.uid, up);
        setIsEditing(false);
        showToast('Profiles saved! Click Refresh to fetch latest stats.', 'success');
    };

    const handleSaveManual = (p: 'hackerrank' | 'codechef') => {
        const inp = manualInputs[p];
        setStats(prev => { const u = { ...prev, [p]: { ...prev[p], totalSolved: inp.totalSolved, score: inp.score, error: null } }; saveStats(u); return u; });
        showToast(`${p === 'hackerrank' ? 'HackerRank' : 'CodeChef'} scores updated!`, 'success');
    };

    const totalSolved = stats.leetcode.totalSolved + stats.hackerrank.totalSolved + stats.codechef.totalSolved;
    const totalScore = stats.leetcode.score + stats.hackerrank.score + stats.codechef.score;
    const connectedPlatforms = [profiles.leetcode, profiles.hackerrank, profiles.codechef].filter(p => p.connected).length;
    const productiveScore = Math.min(100, Math.round((totalSolved * 0.5) + (totalScore * 0.01) + (connectedPlatforms * 10)));

    const getScoreLabel = (s: number) => { if (s >= 80) return 'Excellent'; if (s >= 60) return 'Good'; if (s >= 40) return 'Average'; if (s > 0) return 'Getting Started'; return 'Not Started'; };
    const getScoreColor = (s: number) => { if (s >= 80) return 'text-emerald-600'; if (s >= 60) return 'text-blue-600'; if (s >= 40) return 'text-amber-600'; return 'text-red-600'; };

    const platforms = [
        { key: 'leetcode' as const, name: 'LeetCode', color: 'from-amber-400 to-orange-500', bgColor: 'from-amber-50 to-orange-50', icon: '🟡', url: 'https://leetcode.com' },
        { key: 'hackerrank' as const, name: 'HackerRank', color: 'from-emerald-400 to-green-500', bgColor: 'from-emerald-50 to-green-50', icon: '🟢', url: 'https://hackerrank.com' },
        { key: 'codechef' as const, name: 'CodeChef', color: 'from-[#A52422] to-[#8B1A1A]', bgColor: 'from-red-50 to-red-50', icon: '🟣', url: 'https://codechef.com' },
    ];

    const inputClass = "w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm";

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-[#8B1A1A] flex items-center justify-center shadow-lg shadow-red-200/40">
                            <Code2 className="w-6 h-6 text-white" />
                        </div>
                        Productive Score
                    </h1>
                    <p className="text-gray-500 mt-2">Track your coding progress across platforms</p>
                </div>
                <div className="flex items-center gap-3">
                    <Button variant="secondary" size="sm" onClick={refreshStats} disabled={isRefreshing || connectedPlatforms === 0}>
                        <RefreshCw className={cn("w-4 h-4 mr-1.5", isRefreshing && "animate-spin")} />
                        Refresh
                    </Button>
                    <Button variant="gradient" size="sm" onClick={() => setIsEditing(!isEditing)}>
                        <Link2 className="w-4 h-4 mr-1.5" />
                        {isEditing ? 'Cancel' : 'Link Accounts'}
                    </Button>
                </div>
            </div>

            {/* Overall Score Card */}
            <Card className="overflow-hidden">
                <div className="bg-gradient-to-r from-red-500 via-red-500 to-pink-500 p-8">
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        <div className="relative w-40 h-40 flex-shrink-0">
                            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                                <circle cx="60" cy="60" r="52" strokeWidth="8" fill="none" className="stroke-white/20" />
                                <circle cx="60" cy="60" r="52" strokeWidth="8" fill="none" className="stroke-white" strokeLinecap="round"
                                    strokeDasharray={`${productiveScore * 3.27} 327`} style={{ transition: 'stroke-dasharray 1s ease-in-out' }} />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-4xl font-bold text-white">{productiveScore}</span>
                                <span className="text-xs text-white/80 font-medium">/ 100</span>
                            </div>
                        </div>
                        <div className="flex-1 text-center md:text-left">
                            <h2 className="text-2xl font-bold text-white mb-1">{getScoreLabel(productiveScore)}</h2>
                            <p className="text-white/70 text-sm mb-4">
                                {connectedPlatforms === 0 ? 'Connect your coding platforms to get started' : `Based on ${connectedPlatforms} connected platform${connectedPlatforms > 1 ? 's' : ''}`}
                            </p>
                            <div className="grid grid-cols-3 gap-4">
                                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                                    <p className="text-2xl font-bold text-white">{totalSolved}</p>
                                    <p className="text-xs text-white/70">Problems Solved</p>
                                </div>
                                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                                    <p className="text-2xl font-bold text-white">{totalScore}</p>
                                    <p className="text-xs text-white/70">Total Points</p>
                                </div>
                                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                                    <p className="text-2xl font-bold text-white">{connectedPlatforms}/3</p>
                                    <p className="text-xs text-white/70">Platforms</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Card>

            {/* Link Accounts Form */}
            {isEditing && (
                <Card className="border-2 border-red-200 shadow-lg shadow-red-100/50 animate-in slide-in-from-top-4 duration-300">
                    <CardHeader className="bg-gradient-to-r from-red-50 to-red-50 rounded-t-2xl border-b-0">
                        <h2 className="font-bold text-gray-900 flex items-center gap-2">
                            <Link2 className="w-5 h-5 text-[#8B1A1A]" />
                            Link Your Coding Accounts
                        </h2>
                        <p className="text-sm text-gray-500 mt-1">Enter your username/handle for each platform</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {platforms.map(p => (
                            <div key={p.key} className="flex items-center gap-4">
                                <div className={cn("w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-md flex-shrink-0", p.color)}>
                                    <span className="text-lg">{p.icon}</span>
                                </div>
                                <div className="flex-1">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">{p.name} Username</label>
                                    <input type="text" value={profiles[p.key].username}
                                        onChange={(e) => setProfiles(prev => ({ ...prev, [p.key]: { ...prev[p.key], username: e.target.value } }))}
                                        className={inputClass} placeholder={`Enter your ${p.name} username`} />
                                </div>
                                {profiles[p.key].connected && (
                                    <Badge variant="success" size="sm" className="flex-shrink-0 mt-6">
                                        <CheckCircle className="w-3 h-3 mr-1" /> Linked
                                    </Badge>
                                )}
                            </div>
                        ))}
                        <div className="flex gap-3 pt-2">
                            <Button variant="gradient" onClick={handleSaveProfiles}>
                                <Save className="w-4 h-4 mr-1.5" /> Save & Connect
                            </Button>
                            <Button variant="secondary" onClick={() => setIsEditing(false)}>Cancel</Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Platform Stats Cards */}
            <div className="grid lg:grid-cols-3 gap-6">
                {platforms.map(p => {
                    const ps = stats[p.key];
                    const pr = profiles[p.key];
                    const linked = pr.connected && pr.username;
                    return (
                        <Card key={p.key} hover className="overflow-hidden">
                            <CardHeader className={cn("bg-gradient-to-r rounded-t-2xl border-b-0", p.bgColor)}>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={cn("w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-md", p.color)}>
                                            <span className="text-lg">{p.icon}</span>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900">{p.name}</h3>
                                            {linked && <p className="text-xs text-gray-500">@{pr.username}</p>}
                                        </div>
                                    </div>
                                    {linked ? (
                                        <a href={`${p.url}/${pr.username}`} target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-white/50 rounded-lg transition-colors">
                                            <ExternalLink className="w-4 h-4 text-gray-500" />
                                        </a>
                                    ) : <Badge variant="default" size="sm">Not linked</Badge>}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {!linked ? (
                                    <div className="text-center py-8">
                                        <Code2 className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                                        <p className="text-sm text-gray-500 font-medium">Not connected</p>
                                        <p className="text-xs text-gray-400 mt-1">Click &quot;Link Accounts&quot; to connect</p>
                                    </div>
                                ) : ps.loading ? (
                                    <div className="text-center py-8">
                                        <RefreshCw className="w-8 h-8 mx-auto text-[#A52422] animate-spin mb-3" />
                                        <p className="text-sm text-gray-500">Fetching stats...</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Trophy className="w-5 h-5 text-amber-500" />
                                                <span className="text-sm font-medium text-gray-600">Score</span>
                                            </div>
                                            <span className={cn("text-2xl font-bold", getScoreColor(Math.min(100, ps.score / 10)))}>{ps.score}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <CheckCircle className="w-5 h-5 text-emerald-500" />
                                                <span className="text-sm font-medium text-gray-600">Solved</span>
                                            </div>
                                            <span className="text-xl font-bold text-gray-900">{ps.totalSolved}</span>
                                        </div>

                                        {/* Difficulty bars (LeetCode-style) */}
                                        {(ps.easy > 0 || ps.medium > 0 || ps.hard > 0) && (
                                            <div className="space-y-2 pt-2">
                                                {[
                                                    { label: 'Easy', count: ps.easy, color: 'from-emerald-400 to-green-500', textColor: 'text-emerald-600' },
                                                    { label: 'Medium', count: ps.medium, color: 'from-amber-400 to-orange-500', textColor: 'text-amber-600' },
                                                    { label: 'Hard', count: ps.hard, color: 'from-red-400 to-rose-500', textColor: 'text-red-600' },
                                                ].map(d => (
                                                    <div key={d.label} className="flex items-center gap-3">
                                                        <span className={cn("text-xs font-medium w-14", d.textColor)}>{d.label}</span>
                                                        <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                                                            <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-1000", d.color)}
                                                                style={{ width: `${Math.min(100, (d.count / Math.max(1, ps.totalSolved)) * 100)}%` }} />
                                                        </div>
                                                        <span className="text-xs font-bold text-gray-600 w-8 text-right">{d.count}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {ps.rank && (
                                            <div className="flex items-center justify-between pt-1">
                                                <div className="flex items-center gap-2">
                                                    <Star className="w-5 h-5 text-red-500" />
                                                    <span className="text-sm font-medium text-gray-600">Rank</span>
                                                </div>
                                                <Badge variant="gradient" size="sm">{ps.rank}</Badge>
                                            </div>
                                        )}

                                        {/* Manual input for HR/CC when API fails */}
                                        {ps.totalSolved === 0 && ps.score === 0 && p.key !== 'leetcode' && (
                                            <div className="pt-2 border-t border-gray-100">
                                                <div className="flex items-start gap-2 mb-3">
                                                    <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                                    <p className="text-xs text-amber-600">API unavailable. Enter scores manually.</p>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="text-xs font-medium text-gray-500">Problems Solved</label>
                                                        <input type="number" min={0} value={manualInputs[p.key as 'hackerrank' | 'codechef'].totalSolved}
                                                            onChange={(e) => setManualInputs(prev => ({ ...prev, [p.key]: { ...prev[p.key as 'hackerrank' | 'codechef'], totalSolved: Number(e.target.value) } }))}
                                                            className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-medium text-gray-500">Score / Rating</label>
                                                        <input type="number" min={0} value={manualInputs[p.key as 'hackerrank' | 'codechef'].score}
                                                            onChange={(e) => setManualInputs(prev => ({ ...prev, [p.key]: { ...prev[p.key as 'hackerrank' | 'codechef'], score: Number(e.target.value) } }))}
                                                            className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500" />
                                                    </div>
                                                </div>
                                                <Button size="sm" variant="secondary" className="w-full mt-2" onClick={() => handleSaveManual(p.key as 'hackerrank' | 'codechef')}>
                                                    <Save className="w-3 h-3 mr-1" /> Save Scores
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {/* Comparison Chart */}
            {connectedPlatforms > 0 && (
                <Card>
                    <CardHeader className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-t-2xl border-b-0">
                        <h2 className="font-bold text-gray-900 flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-[#8B1A1A]" /> Platform Comparison
                        </h2>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            {platforms.filter(p => profiles[p.key].connected).map(p => {
                                const ps2 = stats[p.key];
                                const max = Math.max(stats.leetcode.totalSolved, stats.hackerrank.totalSolved, stats.codechef.totalSolved, 1);
                                return (
                                    <div key={p.key} className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{p.icon}</span>
                                                <span className="text-sm font-semibold text-gray-700">{p.name}</span>
                                            </div>
                                            <span className="text-sm font-bold text-gray-900">{ps2.totalSolved} solved</span>
                                        </div>
                                        <div className="h-5 bg-gray-100 rounded-full overflow-hidden">
                                            <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-1000 ease-out", p.color)}
                                                style={{ width: `${(ps2.totalSolved / max) * 100}%` }} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
