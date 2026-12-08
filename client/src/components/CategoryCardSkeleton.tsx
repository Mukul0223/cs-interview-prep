export function CategoryCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-sm border border-muted/30 p-4">
      <div className="h-5 w-1/3 rounded-sm bg-muted/20 motion-safe:animate-pulse" />
      <div className="h-4 w-full rounded-sm bg-muted/20 motion-safe:animate-pulse" />
      <div className="h-4 w-4/5 rounded-sm bg-muted/20 motion-safe:animate-pulse" />
    </div>
  );
}
