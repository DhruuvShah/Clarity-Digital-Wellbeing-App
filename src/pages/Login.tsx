import { Button } from '../components/Button'
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Mail, Lock, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { EntryArt } from '../components/Identity';
import { useAuth } from '../contexts/AuthContext';

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Failed to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="entry">
      <EntryArt/>
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-surface border border-border rounded-3xl p-8 max-w-md w-full shadow-2xl text-text-main"
      >
        <div className="flex flex-col items-center text-center mb-6">

          <h1 className="text-2xl font-bold font-display text-text-main tracking-tight">Sign in</h1>
          <p className="text-xs text-text-muted mt-1 font-medium">Pick up where you left off.</p>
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
              <Mail className="w-3.5 h-3.5 text-google-blue" />
              Email
            </label>
            <input
              type="email"
              required
              autoFocus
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-bg border border-border rounded-xl p-3 text-sm font-bold text-text-main focus:outline-none focus:border-google-blue transition-all"
            />
          </div>

          <Button
            type="submit"
            disabled={submitting || !email.trim() || !password}
            className="w-full py-3.5 bg-google-blue hover:bg-google-blue/90 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed mt-2"
          >
            <span>{submitting ? 'Signing in…' : 'Sign In'}</span>
            {!submitting && <ArrowRight className="w-4 h-4" />}
          </Button>
        </form>

        <div className="mt-6 p-3 bg-bg border border-border rounded-xl flex items-center gap-2.5 text-text-muted text-xs font-medium">
          <ShieldCheck className="w-4 h-4 text-google-green shrink-0" />
          <span>Desktop tracking pauses when you sign out.</span>
        </div>

        <p className="text-center text-xs text-text-muted font-medium mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-google-blue font-bold hover:underline">
            Create one
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
