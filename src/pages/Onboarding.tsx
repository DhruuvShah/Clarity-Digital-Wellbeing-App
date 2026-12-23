import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { User, Briefcase, ShieldCheck, ArrowRight, AlertCircle } from 'lucide-react';
import { Horizon } from '../components/Horizon';
import { useAuth } from '../contexts/AuthContext';

export function Onboarding() {
  const { user, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [profession, setProfession] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError('');
    setSubmitting(true);
    try {
      await completeOnboarding(name.trim(), profession.trim());
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err.message || 'Failed to save your profile');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="entry">
      <div className="cover"><Horizon/><div className="brand"><img width="44" alt="" src="/Favicon.svg"/>Dayarc</div>
        <div className="intro">Your day,<br/>in focus.</div></div>
      <motion.div className="p-8 max-w-md w-full space-y-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-google-blue/10 border border-google-blue/20 flex items-center justify-center text-google-blue shrink-0">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold font-display text-text-main">
                    Personalize Profile
                  </h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Confirm your name and role to set up your Dayarc workspace.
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
                    placeholder="Your name"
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
                  <span>Saved securely to your Dayarc account.</span>
                </div>

                <button
                  type="submit"
                  disabled={!name.trim() || submitting}
                  className="w-full py-3.5 bg-google-blue hover:bg-google-blue/90 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed mt-2"
                >
                  <span>{submitting ? 'Saving…' : 'Launch Dayarc'}</span>
                  {!submitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
      </motion.div>
    </div>
  )
}
