import type { CheckResult, CheckStatus } from '@/lib/types';

const STATUS_STYLE: Record<CheckStatus, { color: string; label: string; icon: string }> = {
  pass: { color: '#34D399', label: 'Passed', icon: '✓' },
  info: { color: '#8B97A8', label: 'Info', icon: 'i' },
  warn: { color: '#FBBF24', label: 'Warning', icon: '!' },
  fail: { color: '#F0555A', label: 'Flagged', icon: '✕' },
  unavailable: { color: '#5B6779', label: 'Unavailable', icon: '—' }
};

export function FindingsList({ checks }: { checks: CheckResult[] }) {
  return (
    <ul className="divide-y divide-base-border">
      {checks.map((check) => {
        const style = STATUS_STYLE[check.status];
        return (
          <li key={check.id} className="flex gap-4 py-4">
            <span
              className="mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full text-xs font-bold"
              style={{ color: style.color, backgroundColor: `${style.color}1A` }}
              aria-hidden
            >
              {style.icon}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-medium">{check.label}</h4>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
                  style={{ color: style.color, backgroundColor: `${style.color}1A` }}
                >
                  {style.label}
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-base-muted">{check.explanation}</p>
              {check.evidence && (
                <p className="mt-1 truncate font-mono text-xs text-base-faint" title={check.evidence}>
                  {check.evidence}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
