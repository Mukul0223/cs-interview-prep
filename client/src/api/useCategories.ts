import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "./queryKeys";
import { getCategories } from "./categories";

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: getCategories,
  });
}
