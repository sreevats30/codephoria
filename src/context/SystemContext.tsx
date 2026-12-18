import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  BroadcastState,
  LivePeerCursor,
  VisualTheme,
  WsIncomingMessage,
} from '../../shared/types';
import { api } from '../lib/api';
import { audioEngine } from '../lib/audio';

interface SystemContextValue {
  theme: VisualTheme;
  setTheme: (next: VisualTheme) => void;
  rootUnlocked: boolean;
  unlockRoot: (flag: string, handle?: string, tagline?: string) => Promise<{ ok: boolean; message: string }>;
  audioEnabled: boolean;
  toggleAudio: (force?: boolean) => void;
  presenceVisible: boolean;
  togglePresence: (force?: boolean) => void;
  terminalOpen: boolean;
  setTerminalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  nodeId: string;
  wsConnected: boolean;
  connectedCount: number;
  peers: LivePeerCursor[];
  broadcast: BroadcastState | null;
  dismissedBroadcastId: string | null;
  dismissBroadcast: () => void;
  reducedMotion: boolean;
}

const SystemContext = createContext<SystemContextValue | null>(null);

export function SystemProvider({ children }: { children: React.ReactNode }) {
  const [rootUnlocked, setRootUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('cph_root_unlocked') === 'true';
  });

  const [theme, setThemeState] = useState<VisualTheme>(() => {
    if (typeof window === 'undefined') return 'default';
    const saved = window.localStorage.getItem('cph_theme') as VisualTheme | null;
    if (saved === 'root' && window.localStorage.getItem('cph_root_unlocked') !== 'true') {
      return 'default';
    }
    return saved || 'default';
  });

  const [audioEnabled, setAudioEnabled] = useState<boolean>(() => audioEngine.isEnabled());
  const [presenceVisible, setPresenceVisible] = useState<boolean>(true);
  const [terminalOpen, setTerminalOpen] = useState<boolean>(false);
  const [nodeId, setNodeId] = useState<string>('LOCAL-01');
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [connectedCount, setConnectedCount] = useState<number>(1);
  const [peers, setPeers] = useState<LivePeerCursor[]>([]);
  const [broadcast, setBroadcast] = useState<BroadcastState | null>(null);
  const [dismissedBroadcastId, setDismissedBroadcastId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('cph_theme', theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    console.info(
      '%c[CODEPHORIA // SYS_TRACE_02]',
      'color: #22D3EE; font-weight: bold; font-family: monospace;',
      'Cipher fragment 02/03 (Base64): X3N5c18=  |  Inspect /api/telemetry/handshake response headers + <meta name="cph-key-fragment"> and run `sudo unlock <flag>` in [Cmd+K / ~] Shell.'
    );

    api
      .handshake()
      .then((res) => {
        setConnectedCount((prev) => Math.max(prev, res.connectedNodes));
        if (res.broadcast) setBroadcast(res.broadcast);
      })
      .catch(() => {});
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K or ` or ~ toggles command shell, Escape closes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        audioEngine.playClick();
        setTerminalOpen((prev) => !prev);
        return;
      }

      if (e.key === '`' || e.key === '~') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
          if (!terminalOpen) return;
        }
        e.preventDefault();
        audioEngine.playClick();
        setTerminalOpen((prev) => !prev);
      } else if (e.key === 'Escape' && terminalOpen) {
        setTerminalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [terminalOpen]);

  // Real-time local WebSocket connection for live online count & event announcements
  useEffect(() => {
    let closedByUnmount = false;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;
    let attempt = 0;

    const connect = () => {
      if (closedByUnmount) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const route = encodeURIComponent(window.location.pathname);
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live?route=${route}`);
      wsRef.current = ws;

      ws.onopen = () => {
        attempt = 0;
        setWsConnected(true);
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 25000);
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data) as WsIncomingMessage;
          if (msg.type === 'welcome') {
            setNodeId(msg.nodeId);
            setConnectedCount(msg.connectedCount);
            setPeers(msg.peers);
            if (msg.broadcast) setBroadcast(msg.broadcast);
          } else if (msg.type === 'presence_update') {
            setConnectedCount(msg.connectedCount);
            setPeers(msg.peers);
          } else if (msg.type === 'peer_left') {
            setConnectedCount(msg.connectedCount);
            setPeers((prev) => prev.filter((p) => p.nodeId !== msg.nodeId));
          } else if (msg.type === 'broadcast') {
            setBroadcast(msg.broadcast);
            setDismissedBroadcastId(null);
            if (msg.broadcast) {
              audioEngine.playAlertSweep();
            }
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (pingTimer) clearInterval(pingTimer);
        if (!closedByUnmount) {
          const delay = Math.min(8000, 900 * Math.pow(1.6, attempt));
          attempt += 1;
          reconnectTimer = window.setTimeout(connect, delay);
        }
      };
    };

    connect();

    return () => {
      closedByUnmount = true;
      if (pingTimer) clearInterval(pingTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  const setTheme = useCallback(
    (next: VisualTheme) => {
      if (next === 'root' && !rootUnlocked) return;
      setThemeState(next);
    },
    [rootUnlocked]
  );

  const toggleAudio = useCallback((force?: boolean) => {
    setAudioEnabled((prev) => {
      const next = typeof force === 'boolean' ? force : !prev;
      audioEngine.setEnabled(next);
      return next;
    });
  }, []);

  const togglePresence = useCallback((force?: boolean) => {
    audioEngine.playClick();
    setPresenceVisible((prev) => (typeof force === 'boolean' ? force : !prev));
  }, []);

  const unlockRoot = useCallback(async (flag: string, handle?: string, tagline?: string) => {
    try {
      const res = await api.verifyChallenge({ flag, handle, tagline });
      if (res.unlocked) {
        setRootUnlocked(true);
        window.localStorage.setItem('cph_root_unlocked', 'true');
        setThemeState('root');
        audioEngine.playCipherLock();
      }
      return { ok: res.unlocked, message: res.message };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Verification failed',
      };
    }
  }, []);

  const dismissBroadcast = useCallback(() => {
    if (broadcast) setDismissedBroadcastId(broadcast.id);
  }, [broadcast]);

  return (
    <SystemContext.Provider
      value={{
        theme,
        setTheme,
        rootUnlocked,
        unlockRoot,
        audioEnabled,
        toggleAudio,
        presenceVisible,
        togglePresence,
        terminalOpen,
        setTerminalOpen,
        nodeId,
        wsConnected,
        connectedCount,
        peers,
        broadcast,
        dismissedBroadcastId,
        dismissBroadcast,
        reducedMotion,
      }}
    >
      {children}
    </SystemContext.Provider>
  );
}

export function useSystem() {
  const ctx = useContext(SystemContext);
  if (!ctx) {
    throw new Error('useSystem must be used inside SystemProvider');
  }
  return ctx;
}
