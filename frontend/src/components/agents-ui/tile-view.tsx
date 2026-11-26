import React, { useMemo } from 'react';
import {
  useLocalParticipant,
  useTracks,
  useVoiceAssistant,
  VideoTrack,
  type TrackReference,
} from '@livekit/components-react';
import { Track } from 'livekit-client';
import { AnimatePresence, motion, type MotionProps } from 'motion/react';
import { type AudioVisualizerConfig } from './agent-session-block';

import { cn } from '/lib/utils';
import { AudioVisualizer } from './audio-visualizer';

const ANIMATION_TRANSITION: MotionProps['transition'] = {
  type: 'spring',
  stiffness: 675,
  damping: 75,
  mass: 1,
};

const tileViewClassNames = {
  // GRID
  // 2 Columns x 3 Rows
  grid: [
    'h-full w-full',
    'grid gap-x-4 place-content-center',
    'grid-cols-[1fr_1fr] grid-rows-[auto_1fr_auto]',
  ],
  // Agent
  // chatOpen: true,
  // hasSecondTile: true
  // layout: Column 1 / Row 1
  // align: x-end y-center
  agentChatOpenWithSecondTile: ['col-start-1 row-start-1', 'self-start justify-self-end z-40'],
  // Agent
  // chatOpen: true,
  // hasSecondTile: false
  // layout: Column 1 / Row 1 / Column-Span 2
  // align: x-center y-center
  agentChatOpenWithoutSecondTile: ['col-start-1 row-start-1', 'col-span-2', 'place-content-center z-40'],
  // Agent
  // chatOpen: false
  // layout: Column 1 / Row 1 / Column-Span 2 / Row-Span 3
  // align: x-center y-center
  agentChatClosed: ['col-start-1 row-start-1', 'col-span-2 row-span-3', 'place-content-center'],
  // Second tile
  // chatOpen: true,
  // hasSecondTile: true
  // layout: Column 2 / Row 1
  // align: x-start y-center
  secondTileChatOpen: ['col-start-2 row-start-1', 'self-start justify-self-start z-40'],
  // Second tile
  // chatOpen: false,
  // hasSecondTile: false
  // layout: Column 2 / Row 2
  // align: x-end y-end
  secondTileChatClosed: ['col-start-2 row-start-3', 'place-content-end z-40'],
};

function useLocalTrackRef(source: Track.Source) {
  const { localParticipant } = useLocalParticipant();
  const publication = localParticipant.getTrackPublication(source);
  const trackRef = useMemo<TrackReference | undefined>(
    () => (publication ? { source, participant: localParticipant, publication } : undefined),
    [source, publication, localParticipant],
  );
  return trackRef;
}

interface TileLayoutProps {
  themeMode?: 'dark' | 'light';
  isChatOpen: boolean;
  audioVisualizer?: AudioVisualizerConfig;
}

