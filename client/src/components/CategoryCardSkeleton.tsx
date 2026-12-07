export function CategoryCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading categories"
      className="flex flex-col gap-3 rounded-sm border border-muted"
    >
      <span className="sr-only">Loading categories </span>
      <div className="h-5 w-1/3 animate-pulse rounded-sm bg-surface" />
      <div className="h-4 w-full animate-pulse rounded-sm bg-surface" />
      <div className="h-4 w-4/5 animate-pulse rounded-sm bg-surface" />
      <div className="mt-1 h-3 w-1/4 animate-pulse rounded-sm bg-surface" />
    </div>
  );
}
