import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { ThemeProvider, useTheme } from './ThemeContext';
import { ToastProvider, useToast } from './ToastContext';
import { User, StudentProfile, Subject, Mark, Task, Opportunity, AIInsight, ShareToken, EventTicket, EventVenue, EventTicketStatus } from '@/types';
import { defaultStudentProfile, defaultSubjects, defaultMarks, defaultTasks, defaultInsights, defaultShareToken } from '@/data/mockData';
import {
  loadUserDataFromFirestore,
  saveSubjectsToFirestore,
  saveMarksToFirestore,
  saveTasksToFirestore,
  saveInsightsToFirestore,
  saveShareTokenToFirestore,
  saveStudentProfileExtrasToFirestore,
} from '@/utils/firestoreSync';

// firebase services (initialised in ../firebase.ts)
import { auth, db } from '@/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  getDocs,
  getDoc,
  deleteDoc,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
  addDoc,
} from 'firebase/firestore';


interface AppContextType {
  // Auth State
  user: User | null;
  isLoading: boolean;
  isDataLoading: boolean;
  isAuthenticated: boolean;

  // Student Profile
  studentProfile: StudentProfile;
  setStudentProfile: React.Dispatch<React.SetStateAction<StudentProfile>>;

  // Academic Data
  subjects: Subject[];
  setSubjects: React.Dispatch<React.SetStateAction<Subject[]>>;
  marks: Mark[];
  setMarks: React.Dispatch<React.SetStateAction<Mark[]>>;

  // Tasks
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  updateTaskStatus: (taskId: string, status: Task['status']) => void;
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => void;
  deleteTask: (taskId: string) => void;
  editTask: (taskId: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;

  // Opportunities – now Firestore-backed
  opportunities: Opportunity[];
  addOpportunity: (opp: Omit<Opportunity, 'id' | 'postedAt'>) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;

  // AI Insights
  insights: AIInsight[];
  setInsights: React.Dispatch<React.SetStateAction<AIInsight[]>>;
  markInsightAsRead: (insightId: string) => void;

  // Share Token
  shareToken: ShareToken | null;
  setShareToken: React.Dispatch<React.SetStateAction<ShareToken | null>>;

  // Event Tickets
  eventTickets: EventTicket[];
  submitEventTicket: (ticket: { eventName: string; purpose: string; timings: string; venue: EventVenue }) => Promise<void>;
  reviewEventTicket: (ticketId: string, status: 'agreed' | 'rejected', adminNote?: string) => Promise<void>;

  // Registered Students (for Admin Dashboard)
  registeredStudents: RegisteredStudent[];

  // Auth Actions
  login: (email: string, password: string, role: 'student' | 'admin') => Promise<{ role: 'student' | 'admin'; isOnboarded: boolean }>;
  signup: (data: SignUpData) => Promise<void>;
  logout: () => void;
  updateUserProfile: (updates: { name?: string }) => void;

  // Toast
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;

  // Theme
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

// Sign-up form data
export interface SignUpData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  semester: number;
  branch: string;
}

// Registered student record for admin dashboard
export interface RegisteredStudent {
  id: string;
  name: string;
  email: string;
  branch: string;
  semester: number;
  cgpa: number;
  status: 'active' | 'at-risk';
  joinedAt: Date;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const toastActions = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [studentProfile, setStudentProfile] = useState<StudentProfile>({ ...defaultStudentProfile });
  const [subjects, setSubjects] = useState<Subject[]>([...defaultSubjects]);
  const [marks, setMarks] = useState<Mark[]>([...defaultMarks]);
  const [tasks, setTasks] = useState<Task[]>([...defaultTasks]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([...defaultInsights]);
  const [shareToken, setShareToken] = useState<ShareToken | null>(defaultShareToken);

  // Track whether initial data has been loaded from Firestore to avoid syncing defaults back
  const dataLoadedRef = useRef(false);
  const [isDataLoading, setIsDataLoading] = useState(false);



  // Registered students list — loaded from Firestore
  const [registeredStudents, setRegisteredStudents] = useState<RegisteredStudent[]>([]);

  // ── Load registered students from Firestore on mount ──
  useEffect(() => {
    const loadStudents = async () => {
      try {
        const studentsRef = collection(db, 'students');
        const q = query(studentsRef, orderBy('joinedAt', 'desc'));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const students = snapshot.docs.map(docSnap => {
            const data = docSnap.data();
            const cgpa = data.cgpa ?? 0;
            return {
              id: docSnap.id,
              name: data.name ?? '',
              email: data.email ?? '',
              branch: data.branch ?? 'Not specified',
              semester: data.semester ?? 1,
              cgpa,
              status: cgpa < 3 && cgpa > 0 ? 'at-risk' : 'active',
              joinedAt: data.joinedAt?.toDate?.() ?? new Date(),
            } as RegisteredStudent;
          });
          setRegisteredStudents(students);
        }
      } catch (err) {
        console.error('Failed to load students from Firestore:', err);
      }
    };
    loadStudents();
  }, []);

