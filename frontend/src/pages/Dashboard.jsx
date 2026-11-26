import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

function ScoreBadge({ score }) {
  if (score === null || score === undefined) return <span className="text-sm text-gray-400">—</span>;
  const n = Number(score);
  return (
    <span className="inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
      {n}
    </span>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chatError, setChatError] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatUrl, setChatUrl] = useState('');
  const [profile, setProfile] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    let isMounted = true;
    if (user?.userId) {
      api.getProfile(user.userId)
        .then((data) => {
          if (isMounted) {
            setProfile(data);
            setLoadingStats(false);
          }
        })
        .catch(() => {
          if (isMounted) setLoadingStats(false);
        });
    }
    return () => { isMounted = false; };
  }, [user?.userId]);

  const runAts = () => {
    navigate('/ats-result');
  };

  const startInterview = () => {
    navigate('/interview');
  };

  return (
    <div className="min-h-[80vh] max-w-6xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <header className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          Hello, {user?.name?.split(' ')[0]}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-600">
          Review your resume with the ATS checker or launch a mock interview session tailored to your profile.
        </p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'ATS Checks', value: profile?.atsCheckCount ?? 0 },
          { label: 'Last Score', value: profile?.lastAtsScore ?? '—', isScore: true },
          { label: 'Interviews', value: profile?.chatSessionCount ?? 0 },
          { label: 'Profile', value: profile?.name && profile?.course ? '100%' : '50%' }
        ].map((stat, i) => (
          <div key={i} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">{stat.label}</p>
            {loadingStats ? (
              <div className="h-8 w-16 animate-pulse rounded bg-gray-100" />
            ) : (
              <div className="flex items-center gap-3">
                <p className="text-3xl font-bold text-gray-900 tracking-tight">{stat.value}</p>
                {stat.isScore && stat.value !== '—' && <ScoreBadge score={stat.value} />}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Main Actions Column (2 cols on XL) */}
        <div className="xl:col-span-2 space-y-6">
          {/* ATS Checker Card */}
          <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600 mb-4">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">ATS Resume Checker</h2>
            <p className="text-gray-600 mb-6 max-w-lg text-sm leading-relaxed">
              Detailed analysis of grammar, profile strength, career readiness, and impact against your latest resume.
            </p>
            <button
              onClick={runAts}
              className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 shadow-sm"
            >
              Check Resume
            </button>
          </section>

          {/* Interview Card */}
          <section className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-800 mb-4">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                <line x1="9" y1="9" x2="9.01" y2="9" />
                <line x1="15" y1="9" x2="15.01" y2="9" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Mock Interview Session</h2>
            <p className="text-gray-600 mb-6 max-w-lg text-sm leading-relaxed">
              Start an interactive interview session with questions specifically tailored to your uploaded resume and course.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={startInterview}
                disabled={chatLoading}
                className="inline-flex items-center justify-center rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gray-800 disabled:opacity-50 shadow-sm"
              >
                {chatLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" /><path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75" /></svg>
                    Initializing...
                  </span>
                ) : 'Start Session'}
              </button>
            </div>
            
            {chatError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {chatError}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar Goal Column (1 col on XL) */}
        <div className="space-y-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 mb-1.5">Target Goal</h3>
            <p className="text-sm text-gray-600 mb-4 leading-relaxed">
              Aim for an ATS score above 85 for high recruitment readiness.
            </p>
            <div className="w-full bg-gray-100 rounded-full h-2 mb-2 overflow-hidden">
              <div
                className="bg-orange-500 h-2 rounded-full transition-all duration-700"
                style={{ width: `${Math.min(100, ((profile?.lastAtsScore || 0) / 85) * 100)}%` }}
              />
            </div>
            <p className="text-xs font-semibold text-orange-600 text-right">{profile?.lastAtsScore ?? 0} / 85</p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 mb-3">Guidelines</h3>
            <ul className="space-y-2.5">
              <li className="flex gap-2.5 text-sm text-gray-600 leading-relaxed">
                <span className="text-orange-500 font-bold">•</span>
                <span>Keep your course details and experience current in your profile.</span>
              </li>
              <li className="flex gap-2.5 text-sm text-gray-600 leading-relaxed">
                <span className="text-orange-500 font-bold">•</span>
                <span>Include quantifiable results in your projects for stronger ratings.</span>
              </li>
              <li className="flex gap-2.5 text-sm text-gray-600 leading-relaxed">
                <span className="text-orange-500 font-bold">•</span>
                <span>Practice mock interviews regularly to improve pacing and confidence.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
