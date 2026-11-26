import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

/* ─── helpers ─────────────────────────────────────────────── */
function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatDob(value) {
  if (!value) return '—';
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

function initials(name) {
  if (!name) return '?';
  return name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function ScoreBadge({ score }) {
  if (score === null || score === undefined) return <span className="text-sm text-gray-400">—</span>;
  const n = Number(score);
  return (
    <span className="inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
      {n}/100
    </span>
  );
}

function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded bg-gray-100 ${className}`} />;
}

/* ─── resume text modal ───────────────────────────────────── */
function ResumeModal({ text, filename, onClose }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <p className="font-bold text-gray-900 truncate">{filename || 'Resume'}</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
            aria-label="Close"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <pre className="overflow-auto p-6 text-sm leading-relaxed whitespace-pre-wrap font-sans text-gray-700">
          {text}
        </pre>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, profile: localProfile, saveProfile } = useAuth();
  const userId = user?.userId;

  // ── server data
  const [serverProfile, setServerProfile] = useState(null);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // ── edit form
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', dob: '', course: '' });
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // ── resume actions
  const [resumeText, setResumeText] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const fileInputRef = useRef(null);

  /* fetch profile + resume */
  const fetchData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setFetchError('');
    try {
      const [prof, res] = await Promise.allSettled([
        api.getProfile(userId),
        api.getResume(userId),
      ]);
      if (prof.status === 'fulfilled') {
        setServerProfile(prof.value);
        setForm({
          name: prof.value.name || '',
          dob: prof.value.dob || '',
          course: prof.value.course || '',
        });
      } else {
        setFetchError(prof.reason?.message || 'Failed to load profile.');
      }
      if (res.status === 'fulfilled') {
        setResume(res.value);
        setResumeText(res.value.text || null);
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* save profile */
  const onSave = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');
    setSaveLoading(true);
    try {
      await api.updateProfile(userId, { name: form.name, dob: form.dob, course: form.course });
      saveProfile({ name: form.name, dob: form.dob, course: form.course });
      setServerProfile((p) => ({ ...p, name: form.name, dob: form.dob, course: form.course }));
      setSaveSuccess('Profile saved successfully.');
      setEditing(false);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaveLoading(false);
    }
  };

  /* re-upload resume */
  const onReupload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploadSuccess('');
    setUploadLoading(true);
    try {
      await api.uploadResume(userId, file);
      setUploadSuccess('Resume updated successfully.');
      saveProfile({ resumeName: file.name });
      await fetchData();
    } catch (err) {
      setUploadError(err.message || 'Upload failed. Please try again.');
    } finally {
      setUploadLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const displayName = serverProfile?.name || localProfile?.name || user?.name;
  const displayEmail = serverProfile?.email || user?.email;
  const displayDob = serverProfile?.dob || localProfile?.dob;
  const displayCourse = serverProfile?.course || localProfile?.course;
  const displayRegistered = serverProfile?.registeredAt;
  const atsCount = serverProfile?.atsCheckCount ?? 0;
  const lastScore = serverProfile?.lastAtsScore ?? null;
  const chatCount = serverProfile?.chatSessionCount ?? 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {showModal && resumeText && (
        <ResumeModal
          text={resumeText}
          filename={resume?.filename}
          onClose={() => setShowModal(false)}
        />
      )}

      {/* ── Section 1: Hero header ────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
        {/* Avatar */}
        <div className="relative shrink-0 w-20 h-20 rounded-full bg-orange-500 text-white flex items-center justify-center text-2xl font-bold select-none shadow-sm">
          {loading ? <Skeleton className="absolute inset-0 rounded-full" /> : initials(displayName)}
        </div>

        {/* Name + meta */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <>
              <Skeleton className="h-7 w-48 mb-2" />
              <Skeleton className="h-4 w-32" />
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 truncate">{displayName || '—'}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                <span className="text-sm text-gray-500 truncate">{displayEmail}</span>
                {displayCourse && (
                  <>
                    <span className="text-gray-300">·</span>
                    <span className="inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                      {displayCourse}
                    </span>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Edit toggle */}
        {!editing && !loading && (
          <button
            type="button"
            onClick={() => {
              setSaveError('');
              setSaveSuccess('');
              setEditing(true);
            }}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Edit Profile
          </button>
        )}
      </div>

      {fetchError && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{fetchError}</div>}
      {saveSuccess && !editing && <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">{saveSuccess}</div>}

      {/* ── Section 2: Details card ───────────────────────────── */}
      {editing ? (
        <form
          onSubmit={onSave}
          className="rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-6">Edit Profile Details</p>
          <div className="grid sm:grid-cols-2 gap-5 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="prof-name">Full name</label>
              <input
                id="prof-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-900 outline-none transition focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="prof-dob">Date of birth</label>
              <input
                id="prof-dob"
                type="date"
                value={form.dob}
                onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-900 outline-none transition focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5" htmlFor="prof-course">Course / Programme</label>
              <input
                id="prof-course"
                type="text"
                value={form.course}
                onChange={(e) => setForm((p) => ({ ...p, course: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-900 outline-none transition focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
              />
            </div>
          </div>
          {saveError && <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{saveError}</div>}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saveLoading}
              className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
            >
              {saveLoading ? 'Saving...' : 'Save Changes'}
            </button>
            <button
              type="button"
              onClick={() => { setEditing(false); setSaveError(''); }}
              className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="px-6 sm:px-8 py-4 border-b border-gray-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Details</p>
          </div>
          <dl className="divide-y divide-gray-100">
            {[
              ['Email', displayEmail || '—'],
              ['Date of birth', formatDob(displayDob)],
              ['Course / Programme', displayCourse || '—'],
              ['Member since', formatDate(displayRegistered)],
            ].map(([label, value]) => (
              <div key={label} className="grid grid-cols-[180px_1fr] gap-4 px-6 sm:px-8 py-4">
                <dt className="text-sm font-medium text-gray-500 self-center">{label}</dt>
                <dd className="font-semibold text-gray-900">
                  {loading ? <Skeleton className="h-5 w-40" /> : value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {/* ── Section 3: Resume card ────────────────────────────── */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="px-6 sm:px-8 py-4 border-b border-gray-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Resume Document</p>
        </div>

        <div className="px-6 sm:px-8 pt-4">
          {uploadError && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{uploadError}</div>}
          {uploadSuccess && <div className="mb-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700">{uploadSuccess}</div>}
        </div>

        {loading ? (
          <div className="px-6 sm:px-8 pb-6 space-y-3">
            <Skeleton className="h-6 w-64" />
            <Skeleton className="h-4 w-40" />
          </div>
        ) : resume ? (
          <div className="px-6 sm:px-8 pb-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-base text-gray-900 truncate">{resume.filename}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Uploaded {formatDate(resume.uploadedAt)}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {resumeText && (
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  View Details
                </button>
              )}
              {resume.hasFile && (
                <a
                  href={`/api/v1/download-resume/${userId}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  Download
                </a>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
              >
                {uploadLoading ? 'Uploading…' : (
                  <>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    Re-upload
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt,application/pdf"
                className="hidden"
                onChange={onReupload}
              />
            </div>
          </div>
        ) : (
          <div className="px-6 sm:px-8 pb-6">
            <p className="text-sm text-gray-600 mb-4">No resume uploaded yet. Add a resume to unlock ATS analysis and mock interviews.</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-orange-600 disabled:opacity-50"
            >
              {uploadLoading ? 'Uploading…' : 'Upload Resume'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,application/pdf"
              className="hidden"
              onChange={onReupload}
            />
          </div>
        )}
      </div>

      {/* ── Section 4: Activity stats ─────────────────────────── */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden mb-10">
        <div className="px-6 sm:px-8 py-4 border-b border-gray-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Activity Overview</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
          {[
            {
              label: 'ATS Checks Run',
              value: loading ? null : atsCount,
              display: loading ? <Skeleton className="h-9 w-12" /> : (
                <p className="text-3xl font-bold text-gray-900 tracking-tight">{atsCount}</p>
              ),
            },
            {
              label: 'Last ATS Score',
              value: loading ? null : lastScore,
              display: loading ? <Skeleton className="h-9 w-24" /> : (
                <div className="flex items-center gap-3">
                  <p className="text-3xl font-bold text-gray-900 tracking-tight">{lastScore ?? '—'}</p>
                  {lastScore !== null && <ScoreBadge score={lastScore} />}
                </div>
              ),
            },
            {
              label: 'Interview Sessions',
              value: loading ? null : chatCount,
              display: loading ? <Skeleton className="h-9 w-12" /> : (
                <p className="text-3xl font-bold text-gray-900 tracking-tight">{chatCount}</p>
              ),
            },
          ].map(({ label, display }) => (
            <div key={label} className="px-6 sm:px-8 py-5">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">{label}</p>
              {display}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
