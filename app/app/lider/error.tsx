"use client";

import { PageError } from "@/components/ui/PageError";

export default function LiderError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageError
      error={error}
      reset={reset}
      backHref="/app/lider/dashboard"
      backLabel="Ir al dashboard"
    />
  );
}