  // ── Sync student profile changes back to Firestore 'students' collection ──
  useEffect(() => {
    // Only sync when we have a logged-in student user
    if (!user || !user.uid || user.role !== 'student') return;
    // Don't sync empty/default profile
    if (!studentProfile.uid) return;

    const syncTimeout = setTimeout(async () => {
      try {
        const studentRef = doc(db, 'students', user.uid);
        const studentSnap = await getDoc(studentRef);
        if (studentSnap.exists()) {
          await updateDoc(studentRef, {
            name: studentProfile.name,
            branch: studentProfile.branch,
            semester: studentProfile.semester,
            cgpa: studentProfile.currentCGPA,
            status: studentProfile.currentCGPA < 3 && studentProfile.currentCGPA > 0 ? 'at-risk' : 'active',
          });
        }
      } catch (err) {
        console.error('Failed to sync student profile to Firestore:', err);
      }

      // Also update local registeredStudents so admin sees live data
      setRegisteredStudents(prev =>
        prev.map(s =>
          s.id === user.uid
            ? {
              ...s,
              name: studentProfile.name,
              branch: studentProfile.branch,
              semester: studentProfile.semester,
              cgpa: studentProfile.currentCGPA,
              status: studentProfile.currentCGPA < 3 && studentProfile.currentCGPA > 0 ? 'at-risk' : 'active',
            }
            : s
        )
      );
    }, 1000); // Debounce by 1 second

    return () => clearTimeout(syncTimeout);
  }, [
    user,
    studentProfile.uid,
    studentProfile.name,
    studentProfile.branch,
    studentProfile.semester,
    studentProfile.currentCGPA,
  ]);

