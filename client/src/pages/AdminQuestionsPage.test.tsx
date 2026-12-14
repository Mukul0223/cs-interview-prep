// @vitest-environment jsdom
import { useState, type ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import * as adminQuestionsApi from "../api/adminQuestions";
import type { AdminCategory } from "../api/adminCategories";
import * as useAdminCategoriesModule from "../api/useAdminCategories";
import { ApiRequestError } from "../api/http";
import { AdminQuestionsPage } from "./AdminQuestionsPage";

vi.mock("../api/adminQuestions");
vi.mock("../api/useAdminCategories");

const mockedQuestionsApi = vi.mocked(adminQuestionsApi);
const mockedUseAdminCategories = vi.mocked(useAdminCategoriesModule);

const sampleCategories: AdminCategory[] = [
  {
    id: "cat-1",
    slug: "javascript",
    name: "JavaScript",
    description: "Core language and runtime questions",
    sortOrder: 1,
    isActive: true,
    questionCount: 1,
  },
  {
    id: "cat-2",
    slug: "databases",
    name: "Databases",
    description: "Relational and index design questions",
    sortOrder: 2,
    isActive: true,
    questionCount: 1,
  },
];

const sampleQuestions: adminQuestionsApi.AdminQuestion[] = [
  {
    id: "q-1",
    categoryId: "cat-1",
    categorySlug: "javascript",
    prompt: "What is a closure?",
    explanation: "A function bundled with its lexical environment.",
    difficulty: "MEDIUM",
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    options: [
      {
        id: "opt-1",
        position: 0,
        text: "Lexical scope bundle",
        isCorrect: true,
      },
      { id: "opt-2", position: 1, text: "A CSS rule", isCorrect: false },
    ],
  },
  {
    id: "q-2",
    categoryId: "cat-2",
    categorySlug: "databases",
    prompt: "What does ACID stand for?",
    explanation: "Atomicity, Consistency, Isolation, Durability.",
    difficulty: "EASY",
    isActive: false,
    createdAt: "2026-01-02T00:00:00Z",
    options: [
      {
        id: "opt-3",
        position: 0,
        text: "Transaction guarantees",
        isCorrect: true,
      },
      { id: "opt-4", position: 1, text: "Index compression", isCorrect: false },
    ],
  },
];

function renderPage(initialEntries: string[] = ["/admin/questions"]) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    const [client] = useState(() => queryClient);
    return (
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
      </QueryClientProvider>
    );
  }

  return {
    queryClient,
    ...render(<AdminQuestionsPage />, { wrapper: Wrapper }),
  };
}

beforeAll(() => {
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
});

beforeEach(() => {
  vi.resetAllMocks();
  mockedUseAdminCategories.useAdminCategories.mockReturnValue({
    data: sampleCategories,
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  } as unknown as ReturnType<
    typeof useAdminCategoriesModule.useAdminCategories
  >);
});

afterEach(() => {
  cleanup();
});

