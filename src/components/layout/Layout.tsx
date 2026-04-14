import { ReactNode, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { cn } from '@/utils/cn';
import SpotlightCursor from '@/components/ui/SpotlightCursor';
import {
  LayoutDashboard,
  Target,
  CheckSquare,
  Briefcase,
  Sparkles,
  Code2,
  Settings,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Bell,
  ClipboardList,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Ticket,
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
}

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'attendance', label: 'Attendance', icon: ClipboardList },
  { id: 'event-attendance', label: 'Event Attendance', icon: Ticket },
  { id: 'cgpa-simulator', label: 'CGPA Simulator', icon: Target },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { id: 'insights', label: 'AI Insights', icon: Sparkles },
  { id: 'productive-score', label: 'Productive Score', icon: Code2 },
  { id: 'diary', label: 'My Diary', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const { user, studentProfile, logout, insights } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const unreadInsights = insights.filter(i => !i.isRead).length;

  return (
    <div className="min-h-screen dashboard-bg">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 glass border-b border-white/20">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-red-200">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl gradient-text">AcademiFlow</span>
            </div>
            <div className="flex items-center gap-2">
              {unreadInsights > 0 && (
                <button
                  onClick={() => onNavigate('insights')}
                  className="relative p-2 rounded-xl bg-white/80 hover:bg-white transition-colors"
                >
                  <Bell className="w-5 h-5 text-gray-600" />
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                    {unreadInsights}
                  </span>
                </button>
              )}
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl bg-white/80 hover:bg-white transition-colors"
              >
                <Menu className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed top-0 left-0 z-50 h-full bg-white/95 backdrop-blur-xl border-r border-gray-100 transform transition-all duration-300 lg:translate-x-0',
        collapsed ? 'lg:w-20 w-72' : 'w-72',
        sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className={cn("flex items-center justify-between px-4 py-5 border-b border-gray-100", collapsed && 'lg:justify-center lg:px-2')}>
            <div className={cn("flex items-center gap-3", collapsed && 'lg:gap-0')}>
              <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-red-200/40 flex-shrink-0">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div className={cn(collapsed && 'lg:hidden')}>
                <span className="font-bold text-xl gradient-text">AcademiFlow</span>
                <p className="text-xs text-gray-400">Student Portal</p>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-xl hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setSidebarOpen(false);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                    collapsed ? 'lg:justify-center lg:px-0' : '',
                    isActive
                      ? 'gradient-primary text-white shadow-lg shadow-red-200/40'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  )}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className={cn(collapsed && 'lg:hidden')}>{item.label}</span>
                  {item.id === 'insights' && unreadInsights > 0 && (
                    <span className={cn(
                      'text-xs font-bold px-2 py-0.5 rounded-full',
                      collapsed ? 'lg:absolute lg:-top-1 lg:-right-1 lg:w-4 lg:h-4 lg:p-0 lg:flex lg:items-center lg:justify-center' : 'ml-auto',
                      isActive ? 'bg-white/20 text-white' : 'bg-red-500 text-white'
                    )}>
                      {unreadInsights}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>


          {/* User Section */}
          <div className={cn("p-3 border-t border-gray-100 bg-gradient-to-r from-gray-50 to-white", collapsed && 'lg:p-2')}>
            <div className={cn("flex items-center gap-3 p-2.5 rounded-xl bg-white shadow-sm border border-gray-100", collapsed && 'lg:justify-center lg:p-2')}>
              {studentProfile.photoURL ? (
                <img
                  src={studentProfile.photoURL}
                  alt="Profile"
                  className="w-10 h-10 rounded-xl object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl gradient-cool flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-lg">
                    {studentProfile.name?.charAt(0)?.toUpperCase() || user?.name?.charAt(0) || 'U'}
                  </span>
                </div>
              )}
              <div className={cn("flex-1 min-w-0", collapsed && 'lg:hidden')}>
                <p className="text-sm font-semibold text-gray-900 truncate">{studentProfile.name || user?.name}</p>
              </div>
            </div>
            <button
              onClick={logout}
              title={collapsed ? 'Sign out' : undefined}
              className={cn(
                "mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors",
                collapsed && 'lg:px-0'
              )}
            >
              <LogOut className="w-4 h-4" />
              <span className={cn(collapsed && 'lg:hidden')}>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn("min-h-screen pt-20 lg:pt-0 transition-all duration-300 relative", collapsed ? 'lg:ml-20' : 'lg:ml-72')}>
        {/* Spotlight cursor tracker */}
        <SpotlightCursor />
        {/* Extra floating orb */}
        <div className="dashboard-orb-extra" />
        {/* Desktop sidebar toggle */}
        <div className="hidden lg:flex items-center px-8 pt-6 pb-0 relative z-10">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
          </button>
        </div>
        <div className="p-4 lg:px-8 lg:pt-2 lg:pb-8 max-w-7xl mx-auto relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
}