  // ── Load opportunities from Firestore on mount ──
  useEffect(() => {
    const loadOpportunities = async () => {
      try {
        const oppsRef = collection(db, 'opportunities');
        const q = query(oppsRef, orderBy('postedAt', 'desc'));
        const snapshot = await getDocs(q);
        const opps = snapshot.docs.map(docSnap => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            title: data.title ?? '',
            company: data.company ?? '',
            type: data.type ?? 'internship',
            description: data.description ?? '',
            eligibilityCGPA: data.eligibilityCGPA ?? 0,
            eligibleBranches: data.eligibleBranches ?? [],
            eligibleSemesters: data.eligibleSemesters ?? [],
            deadline: data.deadline?.toDate?.() ?? new Date(),
            applicationLink: data.applicationLink ?? '',
            postedAt: data.postedAt?.toDate?.() ?? new Date(),
          } as Opportunity;
        });
        setOpportunities(opps);
      } catch (err) {
        console.error('Failed to load opportunities from Firestore:', err);
      }
    };
    loadOpportunities();
  }, []);

  // ── Add a new opportunity (admin action) ──
  const addOpportunity = async (opp: Omit<Opportunity, 'id' | 'postedAt'>) => {
    try {
      const docRef = await addDoc(collection(db, 'opportunities'), {
        ...opp,
        deadline: opp.deadline,
        postedAt: serverTimestamp(),
      });

      // Update local state immediately
      const newOpp: Opportunity = {
        ...opp,
        id: docRef.id,
        postedAt: new Date(),
      };
      setOpportunities(prev => [newOpp, ...prev]);
      showToast('Opportunity posted successfully!', 'success');
    } catch (err) {
      console.error('Failed to add opportunity:', err);
      showToast('Failed to post opportunity. Please try again.', 'error');
      throw err;
    }
  };

  // ── Delete an opportunity (admin action) ──
  const deleteOpportunity = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'opportunities', id));
      setOpportunities(prev => prev.filter(o => o.id !== id));
      showToast('Opportunity deleted successfully', 'success');
    } catch (err) {
      console.error('Failed to delete opportunity:', err);
      showToast('Failed to delete opportunity.', 'error');
    }
  };

  // Helper: prepare state for a fresh data load (called on login before Firestore loads)
  const prepareForDataLoad = useCallback((u: User) => {
    // Prevent sync effects from pushing stale/empty data to Firestore
    dataLoadedRef.current = false;
    // Clear component-level localStorage to prevent stale data flash
    localStorage.removeItem('academiflow_attendance');
    localStorage.removeItem('academiflow_diary');
    localStorage.removeItem('academiflow_coding_profiles');
    localStorage.removeItem('academiflow_coding_stats');
    // Set profile with new user info — Firestore data will fill in the rest
    setStudentProfile({
      ...defaultStudentProfile,
      uid: u.uid,
      name: u.name,
      email: u.email,
      photoURL: '',
    });
    // Set empty state — data-loading effect will populate from Firestore
    setSubjects([]);
    setMarks([]);
    setTasks([]);
    setInsights([]);
    setShareToken(null);
  }, []);

  useEffect(() => {
    // Check for existing session
    const savedUser = localStorage.getItem('academiflow_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser) as User;
      setUser(parsed);
      // Prevent sync effects from firing before Firestore data is loaded
      dataLoadedRef.current = false;
      // Sync basic info immediately
      setStudentProfile(prev => ({
        ...prev,
        uid: parsed.uid,
        name: parsed.name,
        email: parsed.email,
      }));

      // Also fetch the student's saved profile from Firestore for accurate data
      if (parsed.role === 'student') {
        (async () => {
          try {
            const studentSnap = await getDoc(doc(db, 'students', parsed.uid));
            if (studentSnap.exists()) {
              const data = studentSnap.data();
              setStudentProfile(prev => ({
                ...prev,
                branch: data.branch ?? prev.branch,
                semester: data.semester ?? prev.semester,
                currentCGPA: data.cgpa ?? prev.currentCGPA,
              }));
            }
          } catch (err) {
            console.error('Failed to load student profile from Firestore:', err);
          }
        })();
      }
    }
    setIsLoading(false);
  }, []);

  // ─── Load ALL user data from Firestore after user is set ────────
  useEffect(() => {
    if (!user || user.role !== 'student') return;
    dataLoadedRef.current = false;
    setIsDataLoading(true);
    (async () => {
      try {
        const data = await loadUserDataFromFirestore(user.uid);
        if (data) {
          // ── State-managed data ──
          setSubjects(data.subjects);
          setMarks(data.marks);
          setTasks(data.tasks);
          setInsights(data.insights);
          if (data.shareToken) setShareToken(data.shareToken);
          else setShareToken(null);

          // ── Component-level localStorage data ──
          // Write Firestore data to localStorage so components pick it up
          if (data.attendance) {
            localStorage.setItem('academiflow_attendance', JSON.stringify(data.attendance));
          }
          if (data.diary) {
            localStorage.setItem('academiflow_diary', JSON.stringify(data.diary));
          }
          if (data.codingProfiles) {
            localStorage.setItem('academiflow_coding_profiles', JSON.stringify(data.codingProfiles));
          }
          if (data.codingStats) {
            localStorage.setItem('academiflow_coding_stats', JSON.stringify(data.codingStats));
          }

          // ── Student profile extras (cgpaGoal, lastSemesterGPA, photoURL) ──
          if (data.studentProfileExtra) {
            setStudentProfile(prev => ({
              ...prev,
              cgpaGoal: data.studentProfileExtra!.cgpaGoal ?? prev.cgpaGoal,
              lastSemesterGPA: data.studentProfileExtra!.lastSemesterGPA ?? prev.lastSemesterGPA,
              photoURL: data.studentProfileExtra!.photoURL ?? prev.photoURL,
            }));
          }
        } else {
          // New user — no data in Firestore, ensure clean empty state
          setSubjects([]);
          setMarks([]);
          setTasks([]);
          setInsights([]);
          setShareToken(null);
        }
        // Mark data as loaded so sync effects can start
        setTimeout(() => {
          dataLoadedRef.current = true;
          setIsDataLoading(false);
        }, 500);
      } catch (err) {
        console.error('Failed to load user data from Firestore:', err);
        dataLoadedRef.current = true;
        setIsDataLoading(false);
      }
    })();
  }, [user?.uid]);

  // ─── Auto-sync subjects to Firestore ────────────────────────────
  useEffect(() => {
    if (!user || user.role !== 'student' || !dataLoadedRef.current) return;
    const t = setTimeout(() => saveSubjectsToFirestore(user.uid, subjects), 1000);
    return () => clearTimeout(t);
  }, [subjects, user?.uid]);

  // ─── Auto-sync marks to Firestore ───────────────────────────────
  useEffect(() => {
    if (!user || user.role !== 'student' || !dataLoadedRef.current) return;
    const t = setTimeout(() => saveMarksToFirestore(user.uid, marks), 1000);
    return () => clearTimeout(t);
  }, [marks, user?.uid]);

  // ─── Auto-sync tasks to Firestore ───────────────────────────────
  useEffect(() => {
    if (!user || user.role !== 'student' || !dataLoadedRef.current) return;
    const t = setTimeout(() => saveTasksToFirestore(user.uid, tasks), 1000);
    return () => clearTimeout(t);
  }, [tasks, user?.uid]);

  // ─── Auto-sync insights to Firestore ────────────────────────────
  useEffect(() => {
    if (!user || user.role !== 'student' || !dataLoadedRef.current) return;
    const t = setTimeout(() => saveInsightsToFirestore(user.uid, insights), 1000);
    return () => clearTimeout(t);
  }, [insights, user?.uid]);

  // ─── Auto-sync share token to Firestore ─────────────────────────
  useEffect(() => {
    if (!user || user.role !== 'student' || !dataLoadedRef.current) return;
    const t = setTimeout(() => saveShareTokenToFirestore(user.uid, shareToken), 1000);
    return () => clearTimeout(t);
  }, [shareToken, user?.uid]);

  // ─── Auto-sync student profile extras to Firestore ──────────────
  useEffect(() => {
    if (!user || user.role !== 'student' || !dataLoadedRef.current) return;
    const t = setTimeout(() => saveStudentProfileExtrasToFirestore(user.uid, {
      cgpaGoal: studentProfile.cgpaGoal,
      lastSemesterGPA: studentProfile.lastSemesterGPA,
      photoURL: studentProfile.photoURL,
    }), 1000);
    return () => clearTimeout(t);
  }, [studentProfile.cgpaGoal, studentProfile.lastSemesterGPA, studentProfile.photoURL, user?.uid]);

  // ─── Admin Email Whitelist ───
  // Add admin emails here. Only these emails can log in as Admin.
  // Everyone else can only log in as Student.
  const ADMIN_EMAILS = [
    'master12@gmail.com',
    'hod.cs@university.edu',
    'placement@university.edu',
    // Add your admin emails below:
    // 'yoursmanoj171@gmail.com',
  ];

  const login = async (email: string, password: string, selectedRole: 'student' | 'admin'): Promise<{ role: 'student' | 'admin'; isOnboarded: boolean }> => {
    setIsLoading(true);

    try {
      // use Firebase auth to sign in
      const result = await signInWithEmailAndPassword(auth, email, password);
      const firebaseUser = result.user;

      // Validate: if user selected "admin", check if email is in the admin whitelist
      if (selectedRole === 'admin' && !ADMIN_EMAILS.includes(email.toLowerCase())) {
        // Sign out immediately — they authenticated but aren't an admin
        await signOut(auth);
        throw new Error('ADMIN_NOT_AUTHORIZED');
      }

      const role = selectedRole;

      const newUser: User = {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? '',
        name: firebaseUser.displayName || email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        photoURL: firebaseUser.photoURL || '',
        role,
        isOnboarded: true,
        createdAt: firebaseUser.metadata.creationTime ? new Date(firebaseUser.metadata.creationTime) : new Date(),
      };

      setUser(newUser);
      prepareForDataLoad(newUser);
      localStorage.setItem('academiflow_user', JSON.stringify(newUser));

      // ── Firestore: Save user profile to 'users' collection ──
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid), {
          uid: firebaseUser.uid,
          email: newUser.email,
          name: newUser.name,
          photoURL: newUser.photoURL,
          role,
          lastLoginAt: serverTimestamp(),
          createdAt: firebaseUser.metadata.creationTime ?? new Date().toISOString(),
        }, { merge: true });
      } catch (dbErr) {
        console.error('Failed to save user to Firestore:', dbErr);
      }

      // ── Firestore: Log this login event to 'logins' collection ──
      try {
        await addDoc(collection(db, 'logins'), {
          uid: firebaseUser.uid,
          email: newUser.email,
          name: newUser.name,
          role,
          loginAt: serverTimestamp(),
        });
      } catch (dbErr) {
        console.error('Failed to log login event to Firestore:', dbErr);
      }

      // Auto-register student in Firestore 'students' collection (for admin dashboard)
      if (role === 'student') {
        try {
          const studentRef = doc(db, 'students', firebaseUser.uid);
          const studentSnap = await getDoc(studentRef);

          if (studentSnap.exists()) {
            // Student already exists — load their saved data into profile
            const existingData = studentSnap.data();
            setStudentProfile(prev => ({
              ...prev,
              branch: existingData.branch ?? prev.branch,
              semester: existingData.semester ?? prev.semester,
              currentCGPA: existingData.cgpa ?? prev.currentCGPA,
            }));

            // Update local registered students with stored data
            const storedCgpa = existingData.cgpa ?? 0;
            setRegisteredStudents(prev => {
              const exists = prev.some(s => s.id === firebaseUser.uid);
              if (!exists) {
                return [...prev, {
                  id: firebaseUser.uid,
                  name: newUser.name,
                  email: newUser.email,
                  branch: existingData.branch ?? 'Not specified',
                  semester: existingData.semester ?? 1,
                  cgpa: storedCgpa,
                  status: (storedCgpa < 3 && storedCgpa > 0 ? 'at-risk' : 'active') as 'active' | 'at-risk',
                  joinedAt: existingData.joinedAt?.toDate?.() ?? new Date(),
                }];
              }
              return prev;
            });
          } else {
            // New student — create a fresh record
            await setDoc(studentRef, {
              name: newUser.name,
              email: newUser.email,
              branch: 'Not specified',
              semester: 1,
              cgpa: 0,
              status: 'active',
              joinedAt: serverTimestamp(),
            });

            setRegisteredStudents(prev => [...prev, {
              id: firebaseUser.uid,
              name: newUser.name,
              email: newUser.email,
              branch: 'Not specified',
              semester: 1,
              cgpa: 0,
              status: 'active' as const,
              joinedAt: new Date(),
            }]);
          }
        } catch (dbErr) {
          console.error('Failed to handle student record:', dbErr);
        }
      }

      return { role, isOnboarded: true };
    } catch (err: unknown) {
      console.error('login failed', err);
      // Show a specific message for unauthorized admin attempts
      if (err instanceof Error && err.message === 'ADMIN_NOT_AUTHORIZED') {
        showToast('This email is not authorized as Admin. Please select Student role.', 'error');
      } else {
        showToast('Login failed. Check your email and password.', 'error');
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (data: SignUpData): Promise<void> => {
    try {
      // 1. Create the user in Firebase Auth
      const result = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const firebaseUser = result.user;
      const fullName = `${data.firstName} ${data.lastName}`;

      // 2. Set display name on the Firebase Auth profile
      await updateProfile(firebaseUser, { displayName: fullName });

      // 3. Send email verification
      await sendEmailVerification(firebaseUser, {
        url: window.location.origin + '/#/verified',
        handleCodeInApp: false,
      });

      // 4. Save user profile to Firestore 'users' collection
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid), {
          uid: firebaseUser.uid,
          email: data.email,
          name: fullName,
          role: 'student',
          branch: data.branch,
          semester: data.semester,
          emailVerified: false,
          createdAt: serverTimestamp(),
        });
      } catch (dbErr) {
        console.error('Failed to save user to Firestore:', dbErr);
      }

      // 5. Register in 'students' collection for admin dashboard
      try {
        await setDoc(doc(db, 'students', firebaseUser.uid), {
          name: fullName,
          email: data.email,
          branch: data.branch,
          semester: data.semester,
          cgpa: 0,
          status: 'active',
          joinedAt: serverTimestamp(),
        });
      } catch (dbErr) {
        console.error('Failed to save student to Firestore:', dbErr);
      }

      // 6. Sign out — user must verify email before they can log in
      await signOut(auth);

      showToast('Verification email sent! Please check your inbox.', 'success');
    } catch (err: unknown) {
      console.error('signup failed', err);
      if (err instanceof Error) {
        if (err.message.includes('email-already-in-use')) {
          showToast('This email is already registered. Please sign in.', 'error');
        } else if (err.message.includes('weak-password')) {
          showToast('Password is too weak. Please use at least 6 characters.', 'error');
        } else if (err.message.includes('invalid-email')) {
          showToast('Please enter a valid email address.', 'error');
        } else {
          showToast('Sign up failed. Please try again.', 'error');
        }
      }
      throw err;
    }
  };

  const logout = async () => {
    // Prevent sync effects from firing during cleanup
    dataLoadedRef.current = false;
    await signOut(auth);
    setUser(null);
    // Clear ALL localStorage data — no data leakage between users
    localStorage.removeItem('academiflow_user');
    localStorage.removeItem('academiflow_attendance');
    localStorage.removeItem('academiflow_diary');
    localStorage.removeItem('academiflow_coding_profiles');
    localStorage.removeItem('academiflow_coding_stats');
    // Reset ALL state to blank defaults — next login gets a clean slate
    setStudentProfile({ ...defaultStudentProfile });
    setSubjects([]);
    setMarks([]);
    setTasks([]);
    setInsights([]);
    setShareToken(null);
  };


  const updateTaskStatus = (taskId: string, status: Task['status']) => {
    setTasks(prev => prev.map(task =>
      task.id === taskId ? { ...task, status } : task
    ));
    const labels = { todo: 'To Do', inprogress: 'In Progress', done: 'Done' };
    showToast(`Task moved to ${labels[status]}`, 'success');
  };

  const addTask = (task: Omit<Task, 'id' | 'createdAt'>) => {
    const newTask: Task = {
      ...task,
      id: crypto.randomUUID(),
      createdAt: new Date(),
    };
    setTasks(prev => [newTask, ...prev]);
    showToast('Task created successfully!', 'success');
  };

  const deleteTask = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
    showToast('Task deleted', 'success');
  };

  const editTask = (taskId: string, updates: Partial<Omit<Task, 'id' | 'createdAt'>>) => {
    setTasks(prev => prev.map(task =>
      task.id === taskId ? { ...task, ...updates } : task
    ));
    showToast('Task updated successfully!', 'success');
  };

  const markInsightAsRead = (insightId: string) => {
    setInsights(prev => prev.map(insight =>
      insight.id === insightId ? { ...insight, isRead: true } : insight
    ));
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    toastActions.showToast(message, type);
  };

  // ── Event Tickets (Firestore-backed) ──
  const [eventTickets, setEventTickets] = useState<EventTicket[]>([]);

  // Load event tickets from Firestore
  useEffect(() => {
    if (!user) { setEventTickets([]); return; }

    const loadTickets = async () => {
      try {
        const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
        const q = query(collection(db, 'event_tickets'), orderBy('submittedAt', 'desc'));
        const snap = await getDocs(q);
        const tickets = snap.docs.map(d => {
          const data = d.data();
          return {
            ...data,
            id: d.id,
            submittedAt: data.submittedAt?.toDate?.() || new Date(data.submittedAt),
            reviewedAt: data.reviewedAt?.toDate?.() || (data.reviewedAt ? new Date(data.reviewedAt) : undefined),
          } as EventTicket;
        });
        setEventTickets(tickets);
      } catch (err) {
        console.error('Failed to load event tickets:', err);
      }
    };
    loadTickets();
  }, [user]);

  const submitEventTicket = async (ticket: { eventName: string; purpose: string; timings: string; venue: EventVenue }) => {
    if (!user) return;
    try {
      const { collection, addDoc, Timestamp } = await import('firebase/firestore');
      const newTicket = {
        studentId: user.uid,
        studentName: user.name || studentProfile.name || 'Student',
        studentEmail: user.email,
        eventName: ticket.eventName,
        purpose: ticket.purpose,
        timings: ticket.timings,
        venue: ticket.venue,
        status: 'pending' as EventTicketStatus,
        submittedAt: Timestamp.now(),
      };
      const docRef = await addDoc(collection(db, 'event_tickets'), newTicket);
      setEventTickets(prev => [{ ...newTicket, id: docRef.id, submittedAt: new Date() }, ...prev]);
      showToast('Event ticket submitted successfully!', 'success');
    } catch (err) {
      console.error('Failed to submit event ticket:', err);
      showToast('Failed to submit event ticket', 'error');
    }
  };

  const reviewEventTicket = async (ticketId: string, status: 'agreed' | 'rejected', adminNote?: string) => {
    try {
      const { doc, updateDoc, Timestamp } = await import('firebase/firestore');
      await updateDoc(doc(db, 'event_tickets', ticketId), {
        status,
        reviewedAt: Timestamp.now(),
        adminNote: adminNote || '',
      });
      setEventTickets(prev => prev.map(t =>
        t.id === ticketId ? { ...t, status, reviewedAt: new Date(), adminNote } : t
      ));
      showToast(`Event ticket ${status === 'agreed' ? 'approved' : 'rejected'}`, 'success');
    } catch (err) {
      console.error('Failed to review event ticket:', err);
      showToast('Failed to update ticket status', 'error');
    }
  };

  const updateUserProfile = useCallback((updates: { name?: string }) => {
    setUser(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      // Sync to localStorage
      const savedUser = localStorage.getItem('academiflow_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (updates.name) parsed.name = updates.name;
        localStorage.setItem('academiflow_user', JSON.stringify(parsed));
      }
      return updated;
    });
  }, []);

  return (
    <AppContext.Provider value={{
      user,
      isLoading,
      isDataLoading,
      isAuthenticated: !!user,
      studentProfile,
      setStudentProfile,
      subjects,
      setSubjects,
      marks,
      setMarks,
      tasks,
      setTasks,
      updateTaskStatus,
      addTask,
      deleteTask,
      editTask,
      opportunities,
      addOpportunity,
      deleteOpportunity,
      insights,
      setInsights,
      markInsightAsRead,
      shareToken,
      setShareToken,
      eventTickets,
      submitEventTicket,
      reviewEventTicket,
      login,
      signup,
      logout,
      updateUserProfile,
      registeredStudents,
      toast: toastActions.toast,
      showToast,
      isDarkMode: false,
      toggleDarkMode: () => { },
    }}>
      {children}
    </AppContext.Provider>
  );
}

/**
 * Wrapper that provides Theme + Toast + App contexts.
 * Use this as the top-level provider.
 */
export function AppProviderWithTheme({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          {children}
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

/**
 * Unified hook that combines all contexts for backward compatibility.
 * All existing `useApp()` calls continue to work unchanged.
 */
export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }

  // Override theme and toast from dedicated contexts
  let themeValues = { isDarkMode: false, toggleDarkMode: () => { } };
  try {
    themeValues = useTheme();
  } catch {
    // ThemeProvider might not be available (e.g., in MentorView)
  }

  let toastValues = { toast: context.toast, showToast: context.showToast };
  try {
    const t = useToast();
    toastValues = { toast: t.toast, showToast: t.showToast };
  } catch {
    // ToastProvider might not be available
  }

  return {
    ...context,
    isDarkMode: themeValues.isDarkMode,
    toggleDarkMode: themeValues.toggleDarkMode,
    toast: toastValues.toast,
    showToast: toastValues.showToast,
  };
}
