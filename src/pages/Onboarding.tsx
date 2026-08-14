import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { User, Briefcase, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { GeminiSparkIcon } from '../components/GeminiSparkIcon';
import { useAuth } from '../contexts/AuthContext';

export function Onboarding() {
  const { user, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'preload' | 'form' | 'complete'>('preload');
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Connecting to your Clarity account...');

  const [name, setName] = useState(user?.name || '');
  const [profession, setProfession] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => setStep('form'), 300);
          return 100;
        }
        if (prev === 25) setStatusMsg('Preparing your activity database...');
        if (prev === 60) setStatusMsg('Calibrating Idle & Focus Detection Engine...');
        if (prev === 85) setStatusMsg('Almost ready...');
        return prev + 5;
      });
    }, 45);

    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    setSubmitting(true);
    try {
      await completeOnboarding(name.trim(), profession.trim() || 'Software Engineer');
      setStep('complete');
      setTimeout(() => navigate('/', { replace: true }), 1200);
    } catch (err: any) {
      setError(err.message || 'Failed to save your profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bg select-none">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        className="bg-surface border border-border rounded-3xl p-8 max-w-lg w-full shadow-2xl relative overflow-hidden text-text-main"
      >
        <AnimatePresence mode="wait">
          {step === 'preload' && (
            <motion.div
              key="preload"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6 text-center py-6 relative z-10"
            >
              <div className="w-16 h-16 rounded-2xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center mx-auto text-google-blue">
                <GeminiSparkIcon className="w-10 h-10 animate-pulse" />
              </div>

              <div>
                <h2 className="text-2xl font-bold font-display text-text-main tracking-tight">
                  Welcome to Clarity
                </h2>
                <p className="text-xs text-text-muted mt-1 font-medium">
                  Setting up your digital wellbeing workspace...
                </p>
              </div>

              <div className="space-y-2 max-w-xs mx-auto pt-2">
                <div className="flex justify-between items-center text-[11px] font-bold text-text-muted">
                  <span className="truncate max-w-50">{statusMsg}</span>
                  <span className="text-google-blue font-mono">{progress}%</span>
                </div>
                <div className="h-2 w-full bg-bg rounded-full overflow-hidden border border-border">
                  <motion.div
                    className="h-full bg-google-blue rounded-full transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {step === 'form' && (
            <motion.div
              key="form"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-6 relative z-10"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center text-google-blue shrink-0">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold font-display text-text-main">
                    Personalize Profile
                  </h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Confirm your name and role to set up your Clarity workspace.
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-google-red/10 border border-google-red/20 rounded-xl flex items-center gap-2 text-google-red text-xs font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-google-blue" />
                    Full Name <span className="text-google-red">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dhruv Shah"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-bg border border-border rounded-xl p-3 text-sm font-bold text-text-main focus:outline-none focus:border-google-blue transition-all"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-google-green" />
                    Profession / Role
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Software Engineer, Student, Designer"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    className="w-full bg-bg border border-border rounded-xl p-3 text-sm font-bold text-text-main focus:outline-none focus:border-google-blue transition-all"
                  />
                </div>

                <div className="p-3 bg-bg border border-border rounded-xl flex items-center gap-2.5 text-text-muted text-xs font-medium">
                  <ShieldCheck className="w-4 h-4 text-google-green shrink-0" />
                  <span>Saved securely to your Clarity account.</span>
                </div>

                <button
                  type="submit"
                  disabled={!name.trim() || submitting}
                  className="w-full py-3.5 bg-google-blue hover:bg-google-blue/90 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed mt-2"
                >
                  <span>{submitting ? 'Saving…' : 'Launch Clarity'}</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            </motion.div>
          )}

          {step === 'complete' && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4 text-center py-8 relative z-10"
            >
              <div className="w-16 h-16 rounded-full bg-google-green/10 border border-google-green/20 text-google-green flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-bold font-display text-text-main">
                Workspace Ready!
              </h2>
              <p className="text-xs text-text-muted">
                Welcome, <strong className="text-text-main">{name}</strong>! Launching your Clarity dashboard.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
