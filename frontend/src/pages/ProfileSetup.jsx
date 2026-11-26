import { useState } from 'react';
import { api } from '../api/client';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

const COURSES = [
  'Computer Science',
  'Information Technology',
  'Electronics',
  'Mechanical',
  'Civil',
  'Electrical',
  'Data Science',
  'Business / MBA',
  'Other',
];

export default function ProfileSetup() {
  const { user, saveProfile, logout } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    dob: '',
    course: '',
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Please upload your resume (PDF, DOCX, or TXT).');
      return;
    }
    setLoading(true);
    try {
      await api.uploadResume(user.userId, file);
      saveProfile({
        name: form.name,
        dob: form.dob,
        course: form.course,
        resumeName: file.name,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-svh flex items-center justify-center px-6 py-12 bg-gray-50">
      <div className="w-full max-w-lg rounded-xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Complete your profile</h1>
        <p className="mt-2 text-sm text-gray-600">
          The dashboard unlocks after we have your details and a resume on file.
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Alert>{error}</Alert>
          <Field
            id="name"
            label="Name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Field
            id="dob"
            label="Date of birth"
            type="date"
            value={form.dob}
            onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
          />
          <label className="block space-y-1.5" htmlFor="course">
            <span className="text-sm font-medium text-gray-700">Course</span>
            <select
              id="course"
              required
              value={form.course}
              onChange={(e) => setForm((p) => ({ ...p, course: e.target.value }))}
              className="w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-[15px] text-gray-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
            >
              <option value="">Select a course</option>
              {COURSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <Field
            id="resume"
            label="Resume"
            type="file"
            accept=".pdf,.docx,.txt,application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <Button className="w-full" loading={loading}>
            Save and continue
          </Button>
          <button
            type="button"
            onClick={logout}
            className="w-full text-sm font-semibold text-gray-600 hover:text-gray-900"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
