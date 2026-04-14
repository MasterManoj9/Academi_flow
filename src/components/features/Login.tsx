import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import Antigravity from '@/components/ui/Antigravity';
import {
  GraduationCap,
  Mail,
  Lock,
  Users,
  ShieldCheck
} from 'lucide-react';

interface LoginProps {
  onLogin: (role: 'student' | 'admin') => void;
  onSwitchToSignUp: () => void;
}

export function Login({ onLogin, onSwitchToSignUp }: LoginProps) {
  const { login, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<'student' | 'admin'>('student');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      showToast('Please enter both email and password', 'error');
      return;
    }

    setIsLoading(true);

    try {
      const result = await login(email, password, selectedRole);

      showToast(
        `Logged in as ${result.role === 'admin' ? 'Admin' : 'Student'}!`,
        'success'
      );

      onLogin(result.role);
    } catch {
      showToast('Login failed. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleLogin();
    }
  };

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
                Your Academic Success
                <span className="block text-[#c0392b]">Starts Here</span>
              </h1>
              <p className="text-lg text-gray-400 mt-6 max-w-lg mx-auto lg:mx-0">
                AcademiFlow helps you track your progress, manage tasks, and achieve your academic goals with AI-powered insights.
              </p>
            </div>

            {/* Right Side - Login Form */}
            <div className="order-1 lg:order-2">
              <Card className="shadow-2xl border-0 backdrop-blur-xl bg-white/90">
                <CardContent className="p-8">
                  {/* Title */}
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-red-200/40 animate-float">
                      <GraduationCap className="w-10 h-10 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
                    <p className="text-gray-500 mt-2">Sign in to continue to AcademiFlow</p>
                  </div>

                  {/* Role Toggle */}
                  <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Select Role
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setSelectedRole('student')}
                        className={`flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl border-2 font-semibold text-sm transition-all duration-300 ${selectedRole === 'student'
                          ? 'border-red-500 bg-gradient-to-r from-red-50 to-red-50 text-[#7a1717] shadow-md shadow-red-100'
                          : 'border-gray-200 bg-gray-50 text-gray-500 hover:border-gray-300 hover:bg-gray-100'
                          }`}
                      >
                        <Users className={`w-5 h-5 ${selectedRole === 'student' ? 'text-[#8B1A1A]' : 'text-gray-400'}`} />
                        Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedRole('admin')}
                        className={`flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl border-2 font-semibold text-sm transition-all duration-300 ${selectedRole === 'admin'
                          ? 'border-red-500 bg-gradient-to-r from-red-50 to-pink-50 text-[#7a1717] shadow-md shadow-red-100'
                          : 'border-gray-200 bg-gray-50 text-gray-500 hover:border-gray-300 hover:bg-gray-100'
                          }`}
                      >
                        <ShieldCheck className={`w-5 h-5 ${selectedRole === 'admin' ? 'text-[#8B1A1A]' : 'text-gray-400'}`} />
                        Admin
                      </button>
                    </div>
                  </div>

                  {/* Login Form */}
                  <div className="space-y-4">
                    {/* email */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onKeyDown={handleKeyDown}
                          placeholder="Enter your university email"
                          className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all"
                        />
                      </div>
                    </div>

                    {/* password */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          onKeyDown={handleKeyDown}
                          placeholder="Enter your password"
                          className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent focus:bg-white transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Sign In Button */}
                  <div className="mt-6">
                    <Button
                      className="w-full py-4 text-base"
                      variant="gradient"
                      onClick={handleLogin}
                      isLoading={isLoading}
                    >
                      {selectedRole === 'admin' ? (
                        <ShieldCheck className="w-5 h-5 mr-2" />
                      ) : (
                        <Users className="w-5 h-5 mr-2" />
                      )}
                      Sign in as {selectedRole === 'admin' ? 'Admin' : 'Student'}
                    </Button>
                  </div>

                  {/* Switch to Sign Up */}
                  <div className="mt-5 text-center">
                    <p className="text-sm text-gray-500">
                      Don't have an account?{' '}
                      <button
                        type="button"
                        onClick={onSwitchToSignUp}
                        className="font-semibold text-[#8B1A1A] hover:text-[#c0392b] transition-colors underline underline-offset-2"
                      >
                        Sign Up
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
