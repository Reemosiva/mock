import React, { Component } from 'react';
import { useNavigate } from 'react-router-dom';
import AvatarUI from '../../avatar ui';
import { AlertCircle } from 'lucide-react';

class SessionErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('InterviewSession Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-950 text-white gap-6 p-6">
          <div className="flex items-center gap-2 text-red-400 text-lg font-semibold text-center">
            <AlertCircle className="h-6 w-6 shrink-0" />
            <span>Something went wrong while launching the session.</span>
          </div>
          <p className="text-sm text-gray-400 max-w-md text-center">
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="rounded-xl bg-orange-600 px-6 py-2.5 text-sm font-semibold hover:bg-orange-500 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => { window.location.href = '/dashboard'; }}
              className="rounded-xl bg-gray-800 px-6 py-2.5 text-sm font-semibold hover:bg-gray-700 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function InterviewSession() {
  const navigate = useNavigate();
  return (
    <SessionErrorBoundary>
      <AvatarUI onExit={() => navigate('/dashboard')} />
    </SessionErrorBoundary>
  );
}
