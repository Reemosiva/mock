import { createContext, useContext, useMemo, useState } from 'react';

const SESSION_KEY = 'mock_session';
const profileKey = (userId) => `mock_profile_${userId}`;

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

function readProfile(userId) {
  if (!userId) return null;
  try {
    return JSON.parse(localStorage.getItem(profileKey(userId)) || 'null');
  } catch {
    return null;
  }
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readSession());
  const [profile, setProfile] = useState(() => readProfile(readSession()?.userId));

  const login = (session) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setUser(session);
    setProfile(readProfile(session.userId));
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setProfile(null);
  };

  const saveProfile = (next) => {
    if (!user?.userId) return;
    const merged = { ...profile, ...next, complete: true };
    localStorage.setItem(profileKey(user.userId), JSON.stringify(merged));
    setProfile(merged);
    if (next.name && next.name !== user.name) {
      const updated = { ...user, name: next.name };
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
      setUser(updated);
    }
  };

  const value = useMemo(
    () => ({
      user,
      profile,
      isAuthenticated: Boolean(user?.userId),
      isProfileComplete: Boolean(profile?.complete),
      login,
      logout,
      saveProfile,
    }),
    [user, profile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
