// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminCategoriesPage } from "./AdminCategoriesPage";
import { getAdminCategories } from "../api/adminCategories";

vi.mock("../api/adminCategories", () => ({
  getAdminCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
}));

afterEach(cleanup);

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <AdminCategoriesPage />
    </QueryClientProvider>,
  );
}

it("shows each category with Active or Inactive text and its question count", async () => {
  vi.mocked(getAdminCategories).mockResolvedValue([
    {
      id: "cat-1",
      slug: "data-structures",
      name: "Data Structures",
      description: "Trees, graphs, heaps, and hash tables.",
      sortOrder: 1,
      isActive: true,
      questionCount: 4,
    },
    {
      id: "cat-2",
      slug: "operating-systems",
      name: "Operating Systems",
      description: "Processes, threads, scheduling, and memory.",
      sortOrder: 2,
      isActive: false,
      questionCount: 3,
    },
  ]);

  renderPage();

  expect(await screen.findByText("Data Structures")).toBeTruthy();
  expect(screen.getByText("Operating Systems")).toBeTruthy();
  expect(screen.getByText("Active")).toBeTruthy();
  expect(screen.getByText("Inactive")).toBeTruthy();
  expect(screen.getByText("4")).toBeTruthy();
  expect(screen.getByText("3")).toBeTruthy();
});
