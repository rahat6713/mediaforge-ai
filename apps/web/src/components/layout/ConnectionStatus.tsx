import { useConnectivity } from "../../app/useConnectivity";

const labels = {
  checking: "Checking…",
  ready: "Connected",
  unavailable: "Unavailable",
  network: "Offline",
  timeout: "Timed out",
  invalid: "Invalid reply",
  http: "Service error",
};

export function ConnectionStatus() {
  const { state, retry } = useConnectivity();
  return (
    <div className="grid w-24 shrink-0 justify-items-center text-xs text-muted">
      <span role="status" aria-label="Service connection" aria-atomic="true">
        {labels[state]}
      </span>
      {state !== "checking" && state !== "ready" && (
        <button
          type="button"
          className="min-h-6 rounded px-2 font-semibold text-violet-300 hover:text-white"
          aria-label="Retry connection"
          onClick={retry}
        >
          Retry
        </button>
      )}
    </div>
  );
}
