import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import Button from '../components/Button';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';

export default function ForgotPassword() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  const sendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.forgotPassword(email);
      setInfo(data.message || 'OTP sent successfully');
      setStep(2);
    } catch (err) {
      setError(
        err.message === 'Email not found'
          ? 'No account found with this email, please register.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const checkOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.verifyOtp(email, otp);
      setInfo('OTP verified. Set a new password.');
      setStep(3);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const data = await api.resetPassword({
        email,
        newPassword,
        confirmNewPassword,
      });
      setSuccess(data.message || 'Password updated successfully');
      setTimeout(() => navigate('/login', { replace: true }), 1400);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      subtitle="We’ll email an OTP, then you can choose a new password."
    >
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <Alert type="info">{info && !success ? info : ''}</Alert>
        <Alert type="success">{success}</Alert>

        {step === 1 && (
          <form onSubmit={sendOtp} className="space-y-4">
            <Field
              id="email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Button className="w-full" loading={loading}>
              Send OTP
            </Button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={checkOtp} className="space-y-4">
            <Field
              id="otp"
              label="OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit code"
            />
            <Button className="w-full" loading={loading}>
              Verify OTP
            </Button>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={savePassword} className="space-y-4">
            <Field
              id="newPassword"
              label="New password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
            <Field
              id="confirmNewPassword"
              label="Confirm new password"
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              autoComplete="new-password"
            />
            <Button className="w-full" loading={loading}>
              Update password
            </Button>
          </form>
        )}
      </div>
      <p className="text-sm text-gray-600">
        Remembered it?{' '}
        <Link to="/login" className="font-semibold text-orange-600 hover:text-orange-700">
          Back to login
        </Link>
      </p>
    </AuthLayout>
  );
}
