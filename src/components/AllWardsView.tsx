import {
  type CollationState,
  PARTIES,
  WARDS,
  formatNum,
  formatPct,
  getLeading,
  getUnits,
  sumUnits,
} from "../data/seedData";
import { StatsAndTally } from "./StatsAndTally";

interface AllWardsViewProps {
  state: CollationState;
  onSelectWard: (ward: string) => void;
}

export function AllWardsView({ state, onSelectWard }: AllWardsViewProps) {
  const allUnits = WARDS.flatMap((w) => getUnits(w, state));
  const totalSummary = sumUnits(allUnits, state);

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-[26px] font-bold leading-tight text-ink">
            All wards
          </h2>
          <p className="mt-1 text-sm text-muted">
            Each ward is compiled on its own tab. This sheet adds them together.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded border border-forest bg-card px-3 py-1.5 text-sm text-forest hover:bg-forest-soft"
          >
            Print summary
          </button>
        </div>
      </div>

      <StatsAndTally summary={totalSummary} />

      <div className="print-container overflow-x-auto border border-line bg-card">
        <table className="w-full border-collapse tabular-nums">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-[210px] border-b border-line bg-forest-soft px-2 py-1.5 text-left font-semibold whitespace-normal">
                Ward
              </th>
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Units
              </th>
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Reg.
              </th>
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Accr.
              </th>
              {PARTIES.map((p) => (
                <th
                  key={p}
                  className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap"
                >
                  {p}
                </th>
              ))}
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Rej.
              </th>
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Valid
              </th>
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Turnout
              </th>
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Leading
              </th>
            </tr>
          </thead>
          <tbody>
            {WARDS.map((ward) => {
              const t = sumUnits(getUnits(ward, state), state);
              return (
                <tr key={ward} className="bg-card hover:bg-paper/60">
                  <td className="sticky left-0 z-10 min-w-[210px] border-b border-line bg-inherit px-2 py-2 text-left whitespace-normal">
                    <button
                      type="button"
                      onClick={() => onSelectWard(ward)}
                      className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-forest underline hover:opacity-80"
                    >
                      {ward}
                    </button>
                  </td>
                  <td className="border-b border-line px-2 py-2 text-right whitespace-nowrap">
                    {t.done}/{t.n}
                  </td>
                  <td className="border-b border-line px-2 py-2 text-right whitespace-nowrap">
                    {formatNum(t.reg)}
                  </td>
                  <td className="border-b border-line px-2 py-2 text-right whitespace-nowrap">
                    {formatNum(t.acc)}
                  </td>
                  {PARTIES.map((p) => (
                    <td
                      key={p}
                      className="border-b border-line px-2 py-2 text-right whitespace-nowrap"
                    >
                      {formatNum(t.v[p])}
                    </td>
                  ))}
                  <td className="border-b border-line px-2 py-2 text-right whitespace-nowrap">
                    {formatNum(t.rej)}
                  </td>
                  <td className="border-b border-line px-2 py-2 text-right whitespace-nowrap font-medium">
                    {formatNum(t.valid)}
                  </td>
                  <td className="border-b border-line px-2 py-2 text-right whitespace-nowrap">
                    {formatPct(t.acc, t.reg)}
                  </td>
                  <td className="border-b border-line px-2 py-2 text-right whitespace-nowrap">
                    {getLeading(t)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="sticky left-0 z-10 border-t-2 border-forest bg-forest-soft px-2 py-2 text-left font-bold">
                Doka / Gabasawa total
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {totalSummary.done}/{totalSummary.n}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(totalSummary.reg)}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(totalSummary.acc)}
              </td>
              {PARTIES.map((p) => (
                <td
                  key={p}
                  className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap"
                >
                  {formatNum(totalSummary.v[p])}
                </td>
              ))}
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(totalSummary.rej)}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(totalSummary.valid)}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatPct(totalSummary.acc, totalSummary.reg)}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {getLeading(totalSummary)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
