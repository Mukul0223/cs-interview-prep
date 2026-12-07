// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCategories, type Category } from "../api/categories";
import { HomePage } from "./HomePage";

vi.mock("../api/categories", () => ({
  getCategories: vi.fn(),
}));

const mockedGetCategories = vi.mocked(getCategories);

function renderHomePage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <HomePage />
    </QueryClientProvider>,
  );
}

describe("HomePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows a status element while categories are pending", () => {
    mockedGetCategories.mockReturnValue(new Promise(() => {}));

    renderHomePage();

    const statusElements = screen.getAllByRole("status");
    expect(statusElements.length).toBeGreaterThan(0);
  });

  it("renders each category name and question count on success", async () => {
    const categories: Category[] = [
      {
        id: "1",
        slug: "algorithms",
        name: "Algorithms",
        description: "Sorting, graphs, and dynamic programming.",
        questionCount: 1,
      },
      {
        id: "2",
        slug: "databases",
        name: "Databases",
        description: "Indexes, transactions, and normalization.",
        questionCount: 12,
      },
    ];

    mockedGetCategories.mockResolvedValueOnce(categories);

    renderHomePage();

    expect(await screen.findByText("Algorithms")).toBeDefined();
    expect(screen.getByText("1 question")).toBeDefined();
    expect(screen.getByText("Databases")).toBeDefined();
    expect(screen.getByText("12 questions")).toBeDefined();
  });

  it('shows "No categories yet" when the list is empty', async () => {
    mockedGetCategories.mockResolvedValueOnce([]);

    renderHomePage();

    expect(await screen.findByText("No categories yet")).toBeDefined();
  });

  it('shows an alert on error and retries getCategories when "Try again" is clicked', async () => {
    mockedGetCategories
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce([
        {
          id: "1",
          slug: "os",
          name: "Operating Systems",
          description: "Threads, scheduling, and memory.",
          questionCount: 5,
        },
      ]);

    renderHomePage();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Couldn't load categories.");

    const retryButton = screen.getByRole("button", { name: /try again/i });
    fireEvent.click(retryButton);

    expect(await screen.findByText("Operating Systems")).toBeDefined();
    expect(screen.getByText("5 questions")).toBeDefined();
    expect(mockedGetCategories).toHaveBeenCalledTimes(2);
  });
});
