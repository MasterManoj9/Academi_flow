import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useApp } from '@/context/AppContext';
import {
    BookOpen, Plus, Save, Trash2, Calendar, Clock, Search, ChevronDown, ChevronUp, Edit3,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';
import { saveDiaryToFirestore } from '@/utils/firestoreSync';

interface DiaryEntry {
    id: string;
    title: string;
    content: string;
    date: string; // ISO string
    mood?: 'happy' | 'neutral' | 'stressed' | 'motivated';
}

const STORAGE_KEY = 'academiflow_diary';
const MOODS = [
    { key: 'happy' as const, emoji: '😊', label: 'Happy' },
    { key: 'neutral' as const, emoji: '😐', label: 'Neutral' },
    { key: 'stressed' as const, emoji: '😰', label: 'Stressed' },
    { key: 'motivated' as const, emoji: '🔥', label: 'Motivated' },
];

export function Diary() {
    const { showToast, user, isDataLoading } = useApp();
    const [entries, setEntries] = useState<DiaryEntry[]>(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) return JSON.parse(saved);
        } catch { /* ignore */ }
        return [];
    });

    // Re-read diary from localStorage after Firestore data finishes loading
    useEffect(() => {
        if (!isDataLoading && user?.uid) {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed)) {
                        setEntries(parsed);
                        return;
                    }
                }
            } catch { /* ignore */ }
            setEntries([]);
        }
    }, [isDataLoading, user?.uid]);

    const [isWriting, setIsWriting] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [mood, setMood] = useState<DiaryEntry['mood']>('neutral');
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const saveEntries = (updated: DiaryEntry[]) => {
        setEntries(updated);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)); } catch { /* ignore */ }
        // Also sync to Firestore
        if (user?.uid) saveDiaryToFirestore(user.uid, updated);
    };

    const handleNewEntry = () => {
        setIsWriting(true);
        setEditingId(null);
        setTitle('');
        setContent('');
        setMood('neutral');
    };

    const handleEdit = (entry: DiaryEntry) => {
        setIsWriting(true);
        setEditingId(entry.id);
        setTitle(entry.title);
        setContent(entry.content);
        setMood(entry.mood || 'neutral');
    };

    const handleSave = () => {
        if (!title.trim()) {
            showToast('Please enter a title for your entry', 'error');
            return;
        }
        if (!content.trim()) {
            showToast('Please write something in your diary', 'error');
            return;
        }

        if (editingId) {
            const updated = entries.map(e => e.id === editingId ? { ...e, title: title.trim(), content: content.trim(), mood } : e);
            saveEntries(updated);
            showToast('Entry updated!', 'success');
        } else {
            const newEntry: DiaryEntry = {
                id: `diary-${Date.now()}`,
                title: title.trim(),
                content: content.trim(),
                date: new Date().toISOString(),
                mood,
            };
            saveEntries([newEntry, ...entries]);
            showToast('New diary entry saved!', 'success');
        }

        setIsWriting(false);
        setEditingId(null);
        setTitle('');
        setContent('');
        setMood('neutral');
    };

    const handleDelete = (id: string) => {
        saveEntries(entries.filter(e => e.id !== id));
        showToast('Entry deleted', 'success');
    };

    const handleCancel = () => {
        setIsWriting(false);
        setEditingId(null);
        setTitle('');
        setContent('');
        setMood('neutral');
    };

    const filteredEntries = useMemo(() => {
        if (!searchTerm.trim()) return entries;
        const lower = searchTerm.toLowerCase();
        return entries.filter(e =>
            e.title.toLowerCase().includes(lower) ||
            e.content.toLowerCase().includes(lower) ||
            format(new Date(e.date), 'MMMM dd, yyyy').toLowerCase().includes(lower)
        );
    }, [entries, searchTerm]);

    // Group entries by month
    const groupedEntries = useMemo(() => {
        const groups: { [key: string]: DiaryEntry[] } = {};
        filteredEntries.forEach(e => {
            const monthKey = format(new Date(e.date), 'MMMM yyyy');
            if (!groups[monthKey]) groups[monthKey] = [];
            groups[monthKey].push(e);
        });
        return groups;
    }, [filteredEntries]);

    const moodEmoji = (m?: DiaryEntry['mood']) => MOODS.find(md => md.key === m)?.emoji || '📝';

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-lg shadow-rose-200/50">
                            <BookOpen className="w-6 h-6 text-white" />
                        </div>
                        My Diary
                    </h1>
                    <p className="text-gray-500 mt-2">
                        {entries.length === 0 ? 'Start writing your thoughts' : `${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} written`}
                    </p>
                </div>
                <Button variant="gradient" size="sm" onClick={handleNewEntry} disabled={isWriting}>
                    <Plus className="w-4 h-4 mr-1.5" />
                    New Entry
                </Button>
            </div>

            {/* Writing Area */}
            {isWriting && (
                <Card className="border-2 border-rose-200 shadow-lg shadow-rose-100/50 animate-in slide-in-from-top-4 duration-300">
                    <CardHeader className="bg-gradient-to-r from-rose-50 to-pink-50 rounded-t-2xl border-b-0">
                        <div className="flex items-center justify-between">
                            <h2 className="font-bold text-gray-900 flex items-center gap-2">
                                <Edit3 className="w-5 h-5 text-rose-600" />
                                {editingId ? 'Edit Entry' : 'New Entry'}
                            </h2>
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <Calendar className="w-4 h-4" />
                                {format(new Date(), 'MMMM dd, yyyy')}
                                <Clock className="w-4 h-4 ml-2" />
                                {format(new Date(), 'hh:mm a')}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Title */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title</label>
                            <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 font-medium focus:outline-none focus:ring-2 focus:ring-rose-400 focus:bg-white transition-all"
                                placeholder="What's on your mind today?" autoFocus />
                        </div>

                        {/* Mood */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">How are you feeling?</label>
                            <div className="flex gap-2">
                                {MOODS.map(m => (
                                    <button key={m.key} onClick={() => setMood(m.key)}
                                        className={cn("flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all text-sm font-medium",
                                            mood === m.key ? 'border-rose-400 bg-rose-50 text-rose-700' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                                        )}>
                                        <span className="text-lg">{m.emoji}</span>
                                        {m.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Content */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Write your thoughts...</label>
                            <textarea value={content} onChange={e => setContent(e.target.value)} rows={8}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-rose-400 focus:bg-white transition-all resize-none leading-relaxed"
                                placeholder="Dear diary..." />
                        </div>

                        <div className="flex gap-3">
                            <Button variant="gradient" onClick={handleSave}>
                                <Save className="w-4 h-4 mr-1.5" />
                                {editingId ? 'Update Entry' : 'Save Entry'}
                            </Button>
                            <Button variant="secondary" onClick={handleCancel}>Cancel</Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Search */}
            {entries.length > 0 && (
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-400 shadow-sm"
                        placeholder="Search entries by title, content, or date..." />
                </div>
            )}

            {/* Entries Timeline */}
            {entries.length === 0 && !isWriting ? (
                <Card>
                    <CardContent className="py-16 text-center">
                        <BookOpen className="w-16 h-16 mx-auto text-gray-200 mb-4" />
                        <h3 className="text-lg font-bold text-gray-700">Your diary is empty</h3>
                        <p className="text-sm text-gray-500 mt-2 mb-6">Start writing your first entry to keep track of your thoughts and experiences.</p>
                        <Button variant="gradient" onClick={handleNewEntry}>
                            <Plus className="w-4 h-4 mr-1.5" /> Write First Entry
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                Object.entries(groupedEntries).map(([month, monthEntries]) => (
                    <div key={month}>
                        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            {month}
                        </h3>
                        <div className="space-y-3">
                            {monthEntries.map((entry, idx) => {
                                const isExpanded = expandedId === entry.id;
                                return (
                                    <Card key={entry.id} hover className="animate-in fade-in" style={{ animationDelay: `${idx * 40}ms` }}>
                                        <CardContent className="p-0">
                                            {/* Header - always visible */}
                                            <button
                                                onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                                                className="w-full flex items-center gap-4 p-4 text-left hover:bg-gray-50/50 transition-colors rounded-2xl"
                                            >
                                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-rose-100 to-pink-100 flex items-center justify-center flex-shrink-0">
                                                    <span className="text-2xl">{moodEmoji(entry.mood)}</span>
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-bold text-gray-900 truncate">{entry.title}</h4>
                                                    <div className="flex items-center gap-3 mt-0.5">
                                                        <span className="text-xs text-gray-500 flex items-center gap-1">
                                                            <Calendar className="w-3 h-3" />
                                                            {format(new Date(entry.date), 'MMM dd, yyyy')}
                                                        </span>
                                                        <span className="text-xs text-gray-500 flex items-center gap-1">
                                                            <Clock className="w-3 h-3" />
                                                            {format(new Date(entry.date), 'hh:mm a')}
                                                        </span>
                                                    </div>
                                                </div>
                                                {!isExpanded && (
                                                    <p className="hidden md:block text-sm text-gray-400 max-w-xs truncate">{entry.content}</p>
                                                )}
                                                {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />}
                                            </button>

                                            {/* Expanded content */}
                                            {isExpanded && (
                                                <div className="px-5 pb-5 animate-in fade-in duration-200">
                                                    <div className="border-t border-gray-100 pt-4">
                                                        <div className="bg-gradient-to-r from-rose-50/50 to-pink-50/50 rounded-xl p-5 mb-4">
                                                            <p className="text-gray-800 whitespace-pre-wrap leading-relaxed">{entry.content}</p>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); handleEdit(entry); }}>
                                                                <Edit3 className="w-3 h-3 mr-1" /> Edit
                                                            </Button>
                                                            <Button size="sm" variant="danger" onClick={(e) => { e.stopPropagation(); handleDelete(entry.id); }}>
                                                                <Trash2 className="w-3 h-3 mr-1" /> Delete
                                                            </Button>
                                                            <Badge variant="default" size="sm" className="ml-auto">
                                                                {MOODS.find(m => m.key === entry.mood)?.emoji} {MOODS.find(m => m.key === entry.mood)?.label || 'Entry'}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    </div>
                ))
            )}

            {filteredEntries.length === 0 && entries.length > 0 && (
                <Card>
                    <CardContent className="py-12 text-center">
                        <Search className="w-10 h-10 mx-auto text-gray-300 mb-3" />
                        <p className="font-medium text-gray-600">No entries match your search</p>
                        <p className="text-sm text-gray-400 mt-1">Try a different keyword</p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
