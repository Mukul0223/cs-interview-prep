export type ErrorMessageProps = {
  message: string;
  onRetry?: () => void;
};

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div role="alert" className="rounded-sm border border-error p-4">
      <p className="text-error">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-sm bg-accent px-3 py-1.5 text-sm text-white hover:opacity-90"
        >
          Try again
        </button>
      )}
    </div>
  );
}
