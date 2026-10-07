// The alert region is always rendered so screen readers announce messages when they appear.
export default function ErrorBanner({ message, onRetry }) {
  return (
    <div role="alert">
      {message && (
        <div className="mx-auto mb-5 flex max-w-md items-center justify-between gap-3 rounded-lg bg-red-900 p-3 text-red-100">
          <span>{message}</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 rounded bg-white px-3 py-1 text-sm font-medium text-red-900 hover:bg-red-50"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
