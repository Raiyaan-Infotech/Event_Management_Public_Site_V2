'use client';

import { useEffect } from 'react';

/**
 * Shown when a tenant page throws while rendering (usually the site API being
 * unreachable). Same look as not-found.tsx, and just as generic.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-6">
      <div className="text-center">
        <h1 className="text-[26px] font-black tracking-tight text-slate-900">Something went wrong</h1>
        <p className="mx-auto mt-2 max-w-md text-[14px] font-medium leading-6 text-slate-500">
          This page couldn&apos;t be loaded right now. Please try again in a moment.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-slate-900 px-5 text-[14px] font-bold text-white transition-colors hover:bg-slate-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-slate-300"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
