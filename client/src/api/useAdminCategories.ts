import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import {
  createCategory,
  getAdminCategories,
  updateCategory,
} from "./adminCategories";
import { queryKeys } from "./queryKeys";
import type { UpdateCategoryInput } from "./adminCategories";

function invalidateCategoryCaches(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories }),
    queryClient.invalidateQueries({ queryKey: queryKeys.categories }),
  ]);
}

export function useAdminCategories() {
  return useQuery({
    queryKey: queryKeys.admin.categories,
    queryFn: getAdminCategories,
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCategoryInput }) =>
      updateCategory(id, input),
    onSuccess: () => {
      return invalidateCategoryCaches(queryClient);
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      return invalidateCategoryCaches(queryClient);
    },
  });
}
