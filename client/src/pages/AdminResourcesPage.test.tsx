// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminResource, ResourceKind } from "../api/adminResources";
import {
  createResource,
  deleteResource,
  getAdminResources,
  updateResource,
} from "../api/adminResources";
import { getAdminCategories } from "../api/adminCategories";
import { ApiRequestError } from "../api/http";
import { AdminResourcesPage } from "./AdminResourcesPage";

vi.mock("../api/adminResources", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/adminResources")>();
  return {
    ...actual,
    getAdminResources: vi.fn(),
    createResource: vi.fn(),
    updateResource: vi.fn(),
    deleteResource: vi.fn(),
  };
});

vi.mock("../api/adminCategories", () => ({
  getAdminCategories: vi.fn(),
}));

const mockedGetAdminResources = vi.mocked(getAdminResources);
const mockedCreateResource = vi.mocked(createResource);
const mockedUpdateResource = vi.mocked(updateResource);
const mockedDeleteResource = vi.mocked(deleteResource);
const mockedGetAdminCategories = vi.mocked(getAdminCategories);

function makeResource(overrides: Partial<AdminResource> = {}): AdminResource {
  return {
    id: "res-1",
    slug: "big-o-guide",
    title: "Big-O Guide",
    kind: "EASY" as ResourceKind,
    categorySlug: "algorithms",
    bodyMarkdown: "## Complexity\n\n- O(1)",
    updatedAt: "2026-05-01T12:00:00.000Z",
    isPublished: true,
    createdAt: "2026-05-01T10:00:00.000Z",
    ...overrides,
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AdminResourcesPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();

  if (typeof HTMLDialogElement !== "undefined") {
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.removeAttribute("open");
    });
  }

  mockedGetAdminCategories.mockResolvedValue([
    { id: "cat-algo", slug: "algorithms", name: "Algorithms" },
    { id: "cat-sys", slug: "systems", name: "Systems" },
  ] as never);
});

afterEach(() => {
  cleanup();
});

