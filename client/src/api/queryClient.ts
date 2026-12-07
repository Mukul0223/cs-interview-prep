import { QueryClient } from "@tanstack/react-query";
import { ApiRequestError } from "./http";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failureCount, error) => {
        if (error instanceof ApiRequestError && error.status < 500)
          return false;
        return failureCount < 1;
      },
    },
  },
});
