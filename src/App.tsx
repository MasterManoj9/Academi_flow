import { useState, useEffect, useCallback } from 'react';
import { AppProviderWithTheme, useApp } from '@/context/AppContext';
import { Layout } from '@/components/layout/Layout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Toast } from '@/components/ui/Toast';
import { Login } from '@/components/features/Login';
import { SignUp } from '@/components/features/SignUp';
import { Dashboard } from '@/components/features/Dashboard';
import { AdminDashboard } from '@/components/features/AdminDashboard';
import { CGPASimulator } from '@/components/features/CGPASimulator';
import { Tasks } from '@/components/features/Tasks';
import { Opportunities } from '@/components/features/Opportunities';
import { AIInsights } from '@/components/features/AIInsights';
import { Settings } from '@/components/features/Settings';
import { ProductiveScore } from '@/components/features/ProductiveScore';
import { Attendance } from '@/components/features/Attendance';
import { Diary } from '@/components/features/Diary';
import { EventAttendance } from '@/components/features/EventAttendance';
import { MentorView } from '@/components/features/MentorView';

type Page = 'attendance' | 'event-attendance' | 'dashboard' | 'cgpa-simulator' | 'tasks' | 'opportunities' | 'insights' | 'productive-score' | 'settings' | 'diary';

function AppContent() {
  const { isAuthenticated, isLoading, user, showToast } = useApp();
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [mentorToken, setMentorToken] = useState<string | null>(null);
  const [authView, setAuthView] = useState<'login' | 'signup'>('login');

  // Check for mentor view token in URL
  useEffect(() => {
    const hash = window.location.hash;
    const viewMatch = hash.match(/\/view\/([a-zA-Z0-9-]+)/);
    if (viewMatch) {
      setMentorToken(viewMatch[1]);
    }

    // Listen for hash changes
    const handleHashChange = () => {
      const newHash = window.location.hash;
      const match = newHash.match(/\/view\/([a-zA-Z0-9-]+)/);
      if (match) {
        setMentorToken(match[1]);
      } else {
        setMentorToken(null);
      }

      // Handle email verification redirect: #/verified
      if (newHash.includes('/verified')) {
        setAuthView('login');
        showToast('Email verified! You can now sign in.', 'success');
        // Clean the hash so the toast doesn't re-trigger
        window.location.hash = '';
      }
    };

    // Also check on initial load
    if (hash.includes('/verified')) {
      setAuthView('login');
      showToast('Email verified! You can now sign in.', 'success');
      window.location.hash = '';
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = useCallback((page: string) => {
    const validPages: Page[] = ['attendance', 'event-attendance', 'dashboard', 'cgpa-simulator', 'tasks', 'opportunities', 'insights', 'productive-score', 'settings', 'diary'];
    if (validPages.includes(page as Page)) {
      setCurrentPage(page as Page);
    }
  }, []);

  // Feature 1: Mentor View - No auth required
  if (mentorToken) {
    return <MentorView token={mentorToken} />;
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-red-200 border-t-[#8B1A1A] rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  // Feature 2: Login / Sign Up with auto role detection
  if (!isAuthenticated) {
    if (authView === 'signup') {
      return <SignUp onSwitchToLogin={() => setAuthView('login')} />;
    }
    return <Login onLogin={() => { }} onSwitchToSignUp={() => setAuthView('signup')} />;
  }

  // Feature 2: Role-based dashboard routing
  // Admin users see the Admin Dashboard with different layout
  if (user?.role === 'admin') {
    return (
      <AdminLayout>
        {(activeTab, setActiveTab) => (
          <AdminDashboard activeTab={activeTab} onTabChange={setActiveTab} />
        )}
      </AdminLayout>
    );
  }

  // Student view - Render page content
  const renderPage = () => {
    switch (currentPage) {
      case 'attendance':
        return <Attendance />;
      case 'event-attendance':
        return <EventAttendance />;
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />;
      case 'cgpa-simulator':
        return <CGPASimulator />;
      case 'tasks':
        return <Tasks />;
      case 'opportunities':
        return <Opportunities />;
      case 'insights':
        return <AIInsights />;
      case 'productive-score':
        return <ProductiveScore />;
      case 'settings':
        return <Settings />;
      case 'diary':
        return <Diary />;
      default:
        return <Dashboard onNavigate={handleNavigate} />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={handleNavigate}>
      {renderPage()}
    </Layout>
  );
}

export function App() {
  return (
    <AppProviderWithTheme>
      <AppContent />
      <Toast />
    </AppProviderWithTheme>
  );
}
