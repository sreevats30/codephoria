import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Terminal as TerminalIcon, X, ArrowRight } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import { api } from '../../lib/api';
import { audioEngine } from '../../lib/audio';

interface TerminalLine {
  id: string;
  kind: 'input' | 'output' | 'accent' | 'error' | 'success';
  text: string;
}

const INITIAL_LINES: TerminalLine[] = [
  {
    id: 'init-1',
    kind: 'accent',
    text: 'Codephoria Interactive Shell — type `help` for commands or jump to a route.',
  },
  {
    id: 'init-2',
    kind: 'output',
    text: 'Press [Esc] or [Cmd/Ctrl+K] to close.',
  },
];

const QUICK_ROUTES = [
  { label: 'Overview', path: '/' },
  { label: 'Events', path: '/events' },
  { label: 'Team', path: '/team' },
  { label: 'Sudo Showdown', path: '/events/sudo-showdown' },
];

const QUICK_COMMANDS = ['help', 'ls events', 'cat team', 'inspect headers', 'cat /etc/hof'];

const COMMAND_LIST = [
  'help',
  'clear',
  'whoami',
  'status',
  'ls events',
  'cat team',
  'cat /etc/hof',
  'open /',
  'open /events',
  'open /events/sudo-showdown',
  'open /team',
  'inspect headers',
  'decode b64 ',
  'decode hex ',
  'sudo unlock ',
  'hof sign ',
  'theme default',
  'theme cryo',
  'theme root',
  'audio on',
  'audio off',
];

