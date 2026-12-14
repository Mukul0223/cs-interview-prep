import {
  keepPreviousData,
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createQuestion,
  updateQuestion,
  deactivateQuestion,
  getAdminQuestions,
} from "./adminQuestions";
import type { QuestionFilters, UpdateQuestionInput } from "./adminQuestions";
import { queryKeys } from "./queryKeys";

function invalidateQuestionCaches(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.questions }),
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories }),
    queryClient.invalidateQueries({ queryKey: queryKeys.categories }),
  ]);
}

export function useAdminQuestions(filters: QuestionFilters) {
  return useQuery({
    queryKey: queryKeys.admin.questionList(filters),
    queryFn: () => getAdminQuestions(filters),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateQuestionInput }) =>
      updateQuestion(id, input),
    onSuccess: () => {
      return invalidateQuestionCaches(queryClient);
    },
  });
}

export function useCreateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createQuestion,
    onSuccess: () => {
      return invalidateQuestionCaches(queryClient);
    },
  });
}

export function useDeactivateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deactivateQuestion,
    onSuccess: () => {
      return invalidateQuestionCaches(queryClient);
    },
  });
}
