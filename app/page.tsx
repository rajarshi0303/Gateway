import Link from "next/link";
import { SignInButton, SignUpButton, SignOutButton, Show } from "@clerk/nextjs";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-linear-to-br from-zinc-50 via-white to-zinc-100 font-sans dark:from-black dark:via-zinc-950 dark:to-zinc-900">
      <div className="pointer-events-none absolute -top-40 -right-40 h-[500px] w-[500px] rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-500/10" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[500px] w-[500px] rounded-full bg-fuchsia-400/20 blur-3xl dark:bg-fuchsia-500/10" />

      <header className="relative z-10 flex items-center justify-between px-8 py-6 sm:px-16">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50"
        >
          AI Gateway
        </Link>
        <div className="flex items-center gap-4">
          <Show when="signed-out">
            <SignInButton forceRedirectUrl="/dashboard">
              <button className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50">
                Sign in
              </button>
            </SignInButton>
            <SignUpButton forceRedirectUrl="/dashboard">
              <button className="rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
                Sign up
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <Link
              href="/dashboard"
              className="rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              Dashboard
            </Link>
            <SignOutButton redirectUrl="/">
              <button className="text-sm font-medium text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-zinc-50">
                Logout
              </button>
            </SignOutButton>
          </Show>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-8 text-center sm:px-16">
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/60 px-4 py-1.5 text-xs font-medium text-zinc-700 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          Launching soon
        </span>
        <h1 className="max-w-3xl bg-linear-to-b from-black to-zinc-600 bg-clip-text text-5xl font-semibold leading-tight tracking-tight text-transparent dark:from-white dark:to-zinc-400 sm:text-7xl">
          AI Gateway
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          One unified gateway to route, govern, and observe every AI model your
          team uses. Something powerful is on the way.
        </p>
        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
          <Show when="signed-out">
            <SignUpButton forceRedirectUrl="/dashboard">
              <button className="h-12 rounded-full bg-black px-6 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
                Get early access
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <Link
              href="/dashboard"
              className="flex h-12 items-center justify-center rounded-full bg-black px-6 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              Go to Dashboard
            </Link>
          </Show>
        </div>
      </main>

      <footer className="relative z-10 px-8 py-6 text-center text-xs text-zinc-500 dark:text-zinc-500 sm:px-16">
        &copy; {new Date().getFullYear()} AI Gateway. All rights reserved.
      </footer>
    </div>
  );
}
