import { useCategories } from "../api/useCategories";
import { CategoryCardSkeleton } from "../components/CategoryCardSkeleton";
import { EmptyState } from "../components/EmptyState";
import { ErrorMessage } from "../components/ErrorMessage";

export function HomePage() {
  const { data, isPending, isError, refetch } = useCategories();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Welcome</h1>
      <p className="mt-2 text-base text-muted">
        CS Interview Prep. All in one place.
      </p>

      <div className="mt-6">
        {isPending && (
          <div role="status" className="grid gap-4 sm:grid-cols-2">
            <span className="sr-only">Loading categories</span>
            {Array.from({ length: 4 }, (_, i) => (
              <CategoryCardSkeleton key={i} />
            ))}
          </div>
        )}
        {isError && (
          <ErrorMessage
            message="Couldn't load categories."
            onRetry={() => refetch()}
          />
        )}

        {!isPending && !isError && (!data || data.length === 0) && (
          <EmptyState title="No categories yet" />
        )}

        {!isPending && !isError && data && data.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {data.map((category) => (
              <article
                key={category.id}
                className="rounded-sm bg-surface p-4 text-ink"
              >
                <h2 className="text-lg font-semibold">{category.name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {category.description}
                </p>
                <p className="mt-3 text-sm text-muted">
                  {category.questionCount === 1
                    ? "1 question"
                    : `${category.questionCount} questions`}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
