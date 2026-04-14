import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { AdminTab } from '@/components/layout/AdminLayout';
import {
  Users,
  Briefcase,
  Plus,
  Trash2,
  Shield,
  Calendar,
  TrendingUp,
  AlertCircle,
  Building2,
  Search,
  ChevronRight,
  UserPlus,
  X,
  Ticket,
  CheckCircle,
  XCircle,
  Clock,
  Globe,
  Edit2,
  Check,
  User,
  Sun,
  Moon,
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';

const mockWhitelist = [
  { email: 'master12@gmail.com', institutionId: 'univ-001', addedBy: 'System', createdAt: new Date('2024-01-01') },
  { email: 'hod.cs@university.edu', institutionId: 'univ-001', addedBy: 'admin@university.edu', createdAt: new Date('2024-02-15') },
  { email: 'placement@university.edu', institutionId: 'univ-001', addedBy: 'admin@university.edu', createdAt: new Date('2024-03-01') },
];

interface AdminDashboardProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
}

// ── New Opportunity form state ──
interface NewOpportunityForm {
  title: string;
  company: string;
  type: 'internship' | 'placement' | 'scholarship' | 'competition';
  description: string;
  eligibilityCGPA: string;
  deadline: string;
  applicationLink: string;
  eligibleBranches: string;
  eligibleSemesters: string;
}

const emptyForm: NewOpportunityForm = {
  title: '',
  company: '',
  type: 'internship',
  description: '',
  eligibilityCGPA: '',
  deadline: '',
  applicationLink: '',
  eligibleBranches: '',
  eligibleSemesters: '',
};

