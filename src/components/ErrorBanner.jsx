// The alert region is always rendered so screen readers announce messages when they appear.
export default function ErrorBanner({ message, onRetry }) {
  return (
    <div role="alert">
      {message && (
        <div className="mx-auto mb-5 flex max-w-md items-center justify-between gap-3 rounded-lg border border-danger/40 bg-danger-soft p-3 text-danger-soft-fg">
          <span>{message}</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 cursor-pointer rounded border border-line bg-surface px-3 py-1 text-sm font-medium text-danger-soft-fg hover:bg-subtle"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
