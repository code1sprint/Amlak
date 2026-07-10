"use client";

import * as React from "react";
import {
  QueryClient,
  QueryClientProvider,
  isServer,
} from "@tanstack/react-query";

/**
 * Create a properly configured QueryClient.
 *
 * On the server a fresh client is created per request (no shared cache),
 * while on the client a single stable instance is reused via `React.useState`.
 */
function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Avoid immediate refetches on the client after hydration.
        staleTime: 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient(): QueryClient {
  if (isServer) {
    // Server: always make a new query client.
    return makeQueryClient();
  }
  // Browser: reuse the client across renders (HMR safe).
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }
  return browserQueryClient;
}

/**
 * Application-wide providers wrapper.
 *
 * Wraps the tree in a React Query `QueryClientProvider` so that data hooks
 * (`useQuery`, `useMutation`) are available throughout the CRM.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
