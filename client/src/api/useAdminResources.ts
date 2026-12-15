import {
  useMutation,
  useQueryClient,
  useQuery,
  type QueryClient,
} from "@tanstack/react-query";
import {
  getAdminResources,
  createResource,
  updateResource,
  deleteResource,
  type UpdateResourceInput,
} from "./adminResources";
import { queryKeys } from "./queryKeys";

function invalidateResourceCaches(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.resources }),
    queryClient.invalidateQueries({ queryKey: queryKeys.resources }),
  ]);
}

export function useAdminResources() {
  return useQuery({
    queryKey: queryKeys.admin.resources,
    queryFn: getAdminResources,
  });
}

export function useCreateResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createResource,
    onSuccess: () => {
      return invalidateResourceCaches(queryClient);
    },
  });
}

export function useUpdateResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateResourceInput }) =>
      updateResource(id, input),
    onSuccess: () => {
      return invalidateResourceCaches(queryClient);
    },
  });
}

export function useDeleteResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteResource,
    onSuccess: () => {
      return invalidateResourceCaches(queryClient);
    },
  });
}
