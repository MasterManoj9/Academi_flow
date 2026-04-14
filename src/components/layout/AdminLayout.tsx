import { ReactNode, useState } from 'react';
import { useApp } from '@/context/AppContext';
import { cn } from '@/utils/cn';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Shield,
  Users,
  Briefcase,
  Settings,
  Ticket,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';

export type AdminTab = 'overview' | 'students' | 'opportunities' | 'event-attendance' | 'whitelist' | 'settings';

interface AdminLayoutProps {
  children: (activeTab: AdminTab, setActiveTab: (tab: AdminTab) => void) => ReactNode;
}

const adminNavItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'opportunities', label: 'Opportunities', icon: Briefcase },
  { id: 'event-attendance', label: 'Event Attendance', icon: Ticket },
  { id: 'whitelist', label: 'Admin Access', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { user, logout, registeredStudents } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const totalStudents = registeredStudents.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-[#5a1111] to-slate-900">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-xl border-b border-red-500/20">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center shadow-lg">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-bold text-lg text-white">AcademiFlow</span>
                <div className="flex items-center gap-1">
                  <Shield className="w-3 h-3 text-yellow-400" />
                  <span className="text-xs text-yellow-400">Admin</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSidebarOpen(true)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
              >
                <Menu className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        'fixed top-0 left-0 z-50 h-full bg-gradient-to-b from-slate-900 via-slate-900 to-[#5a1111]/50 border-r border-red-500/20 transform transition-all duration-300 lg:translate-x-0',
        collapsed ? 'lg:w-20 w-72' : 'w-72',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className={cn("flex items-center justify-between px-6 py-5 border-b border-red-500/20", collapsed && 'lg:justify-center lg:px-2')}>
            <div className={cn("flex items-center gap-3", collapsed && 'lg:gap-0')}>
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center shadow-lg shadow-red-500/30 flex-shrink-0">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div className={cn(collapsed && 'lg:hidden')}>
                <span className="font-bold text-xl text-white">AcademiFlow</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Shield className="w-3.5 h-3.5 text-yellow-400" />
                  <span className="text-xs text-yellow-400 font-medium">Admin Panel</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                    collapsed ? 'lg:justify-center lg:px-0' : '',
                    isActive
                      ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg shadow-red-500/30'
                      : 'text-gray-400 hover:bg-white/10 hover:text-white'
                  )}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className={cn(collapsed && 'lg:hidden')}>{item.label}</span>
                  {item.id === 'students' && (
                    <span className={cn(
                      'text-xs px-2 py-0.5 rounded-full',
                      collapsed ? 'lg:hidden' : 'ml-auto',
                      isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-gray-400'
                    )}>
                      {totalStudents}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Section — name only */}
          <div className={cn("p-3 border-t border-red-500/20", collapsed && 'lg:p-2')}>
            <div className={cn("flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-red-500/20", collapsed && 'lg:justify-center lg:p-2')}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-lg">
                  {user?.name?.charAt(0) || 'A'}
                </span>
              </div>
              <div className={cn("flex-1 min-w-0", collapsed && 'lg:hidden')}>
                <p className="text-sm font-semibold text-white truncate">{user?.name || 'Admin'}</p>
              </div>
            </div>
            <button
              onClick={logout}
              title={collapsed ? 'Sign out' : undefined}
              className={cn(
                "mt-2 w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors",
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
      <main className={cn("min-h-screen pt-20 lg:pt-0 transition-all duration-300", collapsed ? 'lg:ml-20' : 'lg:ml-72')}>
        <div className="p-4 lg:p-8 max-w-7xl mx-auto">
          {/* Desktop sidebar toggle */}
          <div className="hidden lg:flex items-center pb-4">
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-400 hover:text-white transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
            </button>
          </div>
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl shadow-black/10 p-6 lg:p-8 min-h-[calc(100vh-4rem)]">
            {children(activeTab, setActiveTab)}
          </div>
        </div>
      </main>
    </div>
  );
}
