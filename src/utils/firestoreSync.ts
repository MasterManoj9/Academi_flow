/**
 * Firestore Data Sync Utility
 * Handles reading/writing student academic data to Firestore subcollections.
 * Data is stored under: users/{uid}/subjects, users/{uid}/marks, etc.
 */
import { db } from '@/firebase';
import {
    doc,
    setDoc,
    getDoc,
    serverTimestamp,
} from 'firebase/firestore';
import type { Subject, Mark, Task, AIInsight, ShareToken } from '@/types';

// ─── Helper: Serialize dates for Firestore ────────────────────────
function serializeDate(d: Date | string | undefined): string {
    if (!d) return new Date().toISOString();
    return d instanceof Date ? d.toISOString() : d;
}

// ─── SUBJECTS ─────────────────────────────────────────────────────
export async function saveSubjectsToFirestore(uid: string, subjects: Subject[]) {
    try {
        await setDoc(doc(db, 'userData', uid), {
            subjects: JSON.stringify(subjects),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save subjects:', err);
    }
}

// ─── MARKS ────────────────────────────────────────────────────────
export async function saveMarksToFirestore(uid: string, marks: Mark[]) {
    try {
        const serialized = marks.map(m => ({ ...m, date: serializeDate(m.date) }));
        await setDoc(doc(db, 'userData', uid), {
            marks: JSON.stringify(serialized),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save marks:', err);
    }
}

// ─── TASKS ────────────────────────────────────────────────────────
export async function saveTasksToFirestore(uid: string, tasks: Task[]) {
    try {
        const serialized = tasks.map(t => ({
            ...t,
            dueDate: serializeDate(t.dueDate),
            createdAt: serializeDate(t.createdAt),
        }));
        await setDoc(doc(db, 'userData', uid), {
            tasks: JSON.stringify(serialized),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save tasks:', err);
    }
}

// ─── INSIGHTS ─────────────────────────────────────────────────────
export async function saveInsightsToFirestore(uid: string, insights: AIInsight[]) {
    try {
        const serialized = insights.map(i => ({
            ...i,
            createdAt: serializeDate(i.createdAt),
        }));
        await setDoc(doc(db, 'userData', uid), {
            insights: JSON.stringify(serialized),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save insights:', err);
    }
}

// ─── SHARE TOKEN ──────────────────────────────────────────────────
export async function saveShareTokenToFirestore(uid: string, token: ShareToken | null) {
    try {
        if (token) {
            const tokenJson = JSON.stringify({
                ...token,
                expiresAt: serializeDate(token.expiresAt),
                createdAt: serializeDate(token.createdAt),
            });

            // Save in userData for the student's own reference
            await setDoc(doc(db, 'userData', uid), {
                shareToken: tokenJson,
                updatedAt: serverTimestamp(),
            }, { merge: true });

            // Also save in a public shareTokens collection keyed by token string
            // This allows the mentor view to look up by token directly
            await setDoc(doc(db, 'shareTokens', token.token), {
                uid,
                token: token.token,
                isActive: token.isActive,
                expiresAt: serializeDate(token.expiresAt),
                createdAt: serverTimestamp(),
            });
        } else {
            // Revoke: clear from userData
            await setDoc(doc(db, 'userData', uid), {
                shareToken: null,
                updatedAt: serverTimestamp(),
            }, { merge: true });
        }
    } catch (err) {
        console.error('Failed to save share token:', err);
    }
}

// ─── ATTENDANCE ───────────────────────────────────────────────────
export async function saveAttendanceToFirestore(uid: string, attendance: unknown[]) {
    try {
        await setDoc(doc(db, 'userData', uid), {
            attendance: JSON.stringify(attendance),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save attendance:', err);
    }
}

// ─── DIARY ────────────────────────────────────────────────────────
export async function saveDiaryToFirestore(uid: string, diary: unknown[]) {
    try {
        await setDoc(doc(db, 'userData', uid), {
            diary: JSON.stringify(diary),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save diary:', err);
    }
}

// ─── CODING PROFILES ─────────────────────────────────────────────
export async function saveCodingProfilesToFirestore(uid: string, profiles: unknown) {
    try {
        await setDoc(doc(db, 'userData', uid), {
            codingProfiles: JSON.stringify(profiles),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save coding profiles:', err);
    }
}

// ─── CODING STATS ────────────────────────────────────────────────
export async function saveCodingStatsToFirestore(uid: string, stats: unknown) {
    try {
        await setDoc(doc(db, 'userData', uid), {
            codingStats: JSON.stringify(stats),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save coding stats:', err);
    }
}

// ─── STUDENT PROFILE EXTRAS (cgpaGoal, lastSemesterGPA, photoURL) ─
export async function saveStudentProfileExtrasToFirestore(uid: string, extras: { cgpaGoal: number; lastSemesterGPA: number; photoURL: string }) {
    try {
        await setDoc(doc(db, 'userData', uid), {
            studentProfileExtra: JSON.stringify(extras),
            updatedAt: serverTimestamp(),
        }, { merge: true });
    } catch (err) {
        console.error('Failed to save student profile extras:', err);
    }
}

// ─── LOAD ALL USER DATA ───────────────────────────────────────────
export interface UserData {
    subjects: Subject[];
    marks: Mark[];
    tasks: Task[];
    insights: AIInsight[];
    shareToken: ShareToken | null;
    attendance: unknown[] | null;
    diary: unknown[] | null;
    codingProfiles: unknown | null;
    codingStats: unknown | null;
    studentProfileExtra: { cgpaGoal: number; lastSemesterGPA: number; photoURL: string } | null;
}

export async function loadUserDataFromFirestore(uid: string): Promise<UserData | null> {
    try {
        const snap = await getDoc(doc(db, 'userData', uid));
        if (!snap.exists()) return null;

        const data = snap.data();

        const subjects: Subject[] = data.subjects ? JSON.parse(data.subjects) : [];
        const marks: Mark[] = data.marks
            ? JSON.parse(data.marks).map((m: Record<string, unknown>) => ({ ...m, date: new Date(m.date as string) }))
            : [];
        const tasks: Task[] = data.tasks
            ? JSON.parse(data.tasks).map((t: Record<string, unknown>) => ({
                ...t,
                dueDate: new Date(t.dueDate as string),
                createdAt: new Date(t.createdAt as string),
            }))
            : [];
        const insights: AIInsight[] = data.insights
            ? JSON.parse(data.insights).map((i: Record<string, unknown>) => ({
                ...i,
                createdAt: new Date(i.createdAt as string),
            }))
            : [];
        const shareToken: ShareToken | null = data.shareToken
            ? (() => {
                const t = JSON.parse(data.shareToken);
                return { ...t, expiresAt: new Date(t.expiresAt), createdAt: new Date(t.createdAt) };
            })()
            : null;
        const attendance = data.attendance ? JSON.parse(data.attendance) : null;
        const diary = data.diary ? JSON.parse(data.diary) : null;
        const codingProfiles = data.codingProfiles ? JSON.parse(data.codingProfiles) : null;
        const codingStats = data.codingStats ? JSON.parse(data.codingStats) : null;
        const studentProfileExtra = data.studentProfileExtra ? JSON.parse(data.studentProfileExtra) : null;

        return { subjects, marks, tasks, insights, shareToken, attendance, diary, codingProfiles, codingStats, studentProfileExtra };
    } catch (err) {
        console.error('Failed to load user data from Firestore:', err);
        return null;
    }
}

// ─── LOAD DATA FOR MENTOR VIEW (by share token) ──────────────────
export async function loadStudentDataByToken(token: string): Promise<{
    profile: { name: string; email: string; branch: string; semester: number; currentCGPA: number; cgpaGoal: number };
    subjects: Subject[];
    tasks: Task[];
    attendance: unknown[] | null;
} | null> {
    try {
        // Step 1: Look up the token in the shareTokens collection (direct lookup by token ID)
        const tokenSnap = await getDoc(doc(db, 'shareTokens', token));
        if (!tokenSnap.exists()) {
            console.log('Share token not found in Firestore');
            return null;
        }

        const tokenData = tokenSnap.data();

        // Validate token is active and not expired
        if (!tokenData.isActive) {
            console.log('Share token is no longer active');
            return null;
        }
        const expiresAt = new Date(tokenData.expiresAt);
        if (expiresAt < new Date()) {
            console.log('Share token has expired');
            return null;
        }

        const uid = tokenData.uid;
        if (!uid) {
            console.log('Share token has no associated user ID');
            return null;
        }

        // Step 2: Load the student's userData document
        const userDataSnap = await getDoc(doc(db, 'userData', uid));
        const userData = userDataSnap.exists() ? userDataSnap.data() : null;

        // Step 3: Load student profile from students collection
        const studentSnap = await getDoc(doc(db, 'students', uid));
        const studentData = studentSnap.exists() ? studentSnap.data() : null;

        // Step 4: Load user profile for name details
        const userSnap = await getDoc(doc(db, 'users', uid));
        const userProfileData = userSnap.exists() ? userSnap.data() : null;

        const profile = {
            name: userProfileData?.name || studentData?.name || 'Student',
            email: userProfileData?.email || studentData?.email || '',
            branch: studentData?.branch || 'Not specified',
            semester: studentData?.semester || 1,
            currentCGPA: studentData?.cgpa || 0,
            cgpaGoal: 0,
        };

        const subjects: Subject[] = userData?.subjects ? JSON.parse(userData.subjects) : [];
        const tasks: Task[] = userData?.tasks
            ? JSON.parse(userData.tasks).map((t: Record<string, unknown>) => ({
                ...t,
                dueDate: new Date(t.dueDate as string),
                createdAt: new Date(t.createdAt as string),
            }))
            : [];
        const attendance = userData?.attendance ? JSON.parse(userData.attendance) : null;

        return { profile, subjects, tasks, attendance };
    } catch (err) {
        console.error('Failed to load student data by token:', err);
        return null;
    }
}
