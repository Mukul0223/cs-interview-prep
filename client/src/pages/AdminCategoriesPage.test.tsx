// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminCategoriesPage } from "./AdminCategoriesPage";
import {
  createCategory,
  getAdminCategories,
  updateCategory,
  type AdminCategory,
} from "../api/adminCategories";
import { ApiRequestError } from "../api/http";

vi.mock("../api/adminCategories", () => ({
  getAdminCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
}));

const activeCategory: AdminCategory = {
  id: "cat-1",
  slug: "data-structures",
  name: "Data Structures",
  description: "Trees, graphs, heaps, and hash tables.",
  sortOrder: 1,
  isActive: true,
  questionCount: 4,
};

const inactiveCategory: AdminCategory = {
  id: "cat-2",
  slug: "operating-systems",
  name: "Operating Systems",
  description: "Processes, threads, scheduling, and memory.",
  sortOrder: 2,
  isActive: false,
  questionCount: 3,
};

beforeEach(() => {
  vi.resetAllMocks();
});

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

function fillCreateForm() {
  fireEvent.click(screen.getByRole("button", { name: "New category" }));
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Networking" },
  });
  fireEvent.change(screen.getByLabelText("Description"), {
    target: { value: "Protocols and routing." },
  });
  fireEvent.change(screen.getByLabelText("Slug"), {
    target: { value: "networking" },
  });
  fireEvent.change(screen.getByLabelText("Order"), { target: { value: "5" } });
  fireEvent.click(screen.getByRole("button", { name: "Create category" }));
}

it("shows each category with Active or Inactive text and its question count", async () => {
  vi.mocked(getAdminCategories).mockResolvedValue([
    activeCategory,
    inactiveCategory,
  ]);

  renderPage();

  expect(await screen.findByText("Data Structures")).toBeTruthy();
  expect(screen.getByText("Operating Systems")).toBeTruthy();
  expect(screen.getByText("Active")).toBeTruthy();
  expect(screen.getByText("Inactive")).toBeTruthy();
  expect(screen.getByText("4")).toBeTruthy();
  expect(screen.getByText("3")).toBeTruthy();
});

it("shows one loading region while the list is loading", () => {
  vi.mocked(getAdminCategories).mockReturnValue(new Promise(() => {}));

  renderPage();

  expect(screen.getAllByRole("status")).toHaveLength(1);
});

it("shows an error and recovers when Try again is clicked", async () => {
  vi.mocked(getAdminCategories)
    .mockRejectedValueOnce(new Error("boom"))
    .mockResolvedValueOnce([activeCategory]);

  renderPage();

  expect(await screen.findByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Data Structures")).toBeTruthy();
});

it("creates a category and refetches the list", async () => {
  vi.mocked(getAdminCategories).mockResolvedValue([activeCategory]);
  vi.mocked(createCategory).mockResolvedValue({
    ...activeCategory,
    id: "cat-3",
    slug: "networking",
    name: "Networking",
  });

  renderPage();
  await screen.findByText("Data Structures");
  fillCreateForm();

  await waitFor(() => expect(createCategory).toHaveBeenCalledTimes(1));
  expect(vi.mocked(createCategory).mock.calls[0][0]).toEqual({
    slug: "networking",
    name: "Networking",
    description: "Protocols and routing.",
    sortOrder: 5,
  });
  await waitFor(() => expect(getAdminCategories).toHaveBeenCalledTimes(2));
});

it("shows a message beside the slug when the slug is taken", async () => {
  vi.mocked(getAdminCategories).mockResolvedValue([activeCategory]);
  vi.mocked(createCategory).mockRejectedValue(
    new ApiRequestError({
      status: 409,
      code: "SLUG_TAKEN",
      message: "Slug taken",
    }),
  );

  renderPage();
  await screen.findByText("Data Structures");
  fillCreateForm();

  expect(await screen.findByText("That slug is already taken.")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Create category" })).toBeTruthy();
});

it("edits a category without sending the slug", async () => {
  vi.mocked(getAdminCategories).mockResolvedValue([
    activeCategory,
    inactiveCategory,
  ]);
  vi.mocked(updateCategory).mockResolvedValue(activeCategory);

  renderPage();
  await screen.findByText("Data Structures");

  fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
  const slugInput = screen.getByLabelText(/^Slug/) as HTMLInputElement;
  expect(slugInput.readOnly).toBe(true);

  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Data Structures 2" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

  await waitFor(() => expect(updateCategory).toHaveBeenCalledTimes(1));
  const [id, input] = vi.mocked(updateCategory).mock.calls[0];
  expect(id).toBe("cat-1");
  expect(input).toEqual({
    name: "Data Structures 2",
    description: activeCategory.description,
    sortOrder: 1,
  });
  expect(input).not.toHaveProperty("slug");
});

it("deactivates a category by sending only isActive", async () => {
  vi.mocked(getAdminCategories).mockResolvedValue([
    activeCategory,
    inactiveCategory,
  ]);
  vi.mocked(updateCategory).mockResolvedValue(activeCategory);

  renderPage();
  await screen.findByText("Data Structures");

  fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));

  await waitFor(() => expect(updateCategory).toHaveBeenCalledTimes(1));
  expect(vi.mocked(updateCategory).mock.calls[0]).toEqual([
    "cat-1",
    { isActive: false },
  ]);
});

it("shows an error when a toggle fails", async () => {
  vi.mocked(getAdminCategories).mockResolvedValue([activeCategory]);
  vi.mocked(updateCategory).mockRejectedValue(new Error("offline"));

  renderPage();
  await screen.findByText("Data Structures");

  fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));

  expect(
    await screen.findByText("Couldn't update the category. Try again."),
  ).toBeTruthy();
});