export function TileLayout({ themeMode, isChatOpen, audioVisualizer }: TileLayoutProps) {
  const { videoTrack: agentVideoTrack } = useVoiceAssistant();
  const [screenShareTrack] = useTracks([Track.Source.ScreenShare]);
  const cameraTrack: TrackReference | undefined = useLocalTrackRef(Track.Source.Camera);

  const isCameraEnabled = cameraTrack && !cameraTrack.publication.isMuted;
  const isScreenShareEnabled = screenShareTrack && !screenShareTrack.publication.isMuted;
  const hasSecondTile = isCameraEnabled || isScreenShareEnabled;

  const animationDelay = isChatOpen ? 0 : 0.15;
  const isAvatar = agentVideoTrack !== undefined;

  // NOTE: Do NOT read agentVideoTrack.publication.dimensions here.
  // Those values start at 0×0 and update as the WebRTC stream negotiates
  // resolution, which triggers a chain of React re-renders that causes the
  // avatar container to shrink/expand uncontrollably. Instead we let CSS
  // (object-cover inside a fixed-ratio container) handle the sizing so the
  // layout is stable from the moment the track appears.

  const { type: audioVisualizerType = 'bar', ...audioVisualizerConfig } = audioVisualizer ?? {};

  return (
    <div className="pointer-events-none absolute inset-x-0 top-6 bottom-24 z-20 @md/agent-session-block:top-8 @md/agent-session-block:bottom-36">
      <div className="relative mx-auto h-full max-w-6xl px-4 @md/agent-session-block:px-6">
        <div className={cn(tileViewClassNames.grid)}>
          {/* Agent */}
          <div
            className={cn([
              'grid',
              !isChatOpen && tileViewClassNames.agentChatClosed,
              isChatOpen && hasSecondTile && tileViewClassNames.agentChatOpenWithSecondTile,
              isChatOpen && !hasSecondTile && tileViewClassNames.agentChatOpenWithoutSecondTile,
            ])}
          >
            <AnimatePresence mode="popLayout">
              {!isAvatar && (
                // Audio Agent
                <motion.div
                  key="agent"
                  layoutId="agent"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{
                    ...ANIMATION_TRANSITION,
                    delay: animationDelay,
                  }}
                  className={cn(
                    'relative aspect-square transition-all duration-300',
                    isChatOpen ? 'h-[100px]' : 'h-[180px] sm:h-[220px]',
                  )}
                >
                  <AudioVisualizer
                    key="audio-visualizer"
                    initial={{ scale: 1 }}
                    animate={{ scale: isChatOpen ? 0.6 : 1 }}
                    transition={{
                      ...ANIMATION_TRANSITION,
                      delay: animationDelay,
                    }}
                    type={audioVisualizerType}
                    config={audioVisualizerConfig}
                    themeMode={themeMode}
                    isChatOpen={isChatOpen}
                    className={cn(
                      'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
                      'bg-zinc-900/90 rounded-[50px] border border-orange-500/30 shadow-[0_0_40px_rgba(249,115,22,0.25)] transition-all',
                      isChatOpen && 'border-input shadow-2xl/10 delay-200',
                    )}
                    style={{ color: audioVisualizer?.color }}
                  />
                </motion.div>
              )}

              {isAvatar && (
                // Avatar Agent — container is locked to a FIXED aspect ratio and
                // max-height so the box never changes size as WebRTC negotiates
                // track dimensions. VideoTrack gets no explicit width/height props;
                // object-cover fills the stable container without causing reflows.
                <motion.div
                  key="avatar"
                  layoutId="avatar"
                  initial={{
                    opacity: 0,
                    maskImage:
                      'radial-gradient(circle, rgba(0, 0, 0, 1) 0, rgba(0, 0, 0, 1) 20px, transparent 20px)',
                    filter: 'blur(20px)',
                  }}
                  animate={{
                    opacity: 1,
                    maskImage:
                      'radial-gradient(circle, rgba(0, 0, 0, 1) 0, rgba(0, 0, 0, 1) 800px, transparent 800px)',
                    filter: 'blur(0px)',
                    borderRadius: isChatOpen ? 16 : 24,
                  }}
                  transition={{
                    ...ANIMATION_TRANSITION,
                    delay: animationDelay,
                    opacity: { duration: 0.4, ease: 'easeIn' },
                    maskImage: { duration: 1 },
                    filter: { duration: 1 },
                  }}
                  style={{
                    // isolate compositing layer — prevents sibling layout reflows
                    // caused by the GPU-accelerated mask/blur animations above
                    willChange: 'filter, opacity',
                    contain: 'layout style',
                  }}
                  className={cn(
                    'overflow-hidden bg-zinc-950/80 drop-shadow-[0_20px_60px_rgba(0,0,0,0.9)] border border-white/15 ring-1 ring-white/10 shadow-[0_0_60px_rgba(249,115,22,0.2)] transition-all duration-300',
                    // ── Chat closed: full prominent widescreen avatar, cinematic scale ──
                    !isChatOpen && 'w-full max-w-[1020px] xl:max-w-[1120px] aspect-video max-h-[76vh] mx-auto rounded-3xl',
                    // ── Chat open: compact widescreen video tile pinned neatly ──
                    isChatOpen && 'w-[220px] sm:w-[260px] aspect-video rounded-2xl flex-none border-orange-500/30 shadow-[0_8px_30px_rgba(0,0,0,0.7)]',
                  )}
                >
                  <VideoTrack
                    trackRef={agentVideoTrack}
                    className="pointer-events-auto h-full w-full object-cover"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div
            className={cn([
              'grid',
              isChatOpen && tileViewClassNames.secondTileChatOpen,
              !isChatOpen && tileViewClassNames.secondTileChatClosed,
            ])}
          >
            {/* Camera & Screen Share */}
            <AnimatePresence>
              {((cameraTrack && isCameraEnabled) || (screenShareTrack && isScreenShareEnabled)) && (
                <motion.div
                  key="camera"
                  layout="position"
                  layoutId="camera"
                  initial={{
                    opacity: 0,
                    scale: 0,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0,
                  }}
                  transition={{
                    ...ANIMATION_TRANSITION,
                    delay: animationDelay,
                  }}
                  className={cn(
                    'aspect-video rounded-2xl overflow-hidden border border-orange-500/30 shadow-[0_12px_36px_rgba(0,0,0,0.7)] bg-zinc-950/90 ring-1 ring-white/10 transition-all duration-300',
                    isChatOpen ? 'w-[180px] sm:w-[220px]' : 'w-[200px] sm:w-[240px]',
                  )}
                >
                  <VideoTrack
                    trackRef={cameraTrack || screenShareTrack}
                    className="pointer-events-auto w-full h-full object-cover"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