describe("AdminQuestionsPage", () => {
  it("6. shows prompts, category slug, difficulty label, and Active or Inactive status", async () => {
    mockedQuestionsApi.getAdminQuestions.mockResolvedValue({
      questions: sampleQuestions,
      page: 1,
      pageSize: 20,
      total: 2,
    });

    renderPage();

    const table = await screen.findByRole("table");
    const inTable = within(table);

    expect(inTable.getByText("What is a closure?")).toBeTruthy();
    expect(inTable.getByText("javascript")).toBeTruthy();
    expect(inTable.getByText("Medium")).toBeTruthy();
    expect(inTable.getByText("Active")).toBeTruthy();

    expect(inTable.getByText("What does ACID stand for?")).toBeTruthy();
    expect(inTable.getByText("databases")).toBeTruthy();
    expect(inTable.getByText("Easy")).toBeTruthy();
    expect(inTable.getByText("Inactive")).toBeTruthy();
  });

  it("7. filters by category with page 1 and paginates to page 2 on Next", async () => {
    mockedQuestionsApi.getAdminQuestions.mockResolvedValue({
      questions: sampleQuestions,
      page: 1,
      pageSize: 1,
      total: 2,
    });

    renderPage();

    await screen.findByText("What is a closure?");

    const categorySelect = screen.getByLabelText(
      /category/i,
    ) as HTMLSelectElement;
    fireEvent.change(categorySelect, { target: { value: "databases" } });

    await waitFor(() => {
      expect(mockedQuestionsApi.getAdminQuestions).toHaveBeenLastCalledWith({
        page: 1,
        category: "databases",
      });
    });

    const nextButton = screen.getByRole("button", {
      name: /next/i,
    }) as HTMLButtonElement;
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(mockedQuestionsApi.getAdminQuestions).toHaveBeenLastCalledWith({
        page: 2,
        category: "databases",
      });
    });
  });

  it("8. creates a question with clean { text, isCorrect } options and refetches the list", async () => {
    mockedQuestionsApi.getAdminQuestions.mockResolvedValue({
      questions: sampleQuestions,
      page: 1,
      pageSize: 20,
      total: 2,
    });
    mockedQuestionsApi.createQuestion.mockResolvedValue({
      id: "q-3",
      categoryId: "cat-1",
      categorySlug: "javascript",
      prompt: "New question prompt",
      explanation: "New explanation",
      difficulty: "MEDIUM",
      isActive: true,
      createdAt: "2026-01-03T00:00:00Z",
      options: [
        { id: "opt-5", position: 0, text: "First choice", isCorrect: true },
        { id: "opt-6", position: 1, text: "Second choice", isCorrect: false },
      ],
    });

    renderPage();
    await screen.findByText("What is a closure?");

    const initialListCalls =
      mockedQuestionsApi.getAdminQuestions.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: /new question/i }));

    // Index 0 is the filter bar's Category select; index 1 is the form's Category select
    const categorySelects = screen.getAllByLabelText(
      /category/i,
    ) as HTMLSelectElement[];
    fireEvent.change(categorySelects[1], { target: { value: "cat-1" } });

    fireEvent.change(screen.getByLabelText(/prompt/i), {
      target: { value: "New question prompt" },
    });
    fireEvent.change(screen.getByLabelText(/explanation/i), {
      target: { value: "New explanation" },
    });

    fireEvent.change(screen.getByLabelText("Option 1"), {
      target: { value: "First choice" },
    });
    fireEvent.change(screen.getByLabelText("Option 2"), {
      target: { value: "Second choice" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create question/i }));

    await waitFor(() => {
      expect(mockedQuestionsApi.createQuestion).toHaveBeenCalledTimes(1);
    });

    const submittedPayload = mockedQuestionsApi.createQuestion.mock.calls[0][0];
    expect(submittedPayload).toEqual({
      categoryId: "cat-1",
      prompt: "New question prompt",
      explanation: "New explanation",
      difficulty: "MEDIUM",
      options: [
        { text: "First choice", isCorrect: true },
        { text: "Second choice", isCorrect: false },
      ],
    });
    for (const opt of submittedPayload.options) {
      expect("key" in opt).toBe(false);
    }

    await waitFor(() => {
      expect(
        mockedQuestionsApi.getAdminQuestions.mock.calls.length,
      ).toBeGreaterThan(initialListCalls);
    });
  });

  it("9. displays VALIDATION_ERROR for options beside the options editor", async () => {
    mockedQuestionsApi.getAdminQuestions.mockResolvedValue({
      questions: sampleQuestions,
      page: 1,
      pageSize: 20,
      total: 2,
    });
    mockedQuestionsApi.createQuestion.mockRejectedValue(
      new ApiRequestError({
        status: 400,
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          {
            field: "options",
            message: "At least two distinct options required",
          },
        ],
      }),
    );

    renderPage();
    await screen.findByText("What is a closure?");

    fireEvent.click(screen.getByRole("button", { name: /new question/i }));

    const categorySelects = screen.getAllByLabelText(
      /category/i,
    ) as HTMLSelectElement[];
    fireEvent.change(categorySelects[1], { target: { value: "cat-1" } });

    fireEvent.change(screen.getByLabelText(/prompt/i), {
      target: { value: "Prompt text" },
    });
    fireEvent.change(screen.getByLabelText(/explanation/i), {
      target: { value: "Explanation text" },
    });

    fireEvent.change(screen.getByLabelText("Option 1"), {
      target: { value: "Same" },
    });
    fireEvent.change(screen.getByLabelText("Option 2"), {
      target: { value: "Same" },
    });

    fireEvent.click(screen.getByRole("button", { name: /create question/i }));

    const alertText = await screen.findByText(
      "At least two distinct options required",
    );
    expect(alertText.getAttribute("role")).toBe("alert");
  });

  it("10. shows QUESTION_HAS_ANSWERS message in the form", async () => {
    mockedQuestionsApi.getAdminQuestions.mockResolvedValue({
      questions: sampleQuestions,
      page: 1,
      pageSize: 20,
      total: 2,
    });
    mockedQuestionsApi.updateQuestion.mockRejectedValue(
      new ApiRequestError({
        status: 409,
        code: "QUESTION_HAS_ANSWERS",
        message: "Question already has learner answers and cannot be edited",
      }),
    );

    renderPage();
    await screen.findByText("What is a closure?");

    const editButtons = screen.getAllByRole("button", { name: /edit/i });
    fireEvent.click(editButtons[0]);

    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    const serverMsg = await screen.findByText(
      "Question already has learner answers and cannot be edited",
    );
    expect(serverMsg.getAttribute("role")).toBe("alert");
  });

  it("11. does not call deactivateQuestion on Cancel, and calls it with id on Confirm", async () => {
    mockedQuestionsApi.getAdminQuestions.mockResolvedValue({
      questions: sampleQuestions,
      page: 1,
      pageSize: 20,
      total: 2,
    });
    mockedQuestionsApi.deactivateQuestion.mockResolvedValue(undefined as never);

    renderPage();
    const table = await screen.findByRole("table");

    // Open dialog from the table row's Deactivate button
    fireEvent.click(within(table).getByRole("button", { name: /deactivate/i }));

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /cancel/i }));

    expect(mockedQuestionsApi.deactivateQuestion).not.toHaveBeenCalled();

    // Re-open dialog and confirm
    fireEvent.click(within(table).getByRole("button", { name: /deactivate/i }));
    const reopenedDialog = screen.getByRole("dialog");
    fireEvent.click(
      within(reopenedDialog).getByRole("button", { name: /deactivate/i }),
    );

    await waitFor(() => {
      expect(mockedQuestionsApi.deactivateQuestion).toHaveBeenCalledTimes(1);
      expect(mockedQuestionsApi.deactivateQuestion).toHaveBeenCalledWith(
        "q-1",
        expect.anything(),
      );
    });
  });
});
