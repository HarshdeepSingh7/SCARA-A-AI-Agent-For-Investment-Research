/**
 * Loading state indicator.
 *
 * Shown while the LangGraph agent fetches data and runs GPT-4o-mini
 * analysis; supports skeleton or spinner variants.
 */

export function LoadingState() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="text-sm text-zinc-500"
    >
      Loading placeholder — agent is processing…
    </div>
  );
}
