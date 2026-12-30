import {
  PARTIES,
  type WardSummary,
  formatNum,
  formatPct,
  getLeading,
} from "../data/seedData";

interface StatsAndTallyProps {
  summary: WardSummary;
}

export function StatsAndTally({ summary }: StatsAndTallyProps) {
  const stats = [
    { label: "Units reported", value: `${summary.done} / ${summary.n}` },
    { label: "Registered", value: formatNum(summary.reg) },
    { label: "Accredited", value: formatNum(summary.acc) },
    { label: "Turnout", value: formatPct(summary.acc, summary.reg) },
    { label: "Valid votes", value: formatNum(summary.valid) },
    { label: "Rejected", value: formatNum(summary.rej) },
    { label: "Leading", value: getLeading(summary) },
    {
      label: "Units to check",
      value: String(summary.bad),
      danger: summary.bad > 0,
    },
  ];

  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4 lg:grid-cols-8">
        {stats.map((s) => (
          <div key={s.label} className="bg-card px-3 py-2.5">
            <span className="block text-xs text-muted">{s.label}</span>
            <b
              className={`font-serif text-[20px] font-semibold tabular-nums leading-snug ${
                s.danger ? "text-danger" : "text-ink"
              }`}
            >
              {s.value}
            </b>
          </div>
        ))}
      </div>

      <div className="mb-5 grid max-w-[640px] gap-1">
        {PARTIES.map((p) => {
          const votes = summary.v[p];
          const widthPct = summary.valid ? (100 * votes) / summary.valid : 0;
          return (
            <div
              key={p}
              className="grid grid-cols-[56px_1fr_84px_56px] items-center gap-2 text-sm tabular-nums"
            >
              <span className="text-ink">{p}</span>
              <div className="h-2.5 bg-forest-soft">
                <i
                  className="block h-full bg-forest transition-[width] duration-150"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
              <b className="text-right font-semibold">{formatNum(votes)}</b>
              <small className="text-right text-muted">
                {formatPct(votes, summary.valid)}
              </small>
            </div>
          );
        })}
      </div>
    </>
  );
}
