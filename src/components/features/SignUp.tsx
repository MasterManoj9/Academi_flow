import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import Antigravity from '@/components/ui/Antigravity';
import {
    GraduationCap,
    Mail,
    Lock,
    User,
    BookOpen,
    Building2,
    ArrowLeft,
    CheckCircle2,
} from 'lucide-react';

interface SignUpProps {
    onSwitchToLogin: () => void;
}

const BRANCHES = [
    'Computer Science',
    'Information Technology',
    'Electronics',
    'Electrical',
    'Mechanical',
    'Civil',
    'Chemical',
    'Biotechnology',
    'Other',
];

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export function SignUp({ onSwitchToLogin }: SignUpProps) {
    const { signup, showToast } = useApp();

    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [semester, setSemester] = useState<number>(1);
    const [branch, setBranch] = useState('Computer Science');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const handleSignUp = async () => {
        // Validations
        if (!firstName.trim() || !lastName.trim()) {
            showToast('Please enter your first and last name', 'error');
            return;
        }
        if (!email.trim()) {
            showToast('Please enter your email address', 'error');
            return;
        }
        if (password.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }
        if (password !== confirmPassword) {
            showToast('Passwords do not match', 'error');
            return;
        }

        setIsLoading(true);
        try {
            await signup({
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: email.trim(),
                password,
                semester,
                branch,
            });
            setIsSuccess(true);
        } catch {
            // Error toast is shown inside the signup function
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSignUp();
        }
    };

    // ── Success Screen (verification email sent) ──
    if (isSuccess) {
        return (
            <div className="min-h-screen overflow-hidden bg-[#0f0f1a]" style={{ position: 'relative' }}>
                <Antigravity
                    count={1500}
                    particleSize={4}
                    color="#ffffff"
                    particleShape="capsule"
                />
                <div className="relative min-h-screen flex flex-col">
                    <header className="p-6 lg:p-8">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-red-200/40">
                                <GraduationCap className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <span className="font-bold text-2xl text-white">AcademiFlow</span>
                                <p className="text-xs text-gray-400">Smart Academic Management</p>
                            </div>
                        </div>
                    </header>

                    <main className="flex-1 flex items-center justify-center p-4 lg:p-8">
                        <Card className="shadow-2xl border-0 backdrop-blur-xl bg-white/90 max-w-md w-full">
                            <CardContent className="p-8 text-center">
                                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <CheckCircle2 className="w-10 h-10 text-green-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900 mb-2">Check Your Email!</h2>
                                <p className="text-gray-500 mb-6">
                                    We've sent a verification link to<br />
                                    <span className="font-semibold text-gray-700">{email}</span>
                                </p>
                                <p className="text-sm text-gray-400 mb-8">
                                    Click the <strong>"Verify Email"</strong> link in the email to activate your account,
                                    then you'll be redirected to the sign-in page.
                                </p>
                                <Button
                                    className="w-full py-4 text-base"
                                    variant="gradient"
                                    onClick={onSwitchToLogin}
                                >
                                    <ArrowLeft className="w-5 h-5 mr-2" />
                                    Go to Sign In
                                </Button>
                            </CardContent>
                        </Card>
                    </main>

                    <footer className="p-6 text-center">
                        <p className="text-sm text-gray-500">
                            © 2026 ACADEMIFLOW - from Team INVICTUS
                        </p>
                    </footer>
                </div>
            </div>
        );
    }

    // ── Sign Up Form ──
    return (
        <div className="min-h-screen overflow-hidden bg-[#0f0f1a]" style={{ position: 'relative' }}>
            {/* Antigravity Interactive Background */}
            <Antigravity
                count={1500}
                particleSize={4}
                color="#ffffff"
                particleShape="capsule"
            />

            <div className="relative min-h-screen flex flex-col">
                {/* Header */}
                <header className="p-6 lg:p-8">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-red-200/40">
                            <GraduationCap className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <span className="font-bold text-2xl text-white">AcademiFlow</span>
                            <p className="text-xs text-gray-400">Smart Academic Management</p>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className="flex-1 flex items-center justify-center p-4 lg:p-8">
                    <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
                        {/* Left Side - Hero Text */}
                        <div className="text-center lg:text-left order-2 lg:order-1">
                            <h1 className="text-4xl lg:text-5xl font-bold text-white leading-tight">
                                Join the Academic
                                <span className="block text-[#c0392b]">Revolution</span>
                            </h1>
                            <p className="text-lg text-gray-400 mt-6 max-w-lg mx-auto lg:mx-0">
                                Create your AcademiFlow account and start tracking your progress with AI-powered academic insights.
                            </p>
                        </div>

                        {/* Right Side - Sign Up Form */}
                        <div className="order-1 lg:order-2">
                            <Card className="shadow-2xl border-0 backdrop-blur-xl bg-white/90">
                                <CardContent className="p-8">
                                    {/* Title */}
                                    <div className="text-center mb-6">
                                        <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl shadow-red-200/40 animate-float">
                                            <GraduationCap className="w-8 h-8 text-white" />
                                        </div>
                                        <h2 className="text-2xl font-bold text-gray-900">Create Account</h2>
                                        <p className="text-gray-500 mt-1 text-sm">Fill in your details to get started</p>
                                    </div>

                                    <div className="space-y-3.5">
                                        {/* Name Row */}
                                        <div className="grid grid-cols-2 gap-3">
                                            {/* First Name */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                    First Name
                                                </label>
                                                <div className="relative">
                                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                    <input
                                                        type="text"
                                                        value={firstName}
                                                        onChange={(e) => setFirstName(e.target.value)}
                                                        onKeyDown={handleKeyDown}
                                                        placeholder="First name"
                                                        className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm"
                                                    />
                                                </div>
                                            </div>

                                            {/* Last Name */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                    Last Name
                                                </label>
                                                <div className="relative">
                                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                    <input
                                                        type="text"
                                                        value={lastName}
                                                        onChange={(e) => setLastName(e.target.value)}
                                                        onKeyDown={handleKeyDown}
                                                        placeholder="Last name"
                                                        className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Semester & Branch Row */}
                                        <div className="grid grid-cols-2 gap-3">
                                            {/* Semester */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                    Current Semester
                                                </label>
                                                <div className="relative">
                                                    <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                    <select
                                                        value={semester}
                                                        onChange={(e) => setSemester(Number(e.target.value))}
                                                        className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm appearance-none cursor-pointer"
                                                    >
                                                        {SEMESTERS.map((s) => (
                                                            <option key={s} value={s}>
                                                                Semester {s}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Branch */}
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                    Branch
                                                </label>
                                                <div className="relative">
                                                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                    <select
                                                        value={branch}
                                                        onChange={(e) => setBranch(e.target.value)}
                                                        className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm appearance-none cursor-pointer"
                                                    >
                                                        {BRANCHES.map((b) => (
                                                            <option key={b} value={b}>
                                                                {b}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Email */}
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                Email Address
                                            </label>
                                            <div className="relative">
                                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                <input
                                                    type="email"
                                                    value={email}
                                                    onChange={(e) => setEmail(e.target.value)}
                                                    onKeyDown={handleKeyDown}
                                                    placeholder="Enter your university email"
                                                    className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm"
                                                />
                                            </div>
                                        </div>

                                        {/* Password */}
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                Password
                                            </label>
                                            <div className="relative">
                                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                <input
                                                    type="password"
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    onKeyDown={handleKeyDown}
                                                    placeholder="Min. 6 characters"
                                                    className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm"
                                                />
                                            </div>
                                        </div>

                                        {/* Confirm Password */}
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                                Confirm Password
                                            </label>
                                            <div className="relative">
                                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                                <input
                                                    type="password"
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    onKeyDown={handleKeyDown}
                                                    placeholder="Re-enter your password"
                                                    className={`w-full pl-10 pr-3 py-3 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all text-sm ${confirmPassword && password !== confirmPassword
                                                            ? 'border-red-400 bg-red-50/50'
                                                            : 'border-gray-200'
                                                        }`}
                                                />
                                            </div>
                                            {confirmPassword && password !== confirmPassword && (
                                                <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Sign Up Button */}
                                    <div className="mt-5">
                                        <Button
                                            className="w-full py-4 text-base"
                                            variant="gradient"
                                            onClick={handleSignUp}
                                            isLoading={isLoading}
                                        >
                                            <GraduationCap className="w-5 h-5 mr-2" />
                                            Create Account
                                        </Button>
                                    </div>

                                    {/* Switch to Sign In */}
                                    <div className="mt-5 text-center">
                                        <p className="text-sm text-gray-500">
                                            Already have an account?{' '}
                                            <button
                                                type="button"
                                                onClick={onSwitchToLogin}
                                                className="font-semibold text-[#8B1A1A] hover:text-[#c0392b] transition-colors underline underline-offset-2"
                                            >
                                                Sign In
                                            </button>
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </main>

                {/* Footer */}
                <footer className="p-6 text-center">
                    <p className="text-sm text-gray-500">
                        © 2026 ACADEMIFLOW - from Team INVICTUS
                    </p>
                </footer>
            </div>
        </div>
    );
}
