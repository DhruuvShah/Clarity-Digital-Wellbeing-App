import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Mail, Lock, User, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { GeminiSparkIcon } from '../components/GeminiSparkIcon';
import { useAuth } from '../contexts/AuthContext';

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/onboarding', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Failed to create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-bg p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-surface border border-border rounded-3xl p-8 max-w-md w-full shadow-2xl text-text-main"
      >
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center text-google-blue mb-4">
            <GeminiSparkIcon className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold font-display text-text-main tracking-tight">Create your account</h1>
          <p className="text-xs text-text-muted mt-1 font-medium">Start tracking your digital wellbeing with Clarity.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-google-red/10 border border-google-red/20 rounded-xl flex items-center gap-2 text-google-red text-xs font-bold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-google-blue" />
              Full Name
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dhruv Shah"
              className="w-full bg-bg border border-border rounded-xl p-3 text-sm font-bold text-text-main focus:outline-none focus:border-google-blue transition-all"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-google-blue" />
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-bg border border-border rounded-xl p-3 text-sm font-bold text-text-main focus:outline-none focus:border-google-blue transition-all"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-google-green" />
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full bg-bg border border-border rounded-xl p-3 text-sm font-bold text-text-main focus:outline-none focus:border-google-blue transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !name.trim() || !email.trim() || password.length < 6}
            className="w-full py-3.5 bg-google-blue hover:bg-google-blue/90 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed mt-2"
          >
            <span>{submitting ? 'Creating account…' : 'Create Account'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 p-3 bg-bg border border-border rounded-xl flex items-center gap-2.5 text-text-muted text-xs font-medium">
          <ShieldCheck className="w-4 h-4 text-google-green shrink-0" />
          <span>Your password is hashed and never stored in plain text.</span>
        </div>

        <p className="text-center text-xs text-text-muted font-medium mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-google-blue font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
