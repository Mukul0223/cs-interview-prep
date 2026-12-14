import type { AdminQuestion } from "../api/adminQuestions";
import { Button } from "./Button";

export type QuestionTableProps = {
  questions: AdminQuestion[];
  busyId?: string | null;
  onEdit: (question: AdminQuestion) => void;
  onDeactivate: (question: AdminQuestion) => void;
  onReactivate: (question: AdminQuestion) => void;
};

export function QuestionTable({
  questions,
  busyId = null,
  onEdit,
  onDeactivate,
  onReactivate,
}: QuestionTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">Admin Questions</caption>
        <thead>
          <tr className="border-b border-muted text-muted">
            <th scope="col" className="py-2 pr-4 font-medium">
              Question
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Difficulty
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Status
            </th>
            <th scope="col" className="py-2 pl-4 text-right font-medium">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {questions.length === 0 ? (
            <tr>
              <td colSpan={4} className="py-6 text-center text-muted">
                No questions found.
              </td>
            </tr>
          ) : (
            questions.map((question) => {
              const isRowBusy = busyId === question.id;

              return (
                <tr key={question.id} className="border-b border-muted/50">
                  <td className="py-3 pr-4">
                    <div className="font-medium text-ink">
                      {question.prompt}
                    </div>
                    <div className="text-xs text-muted">
                      {question.categorySlug}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink">{question.difficulty}</td>
                  <td className="px-4 py-3 text-ink">
                    {question.isActive ? "Active" : "Inactive"}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        disabled={isRowBusy}
                        onClick={() => onEdit(question)}
                      >
                        Edit
                      </Button>
                      {question.isActive ? (
                        <Button
                          disabled={isRowBusy}
                          onClick={() => onDeactivate(question)}
                        >
                          {isRowBusy ? "Working..." : "Deactivate"}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() => onReactivate(question)}
                        >
                          {isRowBusy ? "Working..." : "Reactivate"}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
