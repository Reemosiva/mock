import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import Button from '../components/Button';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const data = await api.signup(form);
      setSuccess(data.message || 'Registered successfully');
      setTimeout(() => navigate('/login', { replace: true }), 1200);
    } catch (err) {
      const msg = err.message || '';
      if (/already/i.test(msg)) setError('Email already exists');
      else if (/required|invalid|check/i.test(msg)) setError(msg);
      else setError(msg || 'Please check your input.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create an account" subtitle="Four fields. Then you’re in.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert>{error}</Alert>
        <Alert type="success">{success}</Alert>
        <Field id="name" label="Name" value={form.name} onChange={update('name')} autoComplete="name" />
        <Field
          id="email"
          label="Email"
          type="email"
          value={form.email}
          onChange={update('email')}
          autoComplete="email"
        />
        <Field
          id="password"
          label="Password"
          type="password"
          value={form.password}
          onChange={update('password')}
          autoComplete="new-password"
        />
        <Field
          id="confirmPassword"
          label="Confirm password"
          type="password"
          value={form.confirmPassword}
          onChange={update('confirmPassword')}
          autoComplete="new-password"
        />
        <Button className="w-full" loading={loading}>
          Register
        </Button>
      </form>
      <p className="text-sm text-gray-600">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-orange-600 hover:text-orange-700">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
