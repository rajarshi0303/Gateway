import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Forbidden() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50 px-4 text-center dark:bg-black">
      <h1 className="text-2xl font-semibold">403 — Forbidden</h1>
      <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
        You don&apos;t have permission to view this page. Ask an organization admin if you
        believe this is a mistake.
      </p>
      <Button asChild>
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </div>
  );
}
