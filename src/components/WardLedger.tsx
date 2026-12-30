import { type FormEvent, useState } from "react";
import {
  type CollationState,
  FIELDS,
  INEC_COUNTS,
  PARTIES,
  buildCsvRows,
  calcUnit,
  downloadFile,
  formatNum,
  getUnits,
  parseNum,
  slugify,
  sumUnits,
  toCsv,
} from "../data/seedData";
import { StatsAndTally } from "./StatsAndTally";

interface WardLedgerProps {
  ward: string;
  state: CollationState;
  onUpdateField: (unitKey: string, field: string, value: number | null) => void;
  onAddUnit: (ward: string, name: string, code: string) => boolean;
  onRequestRemoveUnit: (ward: string, unitKey: string, unitName: string) => void;
  onRequestClearWard: (ward: string) => void;
}

export function WardLedger({
  ward,
  state,
  onUpdateField,
  onAddUnit,
  onRequestRemoveUnit,
  onRequestClearWard,
}: WardLedgerProps) {
  const [unitName, setUnitName] = useState("");
  const [unitCode, setUnitCode] = useState("");

  const units = getUnits(ward, state);
  const summary = sumUnits(units, state);
  const wardCode = units[0]?.code.split("/").slice(0, 3).join("/") ?? "";
  const inecTotal = INEC_COUNTS[ward];

  const handleDownloadCsv = () => {
    downloadFile(
      `${slugify(ward)}.csv`,
      toCsv(buildCsvRows([ward], state)),
      "text/csv"
    );
  };

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nm = unitName.trim();
    const c = unitCode.trim() || "X" + Date.now().toString(36);
    if (!nm) return;
    const ok = onAddUnit(ward, nm, c);
    if (ok) {
      setUnitName("");
      setUnitCode("");
    }
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-[26px] font-bold leading-tight text-ink">
            {ward} ward
          </h2>
          <p className="mt-1 text-sm text-muted">
            Ward code {wardCode} · {units.length} polling units listed
            {inecTotal ? ` of ${inecTotal} on the INEC register` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="cursor-pointer rounded border border-forest bg-card px-3 py-1.5 text-sm text-forest hover:bg-forest-soft"
          >
            Download ward CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer rounded border border-forest bg-card px-3 py-1.5 text-sm text-forest hover:bg-forest-soft"
          >
            Print ward sheet
          </button>
          <button
            type="button"
            onClick={() => onRequestClearWard(ward)}
            className="cursor-pointer rounded border border-forest bg-card px-3 py-1.5 text-sm text-forest hover:bg-danger-soft hover:border-danger hover:text-danger"
          >
            Clear ward figures
          </button>
        </div>
      </div>

      <StatsAndTally summary={summary} />

      <div className="print-container overflow-x-auto border border-line bg-card">
        <table className="w-full border-collapse tabular-nums">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-[210px] border-b border-line bg-forest-soft px-2 py-1.5 text-left font-semibold whitespace-normal">
                Polling unit
              </th>
              {FIELDS.map(([key, label]) => (
                <th
                  key={key}
                  className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap"
                >
                  {label}
                </th>
              ))}
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Valid
              </th>
              <th className="border-b border-line bg-forest-soft px-2 py-1.5 text-right font-semibold whitespace-nowrap">
                Check
              </th>
            </tr>
          </thead>
          <tbody>
            {units.map((u) => {
              const calc = calcUnit(u.k, state);
              const flagged = Boolean(calc && calc.fl.length > 0);
              const rowBg = flagged ? "bg-danger-soft" : "bg-card";
              const checkText = !calc
                ? "Not reported"
                : calc.fl.length
                  ? calc.fl.join("; ")
                  : "OK";
              const checkClass = !calc
                ? "text-muted whitespace-nowrap"
                : calc.fl.length
                  ? "text-danger whitespace-normal min-w-[170px]"
                  : "text-forest whitespace-nowrap";

              return (
                <tr key={u.k} className={rowBg}>
                  <td
                    className={`sticky left-0 z-10 min-w-[210px] border-b border-line px-2 py-1.5 text-left align-middle whitespace-normal ${rowBg}`}
                  >
                    <b className="font-semibold text-ink">{u.name}</b>
                    <small className="block text-xs text-muted">{u.code}</small>
                    {u.add && (
                      <button
                        type="button"
                        onClick={() => onRequestRemoveUnit(ward, u.k, u.name)}
                        className="no-print cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-forest underline hover:text-danger"
                      >
                        Remove unit
                      </button>
                    )}
                  </td>
                  {FIELDS.map(([fieldKey, label]) => {
                    const val = state.u[u.k]?.[fieldKey];
                    return (
                      <td
                        key={fieldKey}
                        className="border-b border-line px-2 py-1.5 text-right whitespace-nowrap"
                      >
                        <input
                          type="number"
                          min={0}
                          inputMode="numeric"
                          aria-label={`${label} – ${u.name}`}
                          value={val == null ? "" : val}
                          onChange={(e) =>
                            onUpdateField(u.k, fieldKey, parseNum(e.target.value))
                          }
                          className="print-input w-[68px] rounded-[3px] border border-line bg-white px-1.5 py-1 text-right text-sm tabular-nums"
                        />
                      </td>
                    );
                  })}
                  <td className="border-b border-line px-2 py-1.5 text-right whitespace-nowrap font-medium">
                    {calc ? formatNum(calc.valid) : "–"}
                  </td>
                  <td
                    className={`border-b border-line px-2 py-1.5 text-right text-sm ${checkClass}`}
                  >
                    {checkText}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td className="sticky left-0 z-10 border-t-2 border-forest bg-forest-soft px-2 py-2 text-left font-bold">
                Ward total
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(summary.reg)}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(summary.acc)}
              </td>
              {PARTIES.map((p) => (
                <td
                  key={p}
                  className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap"
                >
                  {formatNum(summary.v[p])}
                </td>
              ))}
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(summary.rej)}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap">
                {formatNum(summary.valid)}
              </td>
              <td className="border-t-2 border-forest bg-forest-soft px-2 py-2 text-right font-bold whitespace-nowrap text-danger">
                {summary.bad ? `${summary.bad} to check` : ""}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <form
        onSubmit={handleAddSubmit}
        className="no-print mt-4 flex flex-wrap gap-2"
      >
        <input
          name="n"
          placeholder="Polling unit name"
          required
          value={unitName}
          onChange={(e) => setUnitName(e.target.value)}
          className="min-w-[220px] rounded border border-line bg-card px-2.5 py-1.5 text-sm"
        />
        <input
          name="c"
          placeholder="INEC code (optional)"
          value={unitCode}
          onChange={(e) => setUnitCode(e.target.value)}
          className="min-w-[220px] rounded border border-line bg-card px-2.5 py-1.5 text-sm"
        />
        <button
          type="submit"
          className="cursor-pointer rounded border border-forest bg-forest px-3.5 py-1.5 text-sm font-medium text-white hover:opacity-95"
        >
          Add polling unit
        </button>
      </form>

      {inecTotal && units.length < inecTotal && (
        <p className="mt-3 text-sm text-muted">
          Only {units.length} of {inecTotal} INEC polling units are listed for{" "}
          {ward}. Add the rest above.
        </p>
      )}
    </section>
  );
}
