"use client";

import { PageError } from "@/components/ui/PageError";

export default function SuperadminError({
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
      backHref="/app/superadmin/dashboard"
      backLabel="Ir al dashboard"
    />
  );
}
