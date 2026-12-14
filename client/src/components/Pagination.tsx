import { Button } from "./Button";

export type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: PaginationProps) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const isPrevDisabled = page <= 1;
  const isNextDisabled = page >= totalPages;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between gap-4 py-3 text-sm"
    >
      <span className="text-muted">
        Page {page} of {totalPages}
      </span>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          disabled={isPrevDisabled}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>

        <Button
          type="button"
          disabled={isNextDisabled}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
