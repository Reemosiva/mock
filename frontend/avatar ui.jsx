import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSession } from '@livekit/components-react';
import { TokenSource } from 'livekit-client';
import { useAuth } from './src/context/AuthContext';
import { api } from './src/api/client';
import { AgentSessionProvider } from './src/components/agents-ui/agent-session-provider';
import { AgentSessionView_01 } from './src/components/agents-ui/agent-session-block';
import { Loader2, AlertCircle } from 'lucide-react';

const LIV_AVATAR_IMG = 'https://lab.anam.ai/persona_thumbnails/liv_home.png';

// ── Loading / Error splash ────────────────────────────────────────────────────
function LoadingScreen({ status, error, onRetry }) {
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-gray-950 text-white gap-6">
      <div className="relative">
        <img
          src={LIV_AVATAR_IMG}
          alt="Liv"
          className="h-28 w-28 rounded-full object-cover border-2 border-orange-500/50 shadow-[0_0_40px_rgba(249,115,22,0.3)]"
        />
        {!error && (
          <div className="absolute -inset-2 rounded-full border border-orange-500/20 animate-ping [animation-duration:2s]" />
        )}
      </div>

      {error ? (
        <>
          <div className="flex items-center gap-2 text-red-400 text-sm font-semibold">
            <AlertCircle className="h-5 w-5" />
            {error}
          </div>
          <button
            onClick={onRetry}
            className="rounded-xl bg-orange-600 px-6 py-2.5 text-sm font-semibold hover:bg-orange-500 transition-colors"
          >
            Retry
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 text-orange-400 text-sm font-medium">
            <Loader2 className="h-4 w-4 animate-spin" />
            {status}
          </div>
          <p className="text-xs text-gray-500">Setting up your interview room…</p>
        </>
      )}
    </div>
  );
}

// ── Inner session wrapper — calls session.start() once credentials are ready ──
function LiveKitSession({ credentials, onExit }) {
  const tokenSource = useMemo(
    () =>
      TokenSource.literal({
        serverUrl: credentials.serverUrl,
        participantToken: credentials.participantToken,
      }),
    [credentials.serverUrl, credentials.participantToken]
  );

  const session = useSession(tokenSource);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const [started, setStarted] = useState(false);
  const [connError, setConnError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    sessionRef.current
      .start({
        tracks: {
          microphone: { enabled: true, publishOptions: { preConnectBuffer: true } },
          camera: { enabled: true },
        },
      })
      .then(async () => {
        if (!cancelled) {
          setStarted(true);
          try {
            await sessionRef.current?.room?.localParticipant?.setMicrophoneEnabled(true);
            await sessionRef.current?.room?.localParticipant?.setCameraEnabled(true);
          } catch (mediaErr) {
            console.warn('[session] Initial media device warning:', mediaErr);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setConnError(err?.message || 'Could not connect to the room.');
      });
    return () => {
      cancelled = true;
      void sessionRef.current.end();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (connError) {
    return (
      <LoadingScreen
        status=""
        error={connError}
        onRetry={() => window.location.reload()}
      />
    );
  }

  if (!started) {
    return <LoadingScreen status="Joining interview room…" error={null} onRetry={() => {}} />;
  }

  return (
    <div className="dark h-screen w-screen bg-radial-[at_50%_0%] from-slate-900/60 via-zinc-950 to-black text-slate-100 overflow-hidden">
      <AgentSessionProvider session={session}>
        {/* AgentSessionView_01 renders: avatar video (Anam), audio visualiser,
            mic / camera / screen-share / chat / end-call controls — all built-in */}
        <AgentSessionView_01
          themeMode="dark"
          preConnectMessage="Liv is warming up… speak when ready."
          isPreConnectBufferEnabled={true}
          controls={{
            leave: true,
            microphone: true,
            camera: true,
            screenShare: true,
            chat: true,
          }}
          audioVisualizer={{ type: 'bar', size: 'md' }}
          allowTextInput={true}
          onDisconnect={() => {
            if (onExit) onExit();
            else window.location.href = '/dashboard';
          }}
          className="h-full w-full"
        />
      </AgentSessionProvider>
    </div>
  );
}

// ── Root exported component ───────────────────────────────────────────────────
export default function AvatarUI({ onExit }) {
  const { user } = useAuth();
  const [credentials, setCredentials] = useState(null);
  const [status, setStatus] = useState('Requesting session…');
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!user?.userId) {
      setError('Not authenticated. Please sign in.');
      return;
    }
    let cancelled = false;
    setError(null);
    setCredentials(null);
    setStatus('Starting interview session…');

    api.createChatSession(user.userId)
      .then((data) => {
        if (cancelled) return;
        const serverUrl = data.serverUrl;
        const participantToken = data.participantToken || data.token;
        if (!serverUrl || !participantToken) {
          throw new Error('Server did not return connection credentials.');
        }
        setCredentials({ serverUrl, participantToken });
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to start session. Please try again.');
      });

    return () => { cancelled = true; };
  }, [user?.userId, attempt]);

  if (error || !credentials) {
    return (
      <LoadingScreen
        status={status}
        error={error}
        onRetry={() => setAttempt((a) => a + 1)}
      />
    );
  }

  return <LiveKitSession credentials={credentials} onExit={onExit} />;
}
