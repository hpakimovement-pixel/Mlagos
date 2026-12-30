import { type ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { AllWardsView } from "./components/AllWardsView";
import { ConfirmDialog } from "./components/ConfirmDialog";
import { WardLedger } from "./components/WardLedger";
import {
  type CollationState,
  STORAGE_KEY,
  WARDS,
  buildCsvRows,
  downloadFile,
  getUnits,
  sumUnits,
  toCsv,
} from "./data/seedData";

function loadInitialState(): { state: CollationState; canStore: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    let state: CollationState = { u: {}, x: {} };
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state = {
          u: parsed.u && typeof parsed.u === "object" ? parsed.u : {},
          x: parsed.x && typeof parsed.x === "object" ? parsed.x : {},
        };
      }
    }
    localStorage.setItem(STORAGE_KEY + "t", "1");
    localStorage.removeItem(STORAGE_KEY + "t");
    return { state, canStore: true };
  } catch {
    return { state: { u: {}, x: {} }, canStore: false };
  }
}

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export default function App() {
  const [initial] = useState(loadInitialState);
  const [state, setState] = useState<CollationState>(initial.state);
  const [currentWard, setCurrentWard] = useState<string>("ALL");
  const [statusText, setStatusText] = useState<string>(
    initial.canStore
      ? "Saves automatically on this device"
      : "Storage blocked: use Backup often"
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const hasMountedRef = useRef(false);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current != null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  }, []);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (saveTimerRef.current != null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        setStatusText("Saved on this device");
      } catch {
        setStatusText("Not saving: use Backup");
      }
    }, 300);
    return () => {
      if (saveTimerRef.current != null) window.clearTimeout(saveTimerRef.current);
    };
  }, [state]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current != null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const handleSelectWard = (ward: string) => {
    setCurrentWard(ward);
    window.scrollTo({ top: 0 });
  };

  const handleUpdateField = (
    unitKey: string,
    field: string,
    value: number | null
  ) => {
    setState((prev) => {
      const existing = { ...(prev.u[unitKey] ?? {}) };
      if (value == null) {
        delete existing[field];
      } else {
        existing[field] = value;
      }
      return {
        ...prev,
        u: { ...prev.u, [unitKey]: existing },
      };
    });
  };

  const handleAddUnit = (ward: string, name: string, code: string): boolean => {
    const existingUnits = getUnits(ward, state);
    const key = `${ward}|${code}`;
    if (existingUnits.some((u) => u.k === key)) {
      showNotice("That code is already used in this ward.");
      return false;
    }
    setState((prev) => ({
      ...prev,
      x: {
        ...prev.x,
        [ward]: [...(prev.x[ward] ?? []), { k: key, name, code }],
      },
    }));
    showNotice(`Added ${name} to ${ward}.`);
    return true;
  };

  const handleRequestRemoveUnit = (
    ward: string,
    unitKey: string,
    unitName: string
  ) => {
    setConfirmState({
      title: "Remove polling unit?",
      message: `Remove "${unitName}" and any figures entered for it?`,
      confirmLabel: "Remove unit",
      destructive: true,
      onConfirm: () => {
        setState((prev) => {
          const nextU = { ...prev.u };
          delete nextU[unitKey];
          return {
            u: nextU,
            x: {
              ...prev.x,
              [ward]: (prev.x[ward] ?? []).filter((y) => y.k !== unitKey),
            },
          };
        });
        setConfirmState(null);
      },
    });
  };

  const handleRequestClearWard = (ward: string) => {
    setConfirmState({
      title: `Clear ${ward} figures?`,
      message: `This will clear every figure entered for ${ward}. You can export a backup first if needed.`,
      confirmLabel: "Clear figures",
      destructive: true,
      onConfirm: () => {
        setState((prev) => {
          const nextU = { ...prev.u };
          for (const u of getUnits(ward, prev)) {
            delete nextU[u.k];
          }
          return { ...prev, u: nextU };
        });
        setConfirmState(null);
        showNotice(`Cleared all figures for ${ward}.`);
      },
    });
  };

  const handleBackup = () => {
    downloadFile(
      `collation-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(state),
      "application/json"
    );
  };

  const handleExportAll = () => {
    downloadFile(
      "doka-gabasawa-all-wards.csv",
      toCsv(buildCsvRows(WARDS, state)),
      "text/csv"
    );
  };

  const handleRestoreFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    file
      .text()
      .then((text) => {
        try {
          const parsed = JSON.parse(text);
          if (!parsed || typeof parsed.u !== "object" || parsed.u === null) {
            throw new Error("Invalid");
          }
          setConfirmState({
            title: "Restore backup?",
            message:
              "Replace all figures currently stored on this device with the selected backup file?",
            confirmLabel: "Replace figures",
            destructive: false,
            onConfirm: () => {
              setState({
                u: parsed.u,
                x: parsed.x && typeof parsed.x === "object" ? parsed.x : {},
              });
              setConfirmState(null);
              showNotice("Backup restored on this device.");
            },
          });
        } catch {
          showNotice("That file is not a collation backup.");
        }
      })
      .catch(() => showNotice("Could not read the selected file."));
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-forest bg-card px-5 py-3.5">
        <h1 className="font-serif text-[22px] font-bold leading-tight text-ink">
          Doka / Gabasawa Collation Desk
          <small className="mt-0.5 block font-sans text-[13px] font-normal text-muted">
            Hon. Mahmood Mamman Lagos Monitoring Team · polling unit to ward to
            LGA, works without internet
          </small>
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">{statusText}</span>
          <button
            type="button"
            onClick={handleBackup}
            className="cursor-pointer rounded border border-forest bg-card px-3 py-1.5 text-sm text-forest hover:bg-forest-soft"
          >
            Backup
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded border border-forest bg-card px-3 py-1.5 text-sm text-forest hover:bg-forest-soft"
          >
            Restore
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={handleRestoreFile}
          />
          <button
            type="button"
            onClick={handleExportAll}
            className="cursor-pointer rounded border border-forest bg-forest px-3 py-1.5 text-sm font-medium text-white hover:opacity-95"
          >
            Export all CSV
          </button>
        </div>
      </header>

      <nav
        aria-label="Wards"
        className="no-print flex gap-1.5 overflow-x-auto border-b border-line bg-card px-5 py-2.5"
      >
        <button
          type="button"
          aria-current={currentWard === "ALL" ? "true" : undefined}
          onClick={() => handleSelectWard("ALL")}
          className={`cursor-pointer whitespace-nowrap rounded border px-3 py-1.5 text-sm ${
            currentWard === "ALL"
              ? "border-forest bg-forest text-white"
              : "border-line bg-card text-ink hover:bg-paper"
          }`}
        >
          All wards
        </button>
        {WARDS.map((w) => {
          const active = currentWard === w;
          const t = sumUnits(getUnits(w, state), state);
          return (
            <button
              key={w}
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => handleSelectWard(w)}
              className={`cursor-pointer whitespace-nowrap rounded border px-3 py-1.5 text-sm ${
                active
                  ? "border-forest bg-forest text-white"
                  : "border-line bg-card text-ink hover:bg-paper"
              }`}
            >
              {w}
              <b className="ml-1.5 text-xs font-semibold">
                {t.done}/{t.n}
              </b>
            </button>
          );
        })}
      </nav>

      {notice && (
        <div
          role="status"
          className="no-print mx-auto mt-4 max-w-[1400px] px-5"
        >
          <div className="flex items-center justify-between border border-forest/30 bg-forest-soft px-3.5 py-2 text-sm text-ink">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="cursor-pointer border-0 bg-transparent px-1 text-xs font-semibold text-forest underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1400px] p-5">
        {currentWard === "ALL" ? (
          <AllWardsView state={state} onSelectWard={handleSelectWard} />
        ) : (
          <WardLedger
            ward={currentWard}
            state={state}
            onUpdateField={handleUpdateField}
            onAddUnit={handleAddUnit}
            onRequestRemoveUnit={handleRequestRemoveUnit}
            onRequestClearWard={handleRequestClearWard}
          />
        )}
      </main>

      <ConfirmDialog
        open={confirmState != null}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