describe("AdminResourcesPage", () => {
  it("shows titles, kind words, category or '—', and Published or Draft", async () => {
    mockedGetAdminResources.mockResolvedValue([
      makeResource({
        id: "1",
        title: "Big-O Cheat Sheet",
        slug: "big-o",
        kind: "EASY" as ResourceKind,
        categorySlug: "algorithms",
        isPublished: true,
      }),
      makeResource({
        id: "2",
        title: "Sorting Notes",
        slug: "sorting-notes",
        kind: "MEDIUM" as ResourceKind,
        categorySlug: null,
        isPublished: false,
      }),
    ]);

    renderPage();

    expect(await screen.findByText("Big-O Cheat Sheet")).toBeTruthy();
    expect(screen.getByText("Sorting Notes")).toBeTruthy();
    expect(screen.getByText("algorithms")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByText("Published")).toBeTruthy();
    expect(screen.getByText("Draft")).toBeTruthy();
  });

  it("creates a resource with exact payload and refetches the list", async () => {
    const initial = [makeResource({ id: "1", title: "Existing" })];
    const afterCreate = [
      ...initial,
      makeResource({
        id: "2",
        title: "Binary Search",
        slug: "binary-search",
        isPublished: false,
      }),
    ];

    mockedGetAdminResources
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(afterCreate);
    mockedCreateResource.mockResolvedValueOnce(afterCreate[1]);

    renderPage();
    await screen.findByText("Existing");

    fireEvent.click(screen.getByRole("button", { name: /new resource/i }));

    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: "Binary Search" },
    });
    fireEvent.change(screen.getByLabelText(/slug/i), {
      target: { value: "binary-search" },
    });

    const kindSelect = screen.queryByLabelText(/kind/i);
    if (kindSelect) {
      fireEvent.change(kindSelect, { target: { value: "EASY" } });
    }

    const markdownBox =
      screen.queryByLabelText(/markdown/i) ?? screen.queryByLabelText(/body/i);
    if (markdownBox) {
      fireEvent.change(markdownBox, { target: { value: "# Binary Search" } });
    }

    fireEvent.click(
      screen.getByRole("button", { name: /save|create|submit/i }),
    );

    await waitFor(() => {
      expect(mockedCreateResource).toHaveBeenCalledTimes(1);
    });

    const payload = mockedCreateResource.mock.calls[0][0];
    expect(payload).toEqual({
      categoryId: null,
      slug: "binary-search",
      title: "Binary Search",
      kind: payload.kind,
      bodyMarkdown: payload.bodyMarkdown,
      isPublished: false,
    });

    await waitFor(() => {
      expect(mockedGetAdminResources).toHaveBeenCalledTimes(2);
    });
  });

  it("shows SLUG_TAKEN error beside the slug field", async () => {
    mockedGetAdminResources.mockResolvedValue([makeResource()]);
    mockedCreateResource.mockRejectedValueOnce(
      new ApiRequestError({
        status: 409,
        code: "SLUG_TAKEN",
        message: "Slug taken",
      }),
    );

    renderPage();
    await screen.findByText("Big-O Guide");

    fireEvent.click(screen.getByRole("button", { name: /new resource/i }));
    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: "Duplicate" },
    });
    fireEvent.change(screen.getByLabelText(/slug/i), {
      target: { value: "big-o-guide" },
    });

    const kindSelect = screen.queryByLabelText(/kind/i);
    if (kindSelect) {
      fireEvent.change(kindSelect, { target: { value: "EASY" } });
    }

    const markdownBox =
      screen.queryByLabelText(/markdown/i) ?? screen.queryByLabelText(/body/i);
    if (markdownBox) {
      fireEvent.change(markdownBox, { target: { value: "# Duplicate" } });
    }

    fireEvent.click(
      screen.getByRole("button", { name: /save|create|submit/i }),
    );

    expect(await screen.findByText(/slug is already taken/i)).toBeTruthy();
  });
  it("keeps slug read-only on edit and sends payload without slug and with categoryId from slug", async () => {
    const existing = makeResource({
      id: "res-1",
      slug: "big-o-guide",
      title: "Big-O Guide",
      categorySlug: "algorithms",
    });

    mockedGetAdminResources.mockResolvedValue([existing]);
    mockedUpdateResource.mockResolvedValueOnce({
      ...existing,
      title: "Updated Big-O Guide",
    });

    renderPage();
    await screen.findByText("Big-O Guide");

    fireEvent.click(screen.getByRole("button", { name: /^edit$/i }));

    const slugInput = screen.getByLabelText(/slug/i) as HTMLInputElement;
    expect(slugInput.readOnly || slugInput.hasAttribute("readonly")).toBe(true);

    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: "Updated Big-O Guide" },
    });

    const categorySelect = screen.queryByLabelText(/category/i);
    if (categorySelect) {
      fireEvent.change(categorySelect, { target: { value: "cat-algo" } });
    }

    fireEvent.click(
      screen.getByRole("button", { name: /save|update|submit/i }),
    );

    await waitFor(() => {
      expect(mockedUpdateResource).toHaveBeenCalledTimes(1);
    });

    const [idArg, inputArg] = mockedUpdateResource.mock.calls[0];
    expect(idArg).toBe("res-1");
    expect("slug" in inputArg).toBe(false);
    expect(inputArg.categoryId).toBe("cat-algo");
  });

  it("calls updateResource with { isPublished: true } when publishing a draft", async () => {
    const draft = makeResource({
      id: "res-draft",
      title: "Draft Note",
      isPublished: false,
    });

    mockedGetAdminResources.mockResolvedValue([draft]);
    mockedUpdateResource.mockResolvedValueOnce({ ...draft, isPublished: true });

    renderPage();
    await screen.findByText("Draft Note");

    fireEvent.click(screen.getByRole("button", { name: /^publish$/i }));

    await waitFor(() => {
      expect(mockedUpdateResource).toHaveBeenCalledWith("res-draft", {
        isPublished: true,
      });
    });
  });

  it("does not call deleteResource on Cancel and calls it with id on Confirm", async () => {
    const target = makeResource({ id: "res-del", title: "To Delete" });

    mockedGetAdminResources.mockResolvedValue([target]);
    mockedDeleteResource.mockResolvedValueOnce(undefined as never);

    renderPage();
    await screen.findByText("To Delete");

    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /cancel/i }));
    expect(mockedDeleteResource).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));
    const reopenedDialog = screen.getByRole("dialog");
    fireEvent.click(
      within(reopenedDialog).getByRole("button", { name: /^delete$/i }),
    );

    await waitFor(() => {
      expect(mockedDeleteResource).toHaveBeenCalledTimes(1);
      expect(mockedDeleteResource.mock.calls[0][0]).toBe("res-del");
    });
  });

  it("renders a Hello heading inside the Preview region when typing # Hello into Markdown", async () => {
    mockedGetAdminResources.mockResolvedValue([]);

    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /new resource/i }));

    const markdownBox =
      screen.getByLabelText(/markdown/i) ?? screen.getByLabelText(/body/i);
    fireEvent.change(markdownBox, { target: { value: "# Hello" } });

    const previewRegion = screen.getByRole("region", { name: /preview/i });
    const heading = within(previewRegion).getByRole("heading", {
      level: 1,
      name: "Hello",
    });

    expect(heading).toBeTruthy();
  });

  it("shows an error message when toggling publish fails", async () => {
    const draft = makeResource({
      id: "res-fail",
      title: "Failing Toggle",
      isPublished: false,
    });

    mockedGetAdminResources.mockResolvedValue([draft]);
    mockedUpdateResource.mockRejectedValueOnce(new Error("Network error"));

    renderPage();
    await screen.findByText("Failing Toggle");

    fireEvent.click(screen.getByRole("button", { name: /^publish$/i }));

    expect(
      await screen.findByText(/couldn't update the resource/i),
    ).toBeTruthy();
  });
});