export function QuakeTerminal() {
  const navigate = useNavigate();
  const {
    terminalOpen,
    setTerminalOpen,
    nodeId,
    wsConnected,
    connectedCount,
    theme,
    setTheme,
    rootUnlocked,
    unlockRoot,
    audioEnabled,
    toggleAudio,
  } = useSystem();

  const [lines, setLines] = useState<TerminalLine[]>(INITIAL_LINES);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [solvedFlag, setSolvedFlag] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem('cph_solved_flag') || '';
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (terminalOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [terminalOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const appendLines = (newLines: Omit<TerminalLine, 'id'>[]) => {
    setLines((prev) => [
      ...prev.slice(-120),
      ...newLines.map((l) => ({
        ...l,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      })),
    ]);
  };

  const runCommand = async (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;

    audioEngine.playClick();
    setHistory((prev) => [cmd, ...prev.slice(0, 30)]);
    setHistoryIdx(-1);
    appendLines([{ kind: 'input', text: `$ ${cmd}` }]);

    const lower = cmd.toLowerCase();
    const parts = cmd.split(/\s+/);

    if (lower === 'clear') {
      setLines(INITIAL_LINES);
      return;
    }

    if (lower === 'help') {
      appendLines([
        { kind: 'accent', text: 'Navigation & Info' },
        { kind: 'output', text: '  ls events                 List active & upcoming events' },
        { kind: 'output', text: '  cat team                  Show collective maintainers' },
        { kind: 'output', text: '  open <path|slug>          Navigate to /, /events, /team, or event slug' },
        { kind: 'output', text: '  status / whoami           Show local session & theme state' },
        { kind: 'output', text: '  theme <default|cryo|root> Switch interface palette' },
        { kind: 'output', text: '  audio <on|off>            Toggle subtle Web Audio feedback' },
        { kind: 'accent', text: 'CTF Challenge' },
        { kind: 'output', text: '  inspect headers           Probe response headers + DOM meta key' },
        { kind: 'output', text: '  decode b64 <str>          Decode Base64 string' },
        { kind: 'output', text: '  decode hex <str>          Decode underscore/space hex bytes' },
        { kind: 'output', text: '  sudo unlock <flag>        Verify challenge flag' },
        { kind: 'output', text: '  hof sign <handle> | <msg> Record handle on Hall of Fame' },
        { kind: 'output', text: '  cat /etc/hof              View verified solvers' },
      ]);
      return;
    }

    if (lower === 'whoami') {
      appendLines([
        { kind: 'output', text: `session   : ${nodeId}` },
        { kind: 'output', text: `clearance : ${rootUnlocked ? 'root' : 'participant'}` },
        { kind: 'output', text: `theme     : ${theme}` },
        { kind: 'output', text: `audio     : ${audioEnabled ? 'on' : 'off'}` },
      ]);
      return;
    }

    if (lower === 'status') {
      try {
        const data = await api.handshake();
        appendLines([
          { kind: 'success', text: `protocol : ${data.protocol}` },
          { kind: 'output', text: `socket   : ${wsConnected ? 'connected' : 'connecting'}` },
          { kind: 'output', text: `online   : ${Math.max(connectedCount, data.connectedNodes)} active` },
          { kind: 'output', text: `time     : ${data.serverTime}` },
        ]);
      } catch (err) {
        appendLines([{ kind: 'error', text: `Status check failed: ${String(err)}` }]);
      }
      return;
    }

    if (lower === 'ls events' || lower === 'ls') {
      try {
        const { events } = await api.getEvents();
        appendLines([
          { kind: 'accent', text: 'ID       STATUS     DOMAIN     ROUTE' },
          ...events.map((e) => ({
            kind: 'output' as const,
            text: `${e.serial_id.padEnd(8)} ${e.status.padEnd(10)} ${e.domain.padEnd(10)} /events/${e.slug}`,
          })),
        ]);
      } catch (err) {
        appendLines([{ kind: 'error', text: `Failed to fetch events: ${String(err)}` }]);
      }
      return;
    }

    if (lower === 'cat team' || lower === 'cat team/core' || lower === 'ls team') {
      try {
        const { members } = await api.getTeam();
        appendLines([
          { kind: 'accent', text: 'HANDLE        DOMAIN     ROLE' },
          ...members.map((m) => ({
            kind: 'output' as const,
            text: `@${m.handle.padEnd(12)} ${m.primary_domain.padEnd(10)} ${m.role}`,
          })),
        ]);
      } catch (err) {
        appendLines([{ kind: 'error', text: `Failed to load team: ${String(err)}` }]);
      }
      return;
    }

    if (lower === 'cat /etc/hof') {
      try {
        const { entries } = await api.getHallOfFame();
        appendLines([
          { kind: 'accent', text: 'SIGNATURE   HANDLE             NOTE' },
          ...entries.map((entry) => ({
            kind: 'output' as const,
            text: `${entry.node_signature.padEnd(11)} ${entry.handle.padEnd(18)} ${entry.tagline}`,
          })),
        ]);
      } catch (err) {
        appendLines([{ kind: 'error', text: `Failed to load Hall of Fame: ${String(err)}` }]);
      }
      return;
    }

    if (lower === 'inspect headers') {
      try {
        const res = await fetch('/api/telemetry/handshake');
        const part1 = res.headers.get('X-Codephoria-Cipher-Part1') || '(unavailable)';
        const directive = res.headers.get('X-Codephoria-Directive') || '';
        const metaEl = document.querySelector('meta[name="cph-key-fragment"]');
        const part3 = metaEl?.getAttribute('content') || '(not found)';
        appendLines([
          { kind: 'accent', text: 'Handshake & DOM Inspection:' },
          { kind: 'output', text: `X-Codephoria-Directive    : ${directive}` },
          { kind: 'output', text: `X-Codephoria-Cipher-Part1 : ${part1}` },
          { kind: 'output', text: `meta[cph-key-fragment]    : ${part3}` },
          { kind: 'output', text: 'Fragment 02/03 is logged in Browser DevTools Console [SYS_TRACE_02].' },
        ]);
      } catch (err) {
        appendLines([{ kind: 'error', text: `Probe failed: ${String(err)}` }]);
      }
      return;
    }

    if (lower.startsWith('decode b64 ')) {
      const payload = cmd.slice(11).trim();
      try {
        appendLines([{ kind: 'success', text: `=> ${atob(payload)}` }]);
      } catch {
        appendLines([{ kind: 'error', text: 'Invalid Base64 string.' }]);
      }
      return;
    }

    if (lower.startsWith('decode hex ')) {
      const payload = cmd.slice(11).trim();
      try {
        const bytes = payload
          .split(/[^0-9a-fA-F]+/)
          .filter(Boolean)
          .map((h) => String.fromCharCode(parseInt(h, 16)))
          .join('');
        appendLines([{ kind: 'success', text: `=> ${bytes}` }]);
      } catch {
        appendLines([{ kind: 'error', text: 'Invalid hex sequence.' }]);
      }
      return;
    }

    if (lower.startsWith('sudo unlock ')) {
      const flag = cmd.slice(12).trim();
      const res = await unlockRoot(flag);
      if (res.ok) {
        setSolvedFlag(flag);
        window.localStorage.setItem('cph_solved_flag', flag);
        appendLines([
          { kind: 'success', text: res.message },
          { kind: 'accent', text: 'Run `hof sign <handle> | <tagline>` to add your handle to Hall of Fame.' },
        ]);
      } else {
        appendLines([{ kind: 'error', text: res.message }]);
      }
      return;
    }

    if (lower.startsWith('hof sign ')) {
      const rest = cmd.slice(9).trim();
      const [handleRaw, taglineRaw] = rest.split('|');
      const handle = (handleRaw || '').trim();
      const tagline = (taglineRaw || 'solved the cipher').trim();
      if (!solvedFlag) {
        appendLines([{ kind: 'error', text: 'Solve the challenge first with `sudo unlock <flag>`.' }]);
        return;
      }
      if (handle.length < 2) {
        appendLines([{ kind: 'error', text: 'Usage: hof sign <handle> | <tagline>' }]);
        return;
      }
      const res = await unlockRoot(solvedFlag, handle, tagline);
      appendLines([
        {
          kind: res.ok ? 'success' : 'error',
          text: res.ok ? `Added '@${handle}' to Hall of Fame.` : res.message,
        },
      ]);
      return;
    }

    if (parts[0].toLowerCase() === 'open') {
      const target = parts[1];
      if (!target || target.toLowerCase().includes('admin')) {
        appendLines([{ kind: 'error', text: 'Usage: open </|events|team|event-slug>' }]);
        return;
      }
      if (target === 'event' && parts[2]) {
        navigate(`/events/${parts[2]}`);
      } else if (target.startsWith('/')) {
        navigate(target);
      } else if (['events', 'team'].includes(target)) {
        navigate(`/${target}`);
      } else {
        navigate(`/events/${target}`);
      }
      setTerminalOpen(false);
      return;
    }

    if (parts[0].toLowerCase() === 'theme') {
      const next = parts[1]?.toLowerCase();
      if (next === 'default' || next === 'cryo') {
        setTheme(next);
        appendLines([{ kind: 'success', text: `Theme set to ${next}.` }]);
      } else if (next === 'root') {
        if (!rootUnlocked) {
          appendLines([{ kind: 'error', text: 'Locked: run `sudo unlock <flag>` first.' }]);
        } else {
          setTheme('root');
          appendLines([{ kind: 'success', text: 'Theme set to root.' }]);
        }
      } else {
        appendLines([{ kind: 'error', text: 'Usage: theme <default|cryo|root>' }]);
      }
      return;
    }

    if (parts[0].toLowerCase() === 'audio') {
      const val = parts[1]?.toLowerCase();
      if (val === 'on' || val === 'off') {
        toggleAudio(val === 'on');
        appendLines([{ kind: 'success', text: `Audio ${val}.` }]);
      } else {
        appendLines([{ kind: 'error', text: 'Usage: audio <on|off>' }]);
      }
      return;
    }

    appendLines([
      { kind: 'error', text: `Unknown command: ${cmd}. Type 'help' to see available commands.` },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = input;
    setInput('');
    runCommand(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const match = COMMAND_LIST.find((c) => c.startsWith(input.toLowerCase()));
      if (match) setInput(match);
    } else {
      audioEngine.playTerminalKey();
    }
  };

  if (!terminalOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Codephoria command shell"
      onClick={() => setTerminalOpen(false)}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-16 backdrop-blur-sm sm:pt-24"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/[0.14] bg-[#0B0914]/95 shadow-2xl shadow-black/80"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <TerminalIcon className="h-3.5 w-3.5 text-violet-300" />
            <span>Codephoria Command Shell</span>
          </div>
          <button
            type="button"
            onClick={() => setTerminalOpen(false)}
            className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)] hover:border-white/20 hover:text-white"
          >
            <span>Esc</span>
            <X className="h-3 w-3" />
          </button>
        </div>

        {/* Quick Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] bg-white/[0.015] px-4 py-2.5">
          <span className="mr-1 text-[11px] text-[var(--text-muted)]">Go to:</span>
          {QUICK_ROUTES.map((r) => (
            <button
              key={r.path}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                navigate(r.path);
                setTerminalOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition hover:border-violet-400/35 hover:text-white"
            >
              <span>{r.label}</span>
              <ArrowRight className="h-2.5 w-2.5 opacity-60" />
            </button>
          ))}
        </div>

        {/* Output Log */}
        <div
          ref={scrollRef}
          className="h-60 overflow-y-auto bg-[#07050D] px-4 py-3 font-mono text-xs leading-relaxed"
        >
          {lines.map((line) => (
            <div
              key={line.id}
              className={`whitespace-pre-wrap ${
                line.kind === 'input'
                  ? 'text-cyan-300'
                  : line.kind === 'accent'
                  ? 'font-medium text-violet-300'
                  : line.kind === 'success'
                  ? 'text-emerald-300'
                  : line.kind === 'error'
                  ? 'text-rose-400'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {line.text}
            </div>
          ))}
        </div>

        {/* Quick Commands */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] px-4 py-2">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCommand(cmd)}
              className="rounded border border-white/[0.08] bg-white/[0.02] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] transition hover:border-white/20 hover:text-white"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Prompt Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-white/[0.08] bg-[#090711] px-4 py-3 font-mono text-xs"
        >
          <span className="shrink-0 text-violet-300">
            {rootUnlocked ? 'root' : 'guest'}@codephoria:~$
          </span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter command (Tab to autocomplete)..."
            className="w-full bg-transparent text-white placeholder:text-[var(--text-muted)] focus:outline-none"
            spellCheck={false}
            autoComplete="off"
          />
        </form>
      </div>
    </div>
  );
}