export function AdminDashboard({ activeTab, onTabChange }: AdminDashboardProps) {
  const { opportunities, addOpportunity, deleteOpportunity, registeredStudents, showToast, eventTickets, reviewEventTicket, user, updateUserProfile, isDarkMode, toggleDarkMode } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [whitelist, setWhitelist] = useState(mockWhitelist);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [showAddOpportunity, setShowAddOpportunity] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<typeof registeredStudents[0] | null>(null);
  const [oppForm, setOppForm] = useState<NewOpportunityForm>(emptyForm);
  const [isPostingOpp, setIsPostingOpp] = useState(false);
  const [ticketFilter, setTicketFilter] = useState<'all' | 'pending' | 'agreed' | 'rejected'>('all');

  // Admin profile editing state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [adminName, setAdminName] = useState(user?.name || 'Admin');

  const filteredStudents = registeredStudents.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.branch.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddAdmin = () => {
    if (!newAdminEmail || !newAdminEmail.includes('@')) {
      showToast('Please enter a valid email address', 'error');
      return;
    }

    if (whitelist.find(w => w.email === newAdminEmail)) {
      showToast('This email is already in the whitelist', 'error');
      return;
    }

    setWhitelist(prev => [...prev, {
      email: newAdminEmail,
      institutionId: 'univ-001',
      addedBy: 'admin',
      createdAt: new Date(),
    }]);
    setNewAdminEmail('');
    showToast('Admin added successfully', 'success');
  };

  const handleRemoveAdmin = (email: string) => {
    if (email === 'master12@gmail.com') {
      showToast('Cannot remove primary admin', 'error');
      return;
    }
    setWhitelist(prev => prev.filter(w => w.email !== email));
    showToast('Admin removed from whitelist', 'success');
  };

  // ── Post new opportunity ──
  const handlePostOpportunity = async () => {
    if (!oppForm.title.trim()) { showToast('Please enter a title', 'error'); return; }
    if (!oppForm.company.trim()) { showToast('Please enter a company name', 'error'); return; }
    if (!oppForm.eligibilityCGPA) { showToast('Please enter minimum CGPA', 'error'); return; }
    if (!oppForm.deadline) { showToast('Please select a deadline', 'error'); return; }

    setIsPostingOpp(true);
    try {
      const branches = oppForm.eligibleBranches.trim()
        ? oppForm.eligibleBranches.split(',').map(b => b.trim()).filter(Boolean)
        : [];
      const semesters = oppForm.eligibleSemesters.trim()
        ? oppForm.eligibleSemesters.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n))
        : [];

      await addOpportunity({
        title: oppForm.title.trim(),
        company: oppForm.company.trim(),
        type: oppForm.type,
        description: oppForm.description.trim(),
        eligibilityCGPA: parseFloat(oppForm.eligibilityCGPA),
        eligibleBranches: branches,
        eligibleSemesters: semesters,
        deadline: new Date(oppForm.deadline),
        applicationLink: oppForm.applicationLink.trim() || '#',
      });
      setOppForm(emptyForm);
      setShowAddOpportunity(false);
    } catch {
      // error toast is shown inside addOpportunity
    } finally {
      setIsPostingOpp(false);
    }
  };

  // ── Delete opportunity ──
  const handleDeleteOpportunity = async (id: string) => {
    if (!confirm('Are you sure you want to delete this opportunity?')) return;
    await deleteOpportunity(id);
  };

  const totalStudents = registeredStudents.length;
  const atRiskStudents = registeredStudents.filter(s => s.cgpa > 0 && s.cgpa < 3).length;
  const studentsWithCGPA = registeredStudents.filter(s => s.cgpa > 0);
  const avgCGPA = studentsWithCGPA.length > 0
    ? (studentsWithCGPA.reduce((sum, s) => sum + s.cgpa, 0) / studentsWithCGPA.length).toFixed(2)
    : '0.00';
  const activeOpportunities = opportunities.filter(o => new Date(o.deadline) > new Date()).length;
  const pendingTickets = eventTickets.filter(t => t.status === 'pending').length;

  const filteredTickets = ticketFilter === 'all'
    ? eventTickets
    : eventTickets.filter(t => t.status === ticketFilter);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center shadow-lg shadow-red-200">
              <Shield className="w-6 h-6 text-white" />
            </div>
            Admin Dashboard
          </h1>
          <p className="text-gray-500 mt-2">
            Manage students, opportunities, and platform settings
          </p>
        </div>
        <div className="flex items-center gap-3 self-start">
          <button
            onClick={toggleDarkMode}
            className="theme-toggle p-2.5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all"
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? (
              <Moon className="w-5 h-5 text-yellow-400" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
          </button>
          <Badge variant="gradient" size="md">
            <Shield className="w-3.5 h-3.5 mr-1.5" />
            Admin Access
          </Badge>
        </div>
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setSelectedStudent(null)}>
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Student Profile</h3>
              <button onClick={() => setSelectedStudent(null)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center text-white text-2xl font-bold">
                {selectedStudent.name.charAt(0)}
              </div>
              <div>
                <p className="font-bold text-lg text-gray-900">{selectedStudent.name}</p>
                <p className="text-sm text-gray-500">{selectedStudent.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500 font-medium">Branch</p>
                <p className="font-semibold text-gray-900 mt-1">{selectedStudent.branch}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500 font-medium">Semester</p>
                <p className="font-semibold text-gray-900 mt-1">{selectedStudent.semester}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500 font-medium">CGPA</p>
                <p className={cn('font-bold text-lg mt-1', selectedStudent.cgpa >= 7.5 ? 'text-emerald-600' : selectedStudent.cgpa >= 6 ? 'text-amber-600' : 'text-red-600')}>
                  {selectedStudent.cgpa}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500 font-medium">Status</p>
                <Badge variant={(selectedStudent.cgpa > 0 && selectedStudent.cgpa < 3) ? 'danger' : 'success'} className="mt-1">
                  {(selectedStudent.cgpa > 0 && selectedStudent.cgpa < 3) ? '⚠ At Risk' : '✓ Active'}
                </Badge>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl col-span-2">
                <p className="text-xs text-gray-500 font-medium">Joined</p>
                <p className="font-semibold text-gray-900 mt-1">{format(new Date(selectedStudent.joinedAt), 'MMM dd, yyyy')}</p>
              </div>
            </div>
            <Button variant="secondary" className="w-full mt-6" onClick={() => setSelectedStudent(null)}>
              Close
            </Button>
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card hover className="group cursor-pointer" onClick={() => onTabChange('students')}>
              <CardContent className="py-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Total Students</p>
                    <p className="text-4xl font-bold text-gray-900 mt-1">{totalStudents}</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#A52422] to-red-500 flex items-center justify-center shadow-lg shadow-red-200/40 group-hover:scale-110 transition-transform">
                    <Users className="w-7 h-7 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card hover className="group">
              <CardContent className="py-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">At-Risk Students</p>
                    <p className="text-4xl font-bold text-red-600 mt-1">{atRiskStudents}</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-400 to-rose-500 flex items-center justify-center shadow-lg shadow-red-200/50 group-hover:scale-110 transition-transform">
                    <AlertCircle className="w-7 h-7 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card hover className="group">
              <CardContent className="py-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Avg Student CGPA</p>
                    <p className="text-4xl font-bold text-gray-900 mt-1">{avgCGPA}</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-500 flex items-center justify-center shadow-lg shadow-emerald-200/50 group-hover:scale-110 transition-transform">
                    <TrendingUp className="w-7 h-7 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card hover className="group cursor-pointer" onClick={() => onTabChange('opportunities')}>
              <CardContent className="py-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Active Opportunities</p>
                    <p className="text-4xl font-bold text-gray-900 mt-1">{activeOpportunities}</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#A52422] to-[#8B1A1A] flex items-center justify-center shadow-lg shadow-red-200/40 group-hover:scale-110 transition-transform">
                    <Briefcase className="w-7 h-7 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions & At-Risk Students */}
          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="bg-gradient-to-r from-red-50 to-red-50 rounded-t-2xl border-b-0">
                <h2 className="font-bold text-gray-900">Quick Actions</h2>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  variant="secondary"
                  className="w-full justify-between group"
                  onClick={() => onTabChange('opportunities')}
                >
                  <span className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    Post New Opportunity
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-between group"
                  onClick={() => onTabChange('whitelist')}
                >
                  <span className="flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Manage Admin Whitelist
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-between group"
                  onClick={() => onTabChange('students')}
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    View All Students
                  </span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="bg-gradient-to-r from-red-50 to-rose-50 rounded-t-2xl border-b-0">
                <h2 className="font-bold text-gray-900 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  At-Risk Students
                </h2>
              </CardHeader>
              <CardContent className="space-y-3">
                {registeredStudents.filter(s => s.cgpa > 0 && s.cgpa < 3).map((student, index) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-rose-50 rounded-xl border border-red-100 animate-in slide-in-from-right cursor-pointer hover:shadow-md transition-shadow"
                    style={{ animationDelay: `${index * 100} ms` }}
                    onClick={() => setSelectedStudent(student)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-400 to-rose-500 flex items-center justify-center text-white font-bold">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{student.name}</p>
                        <p className="text-xs text-gray-500">{student.branch} • Sem {student.semester}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-600">CGPA: {student.cgpa}</p>
                      <Badge variant="danger" size="sm">At Risk</Badge>
                    </div>
                  </div>
                ))}
                {atRiskStudents === 0 && (
                  <p className="text-center text-gray-500 py-8">No at-risk students 🎉</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search students by name, email, or branch..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent shadow-sm"
            />
          </div>

          <p className="text-sm text-gray-500">{filteredStudents.length} student{filteredStudents.length !== 1 ? 's' : ''} found</p>

          {/* Students Table */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Student</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Branch</th>
                      <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Semester</th>
                      <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">CGPA</th>
                      <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredStudents.map((student, index) => (
                      <tr
                        key={student.id}
                        className="hover:bg-gray-50 transition-colors animate-in fade-in cursor-pointer"
                        style={{ animationDelay: `${index * 50} ms` }}
                        onClick={() => setSelectedStudent(student)}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white font-bold">
                              {student.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{student.name}</p>
                              <p className="text-sm text-gray-500">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{student.branch}</td>
                        <td className="px-6 py-4 text-center text-gray-600">{student.semester}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={cn(
                            'font-bold text-lg',
                            student.cgpa >= 7.5 ? 'text-emerald-600' : student.cgpa >= 6 ? 'text-amber-600' : 'text-red-600'
                          )}>
                            {student.cgpa}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <Badge variant={(student.cgpa > 0 && student.cgpa < 3) ? 'danger' : 'success'}>
                            {(student.cgpa > 0 && student.cgpa < 3) ? '⚠ At Risk' : '✓ Active'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-center text-sm text-gray-500">
                          {format(new Date(student.joinedAt), 'MMM dd, yyyy')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredStudents.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="font-medium">No students found</p>
                  <p className="text-sm mt-1">Try adjusting your search</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'opportunities' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-xl text-gray-900">Manage Opportunities</h2>
            <Button variant="gradient" onClick={() => setShowAddOpportunity(!showAddOpportunity)}>
              <Plus className="w-4 h-4 mr-2" />
              Post Opportunity
            </Button>
          </div>

          {showAddOpportunity && (
            <Card className="border-2 border-red-200 shadow-lg shadow-red-100/50">
              <CardHeader className="bg-gradient-to-r from-red-50 to-pink-50 rounded-t-2xl border-b-0">
                <h3 className="font-bold text-gray-900">New Opportunity</h3>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Title *</label>
                    <input
                      type="text"
                      value={oppForm.title}
                      onChange={e => setOppForm(p => ({ ...p, title: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                      placeholder="e.g., Software Engineer Intern"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Company *</label>
                    <input
                      type="text"
                      value={oppForm.company}
                      onChange={e => setOppForm(p => ({ ...p, company: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                      placeholder="e.g., Google"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Type</label>
                    <select
                      value={oppForm.type}
                      onChange={e => setOppForm(p => ({ ...p, type: e.target.value as NewOpportunityForm['type'] }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                    >
                      <option value="internship">Internship</option>
                      <option value="placement">Placement</option>
                      <option value="scholarship">Scholarship</option>
                      <option value="competition">Competition</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Minimum CGPA *</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="10"
                      value={oppForm.eligibilityCGPA}
                      onChange={e => setOppForm(p => ({ ...p, eligibilityCGPA: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                      placeholder="e.g., 7.5"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Deadline *</label>
                    <input
                      type="date"
                      value={oppForm.deadline}
                      onChange={e => setOppForm(p => ({ ...p, deadline: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Application Link</label>
                    <input
                      type="url"
                      value={oppForm.applicationLink}
                      onChange={e => setOppForm(p => ({ ...p, applicationLink: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Eligible Branches</label>
                    <input
                      type="text"
                      value={oppForm.eligibleBranches}
                      onChange={e => setOppForm(p => ({ ...p, eligibleBranches: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                      placeholder="CS, IT, ECE (leave empty for all)"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Eligible Semesters</label>
                    <input
                      type="text"
                      value={oppForm.eligibleSemesters}
                      onChange={e => setOppForm(p => ({ ...p, eligibleSemesters: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                      placeholder="5, 6, 7 (leave empty for all)"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                  <textarea
                    value={oppForm.description}
                    onChange={e => setOppForm(p => ({ ...p, description: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                    rows={3}
                    placeholder="Describe the opportunity..."
                  />
                </div>
                <div className="flex gap-3">
                  <Button variant="gradient" onClick={handlePostOpportunity} isLoading={isPostingOpp}>
                    Post Opportunity
                  </Button>
                  <Button variant="secondary" onClick={() => { setShowAddOpportunity(false); setOppForm(emptyForm); }}>
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {opportunities.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <Briefcase className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="font-medium text-gray-600">No opportunities posted yet</p>
                <p className="text-sm text-gray-500 mt-1">Click "Post Opportunity" to create one</p>
              </CardContent>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            {opportunities.map((opp, index) => (
              <Card key={opp.id} hover className="animate-in scale-in" style={{ animationDelay: `${index * 50} ms` }}>
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <Badge variant={opp.type === 'internship' ? 'info' : opp.type === 'placement' ? 'success' : 'default'}>
                        {opp.type}
                      </Badge>
                      <h3 className="font-bold text-gray-900 mt-3 text-lg">{opp.title}</h3>
                      <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-1">
                        <Building2 className="w-4 h-4" />
                        {opp.company}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteOpportunity(opp.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  {opp.description && (
                    <p className="text-sm text-gray-600 mb-3">{opp.description}</p>
                  )}
                  <div className="text-sm text-gray-600 space-y-2">
                    <p><strong>Min CGPA:</strong> {opp.eligibilityCGPA}</p>
                    <p><strong>Branches:</strong> {opp.eligibleBranches.length === 0 ? 'All' : opp.eligibleBranches.join(', ')}</p>
                    <p><strong>Semesters:</strong> {opp.eligibleSemesters.length === 0 ? 'All' : opp.eligibleSemesters.join(', ')}</p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      Deadline: {format(new Date(opp.deadline), 'MMM dd, yyyy')}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'event-attendance' && (
        <div className="space-y-6">
          {/* Event Attendance Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Ticket className="w-6 h-6 text-purple-600" />
                Event Attendance Requests
              </h2>
              <p className="text-sm text-gray-500 mt-1">Review and approve/reject student event attendance tickets</p>
            </div>
            {pendingTickets > 0 && (
              <Badge variant="warning" pulse size="md">
                <Clock className="w-3.5 h-3.5 mr-1" />
                {pendingTickets} Pending Review
              </Badge>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card hover className="cursor-pointer" onClick={() => setTicketFilter('all')}>
              <CardContent className="py-5">
                <p className="text-sm text-gray-500 font-medium">Total Tickets</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{eventTickets.length}</p>
              </CardContent>
            </Card>
            <Card hover className={cn('cursor-pointer', ticketFilter === 'pending' && 'ring-2 ring-amber-400')} onClick={() => setTicketFilter('pending')}>
              <CardContent className="py-5">
                <p className="text-sm text-gray-500 font-medium">Pending</p>
                <p className="text-3xl font-bold text-amber-600 mt-1">{eventTickets.filter(t => t.status === 'pending').length}</p>
              </CardContent>
            </Card>
            <Card hover className={cn('cursor-pointer', ticketFilter === 'agreed' && 'ring-2 ring-emerald-400')} onClick={() => setTicketFilter('agreed')}>
              <CardContent className="py-5">
                <p className="text-sm text-gray-500 font-medium">Approved</p>
                <p className="text-3xl font-bold text-emerald-600 mt-1">{eventTickets.filter(t => t.status === 'agreed').length}</p>
              </CardContent>
            </Card>
            <Card hover className={cn('cursor-pointer', ticketFilter === 'rejected' && 'ring-2 ring-red-400')} onClick={() => setTicketFilter('rejected')}>
              <CardContent className="py-5">
                <p className="text-sm text-gray-500 font-medium">Rejected</p>
                <p className="text-3xl font-bold text-red-600 mt-1">{eventTickets.filter(t => t.status === 'rejected').length}</p>
              </CardContent>
            </Card>
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2">
            {(['all', 'pending', 'agreed', 'rejected'] as const).map(filter => (
              <button
                key={filter}
                onClick={() => setTicketFilter(filter)}
                className={cn(
                  'px-4 py-2 rounded-xl text-sm font-medium transition-all',
                  ticketFilter === filter
                    ? 'bg-gradient-to-r from-[#8B1A1A] to-[#A52422] text-white shadow-md'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                {filter === 'all' ? 'All' : filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>

          {/* Tickets List */}
          {filteredTickets.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Ticket className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="font-medium text-gray-600">No {ticketFilter !== 'all' ? ticketFilter : ''} event tickets</p>
                <p className="text-sm text-gray-500 mt-1">Student requests will appear here</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredTickets.map((ticket, index) => (
                <Card key={ticket.id} hover className={cn(
                  'overflow-hidden animate-in fade-in',
                  ticket.status === 'pending' && 'border-l-4 border-l-amber-400',
                  ticket.status === 'agreed' && 'border-l-4 border-l-emerald-400',
                  ticket.status === 'rejected' && 'border-l-4 border-l-red-400',
                )} style={{ animationDelay: `${index * 50}ms` }}>
                  <CardContent className="p-5">
                    <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                      {/* Student Info + Event Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white font-bold flex-shrink-0">
                            {ticket.studentName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{ticket.studentName}</p>
                            <p className="text-xs text-gray-500">{ticket.studentEmail}</p>
                          </div>
                          <Badge
                            variant={ticket.status === 'pending' ? 'warning' : ticket.status === 'agreed' ? 'success' : 'danger'}
                            pulse={ticket.status === 'pending'}
                          >
                            {ticket.status === 'pending' && <><Clock className="w-3 h-3 mr-1" />Pending</>}
                            {ticket.status === 'agreed' && <><CheckCircle className="w-3 h-3 mr-1" />Approved</>}
                            {ticket.status === 'rejected' && <><XCircle className="w-3 h-3 mr-1" />Rejected</>}
                          </Badge>
                        </div>

                        <h3 className="font-bold text-lg text-gray-900 mb-2">{ticket.eventName}</h3>

                        <div className="grid md:grid-cols-3 gap-3 mb-3">
                          <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Timings</p>
                            <p className="text-sm text-gray-700 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              {ticket.timings}
                            </p>
                          </div>
                          <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Venue</p>
                            <p className="text-sm text-gray-700 flex items-center gap-1">
                              {ticket.venue === 'campus' ? <Building2 className="w-3.5 h-3.5 text-gray-400" /> : <Globe className="w-3.5 h-3.5 text-gray-400" />}
                              {ticket.venue === 'campus' ? 'On Campus' : 'Outside Campus'}
                            </p>
                          </div>
                          <div className="bg-gray-50 rounded-xl p-3">
                            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Submitted</p>
                            <p className="text-sm text-gray-700 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-gray-400" />
                              {format(new Date(ticket.submittedAt), 'MMM dd, yyyy')}
                            </p>
                          </div>
                        </div>

                        <div className="bg-purple-50 border border-purple-100 rounded-xl p-3">
                          <p className="text-xs font-semibold text-purple-700 uppercase mb-1">Purpose / Benefit</p>
                          <p className="text-sm text-purple-900">{ticket.purpose}</p>
                        </div>
                      </div>

                      {/* Action Buttons (only for pending) */}
                      {ticket.status === 'pending' && (
                        <div className="flex lg:flex-col gap-3 lg:w-40">
                          <Button
                            variant="primary"
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => reviewEventTicket(ticket.id, 'agreed')}
                          >
                            <CheckCircle className="w-4 h-4 mr-1.5" />
                            Approve
                          </Button>
                          <Button
                            variant="danger"
                            className="flex-1"
                            onClick={() => reviewEventTicket(ticket.id, 'rejected')}
                          >
                            <XCircle className="w-4 h-4 mr-1.5" />
                            Reject
                          </Button>
                        </div>
                      )}

                      {/* Review info for reviewed tickets */}
                      {ticket.status !== 'pending' && ticket.reviewedAt && (
                        <div className={cn(
                          'lg:w-40 text-center p-3 rounded-xl',
                          ticket.status === 'agreed' ? 'bg-emerald-50' : 'bg-red-50'
                        )}>
                          <p className={cn('font-semibold text-sm', ticket.status === 'agreed' ? 'text-emerald-700' : 'text-red-700')}>
                            {ticket.status === 'agreed' ? '✅ Approved' : '❌ Rejected'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {format(new Date(ticket.reviewedAt), 'MMM dd')}
                          </p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'whitelist' && (
        <div className="space-y-6">
          <Card className="border-2 border-red-200 shadow-lg shadow-red-100/50">
            <CardHeader className="bg-gradient-to-r from-red-50 to-pink-50 rounded-t-2xl border-b-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900">Admin Whitelist Management</h2>
                  <p className="text-sm text-gray-500 mt-0.5">
                    Manage who can access the admin dashboard
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Add new admin */}
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <UserPlus className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Enter admin email to add..."
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
                  />
                </div>
                <Button variant="gradient" onClick={handleAddAdmin}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Admin
                </Button>
              </div>

              {/* Whitelist table */}
              <div className="overflow-x-auto rounded-xl border border-gray-100">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Email</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Added By</th>
                      <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Added On</th>
                      <th className="text-center px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {whitelist.map((admin, index) => (
                      <tr
                        key={admin.email}
                        className="hover:bg-gray-50 transition-colors animate-in fade-in"
                        style={{ animationDelay: `${index * 50} ms` }}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-100 to-pink-100 flex items-center justify-center">
                              <Shield className="w-5 h-5 text-[#8B1A1A]" />
                            </div>
                            <div>
                              <span className="font-semibold text-gray-900">{admin.email}</span>
                              {admin.email === 'master12@gmail.com' && (
                                <Badge variant="gradient" size="sm" className="ml-2">Primary</Badge>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{admin.addedBy}</td>
                        <td className="px-6 py-4 text-gray-600">
                          {format(new Date(admin.createdAt), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleRemoveAdmin(admin.email)}
                            disabled={admin.email === 'master12@gmail.com'}
                          >
                            <Trash2 className="w-3 h-3 mr-1" />
                            Remove
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Info */}
              <div className="bg-gradient-to-r from-blue-50 to-red-50 border border-blue-100 rounded-xl p-5">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-400 to-red-500 flex items-center justify-center flex-shrink-0">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-blue-900">How Admin Access works</p>
                    <p className="text-sm text-blue-700 mt-1">
                      Only emails listed here can log in with the "Admin" role selected. Students can log in with any valid Firebase account using the "Student" role. To add a new admin, enter their email above and they will be able to access the admin dashboard.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Admin Settings</h2>
            <p className="text-gray-500 mt-1">Manage your admin profile</p>
          </div>

          {/* Admin Profile Card */}
          <Card>
            <CardHeader className="bg-gradient-to-r from-red-50 to-pink-50 rounded-t-2xl border-b-0">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-gray-900 flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  Your Profile
                </h2>
                {!isEditingProfile ? (
                  <Button variant="secondary" size="sm" onClick={() => { setAdminName(user?.name || 'Admin'); setIsEditingProfile(true); }}>
                    <Edit2 className="w-4 h-4 mr-1.5" />
                    Edit Profile
                  </Button>
                ) : (
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setIsEditingProfile(false)}>
                      Cancel
                    </Button>
                    <Button variant="gradient" size="sm" onClick={() => {
                      if (!adminName.trim()) {
                        showToast('Name cannot be empty', 'error');
                        return;
                      }
                      updateUserProfile({ name: adminName.trim() });
                      setIsEditingProfile(false);
                      showToast('Profile updated successfully!', 'success');
                    }}>
                      <Check className="w-4 h-4 mr-1.5" />
                      Save Changes
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-6">
                {/* Avatar */}
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-red-200/40">
                  <span className="text-white font-bold text-3xl">
                    {(isEditingProfile ? adminName : user?.name)?.charAt(0)?.toUpperCase() || 'A'}
                  </span>
                </div>

                {isEditingProfile ? (
                  <div className="flex-1 space-y-4">
                    <div>
                      <label className="block text-sm text-gray-500 font-medium mb-1.5">Name</label>
                      <input
                        type="text"
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 font-medium mb-1.5">Email</label>
                      <div className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 font-semibold cursor-not-allowed">
                        {user?.email}
                      </div>
                      <p className="text-xs text-gray-400 mt-1">Email is linked to your login and cannot be changed</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-500 font-medium mb-1.5">Role</label>
                      <div className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 font-semibold cursor-not-allowed flex items-center gap-2">
                        <Shield className="w-4 h-4 text-yellow-600" />
                        Admin
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 space-y-3">
                    <div>
                      <label className="text-sm text-gray-500 font-medium">Name</label>
                      <p className="font-semibold text-gray-900 text-lg">{user?.name || 'Admin'}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500 font-medium">Email</label>
                      <p className="font-semibold text-gray-900">{user?.email}</p>
                    </div>
                    <div>
                      <label className="text-sm text-gray-500 font-medium">Role</label>
                      <div className="flex items-center gap-2 mt-0.5">
                        <Shield className="w-4 h-4 text-yellow-600" />
                        <p className="font-semibold text-gray-900">Admin</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
