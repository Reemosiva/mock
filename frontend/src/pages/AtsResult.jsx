import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import Alert from '../components/Alert';

function ScoreBar({ label, score, feedback }) {
  const pct = Math.max(0, Math.min(100, Number(score) || 0));
  
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-center gap-6">
        {/* Left Side: Score & Bar */}
        <div className="md:w-1/3 shrink-0">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-base font-bold text-gray-900">{label}</h3>
            <p className="text-2xl font-bold text-gray-900">
              {pct}<span className="text-sm font-normal text-gray-500">%</span>
            </p>
          </div>
          
          <div className="relative mt-3 h-2 w-full overflow-hidden rounded-full bg-gray-100">
            <div 
              className="absolute left-0 top-0 h-full rounded-full bg-orange-500 transition-all duration-700 ease-out"
              style={{ width: `${pct}%` }} 
            />
          </div>
        </div>

        {/* Right Side: Explanation */}
        <div className="md:w-2/3 md:border-l md:border-gray-200 md:pl-6">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">Feedback</h4>
          <p className="text-sm leading-relaxed text-gray-600">
            {feedback || "No specific feedback provided for this section."}
          </p>
        </div>
      </div>
    </div>
  );
}

function AnalyzingState() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh]">
      <div className="relative w-16 h-16 mb-6">
        <div className="absolute inset-0 rounded-full border-4 border-gray-200" />
        <div className="absolute inset-0 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className="w-6 h-6 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
      </div>
      
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Analyzing Resume</h2>
      <p className="text-gray-600 max-w-md text-center text-sm leading-relaxed">
        Evaluating your grammar, profile strength, career readiness, and overall impact...
      </p>
      
      <div className="w-48 h-1.5 bg-gray-100 rounded-full mt-6 overflow-hidden">
        <div className="h-full bg-orange-500 animate-pulse w-full rounded-full" />
      </div>
    </div>
  );
}

export default function AtsResult() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ats, setAts] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchAts = async () => {
      try {
        const result = await api.evaluateResume(user.userId);
        if (isMounted) {
          setAts(result);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to analyze resume.');
          setLoading(false);
        }
      }
    };
    
    fetchAts();

    return () => {
      isMounted = false;
    };
  }, [user.userId]);

  if (loading) {
    return (
      <div className="px-4 py-8 max-w-4xl mx-auto h-full">
        <AnalyzingState />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-8 max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="text-sm font-semibold text-orange-600 hover:underline">&larr; Back</button>
        </div>
        <Alert>{error}</Alert>
      </div>
    );
  }

  if (!ats) return null;

  const averageScore = Math.round(
    (Number(ats.grammar_content_score) + 
     Number(ats.profile_strength_score) + 
     Number(ats.career_readiness_score) + 
     Number(ats.impact_score)) / 4
  ) || 0;

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/dashboard')} className="text-sm font-semibold text-orange-600 hover:underline">&larr; Back to Dashboard</button>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-8 flex items-center justify-between border-b border-gray-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Evaluation Result</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">Resume ATS Score</h2>
          </div>
          
          {/* Overall Score Badge */}
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
            <span className="text-2xl font-bold">
              {averageScore}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {ats.summary && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 sm:p-6">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-700">Summary</h4>
              <p className="text-sm leading-relaxed text-gray-600">
                {ats.summary}
              </p>  
            </div>
          )}
          <ScoreBar
            label="Grammar & Content"
            score={ats.grammar_content_score}
            feedback={ats.grammar_content_feedback}
          />
          <ScoreBar
            label="Profile Strength"
            score={ats.profile_strength_score}
            feedback={ats.profile_strength_feedback}
          />
          <ScoreBar
            label="Career Readiness"
            score={ats.career_readiness_score}
            feedback={ats.career_readiness_feedback}
          />
          <ScoreBar
            label="Impact"
            score={ats.impact_score}
            feedback={ats.impact_feedback}
          />
        </div>
      </div>
    </div>
  );
}
