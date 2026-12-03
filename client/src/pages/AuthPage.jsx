import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, Compass, Lock, Mail, Sparkles, User } from 'lucide-react';
import { PageTransition, TripCraftLogo } from '../components/animations';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login, register, serverHealth } = useAuth();
  const navigate = useNavigate();

  const dbConnected = serverHealth.database === 'connected';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        setSuccessMsg('Signed in successfully. Redirecting to your dashboard...');
      } else {
        await register(name, email, password);
        setSuccessMsg('Account created successfully. Redirecting to your dashboard...');
      }
      navigate('/dashboard', {
        state: {
          flash:
            mode === 'login'
              ? 'Welcome back! Your saved trips are loaded.'
              : 'Account created and signed in.',
        },
      });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-forest-950 text-offwhite grid grid-cols-1 lg:grid-cols-12">
        {/* Left scenic panel */}
        <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between p-12 overflow-hidden">
          <img
            src="/images/hero-mountains.jpg"
            alt="Kolukkumalai misty mountains"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(15,36,25,0.72) 0%, rgba(15,36,25,0.88) 100%)',
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <Link to="/">
              <TripCraftLogo variant="light" size="sm" shared={false} />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-sand-200 hover:text-offwhite"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
          </div>

          <div className="relative z-10 max-w-lg space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-sand-200/15 border border-sand-200/30 px-3.5 py-1 text-xs uppercase tracking-[0.2em] text-sand-200">
              <Sparkles className="w-3.5 h-3.5" />
              Personal Travel Workspace
            </span>
            <h1 className="font-display text-5xl font-semibold leading-[1.05]">
              Save itineraries, optimize routes &amp; track every rupee.
            </h1>
            <p className="text-sm text-sand-100/80 leading-relaxed">
              Sign in to sync trips with MongoDB Atlas, share live itineraries, or jump straight
              into our interactive Munnar 3-Day Demo without signing up.
            </p>
          </div>

          <p className="relative z-10 text-xs text-sand-200/60">
            TripCraft · JWT &amp; bcrypt secured sessions
          </p>
        </div>

        {/* Right auth card */}
        <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 bg-offwhite text-forest-950">
          <div className="w-full max-w-md space-y-7">
            <div className="flex items-center justify-between lg:hidden">
              <Link to="/">
                <TripCraftLogo variant="dark" size="sm" shared={false} />
              </Link>
              <Link to="/" className="text-xs font-semibold text-forest-800 hover:underline">
                ← Home
              </Link>
            </div>

            <div>
              <h2 className="font-display text-4xl font-semibold tracking-tight">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1.5 text-sm text-forest-900/70">
                {mode === 'login'
                  ? 'Access your saved trips, budget logs, and route plans.'
                  : 'Start crafting AI-guided, route-optimized journeys.'}
              </p>
            </div>

            {!dbConnected && (
              <div className="rounded-2xl bg-sand-100 border border-sand-300 p-4 text-xs text-forest-900 space-y-2">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-sand-500 shrink-0" />
                  MongoDB is not connected
                </p>
                {serverHealth.databaseError && (
                  <p className="text-red-800 font-medium">{serverHealth.databaseError}</p>
                )}
                <p className="text-forest-800/85 leading-relaxed">
                  Add your MongoDB Atlas (or local MongoDB) connection string to{' '}
                  <code className="font-mono bg-white px-1 rounded">MONGODB_URI</code> in{' '}
                  <code className="font-mono bg-white px-1 rounded">server/.env</code> and restart
                  the backend server to enable Sign In &amp; Register.
                </p>
                <div className="pt-1 flex flex-wrap gap-2">
                  <Link
                    to="/demo/munnar"
                    className="rounded-full bg-forest-800 text-offwhite px-3.5 py-1.5 font-semibold hover:bg-forest-700 transition-colors"
                  >
                    Open Munnar Demo
                  </Link>
                  <Link
                    to="/create"
                    className="rounded-full bg-white border border-sand-300 text-forest-900 px-3.5 py-1.5 font-semibold hover:bg-sand-50 transition-colors"
                  >
                    Generate Preview Trip
                  </Link>
                </div>
              </div>
            )}

            {/* Mode tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-sand-100 border border-sand-200">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-full py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-forest-800 text-offwhite shadow-sm'
                    : 'text-forest-800 hover:text-forest-950'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`rounded-full py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-forest-800 text-offwhite shadow-sm'
                    : 'text-forest-800 hover:text-forest-950'
                }`}
              >
                Register
              </button>
            </div>

            {successMsg && (
              <div
                role="status"
                className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-900"
              >
                {successMsg}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
                    Full Name
                  </span>
                  <div className="flex items-center gap-2.5 rounded-2xl bg-white border border-sand-200 px-4 py-3 focus-within:border-forest-700">
                    <User className="w-4 h-4 text-forest-700" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Nair"
                      className="w-full bg-transparent text-sm focus:outline-none"
                    />
                  </div>
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
                  Email Address
                </span>
                <div className="flex items-center gap-2.5 rounded-2xl bg-white border border-sand-200 px-4 py-3 focus-within:border-forest-700">
                  <Mail className="w-4 h-4 text-forest-700" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-forest-800">
                  Password
                </span>
                <div className="flex items-center gap-2.5 rounded-2xl bg-white border border-sand-200 px-4 py-3 focus-within:border-forest-700">
                  <Lock className="w-4 h-4 text-forest-700" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full bg-transparent text-sm focus:outline-none"
                  />
                </div>
              </label>

              <motion.button
                type="submit"
                disabled={submitting}
                whileTap={{ scale: 0.98 }}
                className="w-full rounded-full bg-forest-800 hover:bg-forest-700 disabled:opacity-60 text-offwhite py-3.5 text-sm font-semibold shadow-md transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In to Dashboard'
                  : 'Create Account'}
              </motion.button>
            </form>

            <div className="pt-4 border-t border-sand-200 space-y-3">
              <p className="text-xs text-center text-forest-800/70">
                Want to try the live map, route optimizer &amp; AI planner immediately?
              </p>
              <Link
                to="/demo/munnar"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-forest-800/25 bg-white hover:bg-sand-100 text-forest-900 py-3 text-sm font-semibold transition-colors"
              >
                <Compass className="w-4 h-4 text-forest-700" />
                Open Interactive Munnar 3-Day Demo
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
