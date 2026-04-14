import { useState, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Settings as SettingsIcon,
  Share2,
  Link,
  Copy,
  Check,
  Clock,
  Trash2,
  ExternalLink,
  Shield,
  User,
  Eye,
  Calendar,
  Target,
  Briefcase,
  TrendingUp,
  Camera
} from 'lucide-react';
import { generateShareToken, getExpiryCountdown, isTokenValid } from '@/utils/features';
import { ShareToken } from '@/types';
import { cn } from '@/utils/cn';

export function Settings() {
  const { shareToken, setShareToken, studentProfile, setStudentProfile, showToast } = useApp();
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Editable profile state
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: studentProfile.name,
    branch: studentProfile.branch,
    semester: studentProfile.semester,
    cgpaGoal: studentProfile.cgpaGoal,
    photoURL: studentProfile.photoURL,
  });

  const handleEditStart = () => {
    setEditForm({
      name: studentProfile.name,
      branch: studentProfile.branch,
      semester: studentProfile.semester,
      cgpaGoal: studentProfile.cgpaGoal,
      photoURL: studentProfile.photoURL,
    });
    setIsEditing(true);
  };

  const handleEditCancel = () => {
    setIsEditing(false);
  };

  const handleEditSave = () => {
    if (!editForm.name.trim()) {
      showToast('Name cannot be empty', 'error');
      return;
    }
    if (!editForm.branch.trim()) {
      showToast('Branch cannot be empty', 'error');
      return;
    }
    if (editForm.semester < 1 || editForm.semester > 12) {
      showToast('Semester must be between 1 and 12', 'error');
      return;
    }
    if (editForm.cgpaGoal < 0 || editForm.cgpaGoal > 10) {
      showToast('CGPA Goal must be between 0 and 10', 'error');
      return;
    }

    setStudentProfile(prev => ({
      ...prev,
      name: editForm.name.trim(),
      branch: editForm.branch.trim(),
      semester: editForm.semester,
      cgpaGoal: editForm.cgpaGoal,
      photoURL: editForm.photoURL,
    }));

    // Also update user name in localStorage if stored
    const savedUser = localStorage.getItem('academiflow_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      parsed.name = editForm.name.trim();
      localStorage.setItem('academiflow_user', JSON.stringify(parsed));
    }

    setIsEditing(false);
    showToast('Profile updated successfully!', 'success');
  };

  // Resize image to max 200x200 and return base64 data URL
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be smaller than 5MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 200;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d')!;

        // Crop to square from center
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

        if (isEditing) {
          setEditForm(prev => ({ ...prev, photoURL: dataUrl }));
        } else {
          setStudentProfile(prev => ({ ...prev, photoURL: dataUrl }));
          // Also persist to localStorage
          const savedUser = localStorage.getItem('academiflow_user');
          if (savedUser) {
            const parsed = JSON.parse(savedUser);
            parsed.photoURL = dataUrl;
            localStorage.setItem('academiflow_user', JSON.stringify(parsed));
          }
          showToast('Profile picture updated!', 'success');
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);

    // Reset input so the same file can be selected again
    e.target.value = '';
  };

  const activeToken = shareToken && isTokenValid(shareToken) ? shareToken : null;

  const handleGenerateLink = async () => {
    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 1000));

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const newToken: ShareToken = {
      id: `token-${Date.now()}`,
      studentId: studentProfile.uid,
      token: generateShareToken(),
      expiresAt,
      isActive: true,
      createdAt: new Date(),
    };

    setShareToken(newToken);
    setIsGenerating(false);
    showToast('Share link generated successfully!', 'success');
  };

  const handleRevokeLink = async () => {
    setShareToken(null);
    showToast('Share link revoked', 'info');
  };

  const handleCopy = async () => {
    if (!activeToken) return;

    const shareUrl = `${window.location.origin}/#/view/${activeToken.token}`;
    await navigator.clipboard.writeText(shareUrl);
    setIsCopied(true);
    showToast('Link copied to clipboard!', 'success');
    setTimeout(() => setIsCopied(false), 2000);
  };

  const mentorFeatures = [
    { icon: Target, label: 'Attendance %', description: 'Per subject' },
    { icon: TrendingUp, label: 'Current CGPA', description: 'Overall grade' },
    { icon: Calendar, label: 'Upcoming Tasks', description: 'Next 7 days' },
    { icon: Briefcase, label: 'Opportunities', description: 'Applied & available' },
  ];

  const inputClass = "w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all";

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-red-200/40">
            <SettingsIcon className="w-6 h-6 text-white" />
          </div>
          Settings
        </h1>
        <p className="text-gray-500 mt-2">
          Manage your account and sharing preferences
        </p>
      </div>

      {/* Profile Section */}
      <Card>
        <CardHeader className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-t-2xl border-b-0">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              Your Profile
            </h2>
            {!isEditing ? (
              <Button variant="secondary" size="sm" onClick={handleEditStart}>
                <svg className="w-4 h-4 mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                Edit Profile
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleEditCancel}>
                  Cancel
                </Button>
                <Button variant="gradient" size="sm" onClick={handleEditSave}>
                  <Check className="w-4 h-4 mr-1.5" />
                  Save Changes
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-6">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />

            {/* Profile Avatar — clickable to upload */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-24 h-24 rounded-2xl flex-shrink-0 relative group overflow-hidden focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all"
              title="Click to upload profile picture"
            >
              {(isEditing ? editForm.photoURL : studentProfile.photoURL) ? (
                <img
                  src={isEditing ? editForm.photoURL : studentProfile.photoURL}
                  alt="Profile"
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                <div className="w-full h-full gradient-cool flex items-center justify-center rounded-2xl">
                  <span className="text-4xl font-bold text-white">
                    {(isEditing ? editForm.name : studentProfile.name).charAt(0).toUpperCase() || 'U'}
                  </span>
                </div>
              )}
              {/* Hover overlay with camera icon */}
              <div className="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-6 h-6 text-white" />
              </div>
            </button>
            {isEditing ? (
              /* ─── Edit Mode ─── */
              <div className="flex-1 grid md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm text-gray-500 font-medium mb-1.5">Name</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                    className={inputClass}
                    placeholder="Your full name"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-500 font-medium mb-1.5">Email</label>
                  <div className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl text-gray-500 font-semibold cursor-not-allowed">
                    {studentProfile.email}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Email is linked to your login and cannot be changed</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-500 font-medium mb-1.5">Branch</label>
                  <input
                    type="text"
                    value={editForm.branch}
                    onChange={(e) => setEditForm(prev => ({ ...prev, branch: e.target.value }))}
                    className={inputClass}
                    placeholder="e.g. Computer Science"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-500 font-medium mb-1.5">Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={editForm.semester}
                    onChange={(e) => setEditForm(prev => ({ ...prev, semester: Number(e.target.value) }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-500 font-medium mb-1.5">Current CGPA</label>
                  <div className="w-full px-4 py-3 bg-gray-100 border border-gray-200 rounded-xl font-bold text-xl gradient-text cursor-not-allowed">
                    {studentProfile.currentCGPA}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Auto-calculated from your marks</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-500 font-medium mb-1.5">CGPA Goal</label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.1}
                    value={editForm.cgpaGoal}
                    onChange={(e) => setEditForm(prev => ({ ...prev, cgpaGoal: Number(e.target.value) }))}
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              /* ─── View Mode ─── */
              <div className="flex-1 grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-500 font-medium">Name</label>
                    <p className="font-semibold text-gray-900 text-lg">{studentProfile.name}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500 font-medium">Email</label>
                    <p className="font-semibold text-gray-900">{studentProfile.email}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500 font-medium">Branch</label>
                    <p className="font-semibold text-gray-900">{studentProfile.branch}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-500 font-medium">Semester</label>
                    <p className="font-semibold text-gray-900 text-lg">{studentProfile.semester}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500 font-medium">Current CGPA</label>
                    <p className="font-bold text-2xl gradient-text">{studentProfile.currentCGPA}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-500 font-medium">CGPA Goal</label>
                    <p className="font-semibold text-gray-900 text-lg">{studentProfile.cgpaGoal}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Feature 1: Mentor Share Link */}
      <Card className="border-2 border-red-200 shadow-lg shadow-red-100/50">
        <CardHeader className="bg-gradient-to-r from-red-50 via-red-50 to-pink-50 rounded-t-2xl border-b-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-md">
                <Share2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-gray-900">Parent/Mentor Share Link</h2>
                <p className="text-sm text-gray-500">
                  Generate a read-only link for parents or mentors
                </p>
              </div>
            </div>
            {activeToken && (
              <Badge variant="success" size="md" className="hidden md:flex">
                <Check className="w-3.5 h-3.5 mr-1.5" />
                Active
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* How it works */}
          <div className="bg-gradient-to-r from-blue-50 to-red-50 border border-blue-100 rounded-xl p-5">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-red-500 flex items-center justify-center flex-shrink-0">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-blue-900">How it works</h3>
                <ul className="text-sm text-blue-800 space-y-1.5 mt-2">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    Parents/mentors can view your dashboard without creating an account
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    The view is completely read-only — no edits possible
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    Link expires after 30 days for security
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    You can revoke access anytime
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {activeToken ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <Badge variant="success" size="md">
                  <Check className="w-3.5 h-3.5 mr-1.5" />
                  Active Link
                </Badge>
                <Badge variant="info" size="md">
                  <Clock className="w-3.5 h-3.5 mr-1.5" />
                  {getExpiryCountdown(activeToken.expiresAt)}
                </Badge>
              </div>

              {/* Link Display */}
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-gray-50 rounded-xl px-5 py-4 font-mono text-sm text-gray-600 truncate border border-gray-200">
                  {`${window.location.origin}/#/view/${activeToken.token}`}
                </div>
                <Button
                  variant="secondary"
                  onClick={handleCopy}
                  className="flex-shrink-0"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4 mr-2 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </>
                  )}
                </Button>
              </div>

              {/* Preview & Revoke */}
              <div className="flex items-center gap-3">
                <Button
                  variant="secondary"
                  onClick={() => window.open(`/#/view/${activeToken.token}`, '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Preview Link
                </Button>
                <Button
                  variant="danger"
                  onClick={handleRevokeLink}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Revoke Link
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Link className="w-10 h-10 text-gray-400" />
              </div>
              <h3 className="font-semibold text-gray-700 text-lg">No active share link</h3>
              <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto">
                Generate a link to share your academic progress with parents or mentors. They won't need to create an account.
              </p>
              <Button
                variant="gradient"
                size="lg"
                onClick={handleGenerateLink}
                isLoading={isGenerating}
                className="mt-6"
              >
                <Share2 className="w-5 h-5 mr-2" />
                Generate Parent Link
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* What mentors will see */}
      <Card>
        <CardHeader className="bg-gradient-to-r from-red-50 to-red-50 rounded-t-2xl border-b-0">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#A52422] to-[#8B1A1A] flex items-center justify-center">
              <Eye className="w-4 h-4 text-white" />
            </div>
            What Mentors Will See
          </h2>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {mentorFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className={cn(
                    'p-5 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-100 text-center hover:shadow-md transition-all animate-in scale-in',
                  )}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="w-14 h-14 gradient-primary rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md">
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <p className="font-semibold text-gray-900">{feature.label}</p>
                  <p className="text-xs text-gray-500 mt-1">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// End of file
