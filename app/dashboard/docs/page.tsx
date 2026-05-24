import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "./code-block";

const CONFIG_CODE = `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "http://localhost:5000/openai/v1",
  apiKey: process.env.AI_GATE_API_KEY,
});`;

const CHAT_CODE = `const completion = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    { role: "user", content: "Hello, world!" },
  ],
});

console.log(completion.choices[0].message.content);`;

const STREAM_CODE = `const stream = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [
    { role: "user", content: "Tell me a short story." },
  ],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`;

const HEADERS_CODE = `await openai.chat.completions.create(
  {
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: "Hi" }],
  },
  {
    headers: {
      "X-Feature": "support-bot",
      "X-End-User-Id": "user_12345",
    },
  },
);`;

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: React.ReactNode;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="flex flex-col gap-4 scroll-mt-20">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-zinc-300 bg-white text-xs font-semibold text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
        {n}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <h3 className="text-sm font-semibold text-black dark:text-zinc-50">
          {title}
        </h3>
        <div className="text-sm text-zinc-600 dark:text-zinc-400">
          {children}
        </div>
      </div>
    </div>
  );
}

function ErrorRow({
  status,
  code,
  meaning,
  fix,
}: {
  status: string;
  code: string;
  meaning: string;
  fix: string;
}) {
  return (
    <div className="grid gap-1 rounded-md border border-zinc-200 px-4 py-3 dark:border-zinc-800">
      <div className="flex items-center gap-2">
        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
          {status}
        </span>
        <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
          {code}
        </span>
      </div>
      <p className="text-sm text-black dark:text-zinc-50">{meaning}</p>
      <p className="text-xs text-zinc-600 dark:text-zinc-400">{fix}</p>
    </div>
  );
}

export default async function DocsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-8 py-12">
      <header className="flex flex-col gap-3">
        <span className="font-mono text-xs uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Documentation
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Get started with AI Gate
        </h1>
        <p className="text-base text-zinc-600 dark:text-zinc-400">
          AI Gate is a drop-in replacement for the OpenAI API. Use the
          official OpenAI SDK in your existing code &mdash; only two lines
          change, and you get BYOK, organization-level keys, and request
          logging for free.
        </p>
      </header>

      <Section
        id="what-is"
        title="What is AI Gate?"
      >
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          AI Gate sits between your application and AI providers like OpenAI.
          You store your OpenAI key once in our dashboard (encrypted at rest),
          then issue lightweight gateway keys (
          <code className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-xs dark:bg-zinc-800">
            ag_live_&hellip;
          </code>
          ) to your apps. Every request is logged with model, tokens, and
          latency &mdash; without changing your code.
        </p>
      </Section>

      <Section
        id="setup"
        title="Setup"
        description="Three quick steps before you write a single line of code."
      >
        <div className="flex flex-col gap-6">
          <Step n={1} title="Create your account">
            You&apos;re already signed in. Make sure you have an active
            organization selected in the sidebar &mdash; gateway keys are
            scoped to an organization, not an individual user.
          </Step>

          <Step n={2} title="Add your OpenAI provider key">
            Go to{" "}
            <Link
              href="/dashboard/provider-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              Provider Keys
            </Link>
            , click <span className="font-medium">Add key</span>, and paste
            your OpenAI <code className="font-mono">sk-&hellip;</code> key.
            It&apos;s encrypted (AES-256-GCM) before storage and never shown
            again &mdash; only a preview like{" "}
            <code className="font-mono">sk-&hellip;AB12</code> is visible.
          </Step>

          <Step n={3} title="Generate a gateway API key">
            Go to{" "}
            <Link
              href="/dashboard/api-keys"
              className="font-medium text-black underline underline-offset-4 dark:text-zinc-50"
            >
              API Keys
            </Link>
            , click <span className="font-medium">Create key</span>, and give
            it a name (e.g. <code className="font-mono">production</code>).
            Copy the <code className="font-mono">ag_live_&hellip;</code> key
            from the reveal panel &mdash; this is the only time you&apos;ll
            see it.
          </Step>
        </div>
      </Section>

      <Section
        id="install"
        title="Install the SDK"
        description="AI Gate speaks OpenAI's API natively, so the official SDK works as-is."
      >
        <CodeBlock language="bash" code="npm install openai" />
      </Section>

      <Section
        id="configure"
        title="Configure your client"
        description="Change two lines in your existing OpenAI setup."
      >
        <CodeBlock language="typescript" code={CONFIG_CODE} />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Store your gateway key in <code className="font-mono">.env</code> as{" "}
          <code className="font-mono">AI_GATE_API_KEY</code>. Replace the{" "}
          <code className="font-mono">baseURL</code> with your hosted gateway
          URL in production.
        </p>
      </Section>

      <Section
        id="first-chat"
        title="Your first chat completion"
        description="Standard non-streaming request. Same shape as calling OpenAI directly."
      >
        <CodeBlock language="typescript" code={CHAT_CODE} />
      </Section>

      <Section
        id="streaming"
        title="Streaming responses"
        description="Set stream: true and iterate as chunks arrive. Token usage is logged automatically when the stream ends."
      >
        <CodeBlock language="typescript" code={STREAM_CODE} />
      </Section>

      <Section
        id="analytics-headers"
        title={
          <span className="flex items-center gap-2">
            Optional analytics headers
            <Badge variant="secondary">Coming soon</Badge>
          </span>
        }
        description="Tag requests with extra context so you can slice analytics in the dashboard."
      >
        <CodeBlock language="typescript" code={HEADERS_CODE} />
        <div className="flex flex-col gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <p className="font-medium">Not yet active</p>
          <p>
            These headers are accepted but not yet processed. Once enabled,{" "}
            <code className="font-mono">X-Feature</code> will let you filter
            logs by feature (e.g. <code className="font-mono">support-bot</code>
            ,{" "}
            <code className="font-mono">code-completion</code>) and{" "}
            <code className="font-mono">X-End-User-Id</code> will track
            usage per end user. Safe to start sending now &mdash; they
            won&apos;t break anything.
          </p>
        </div>
      </Section>

      <Section
        id="errors"
        title="Common errors"
        description="AI Gate forwards OpenAI's native error shapes verbatim. Errors originating in the gateway itself look like this:"
      >
        <div className="flex flex-col gap-3">
          <ErrorRow
            status="401"
            code='{ "error": "Invalid or revoked API key." }'
            meaning="Your ag_live_… key is wrong, revoked, or missing from the Authorization header."
            fix="Double-check the value, or re-issue a key in API Keys."
          />
          <ErrorRow
            status="400"
            code='{ "error": { "code": "missing_provider_key" } }'
            meaning="Your organization hasn't stored an OpenAI key yet."
            fix="An admin needs to add one under Provider Keys."
          />
          <ErrorRow
            status="404"
            code='{ "error": { "code": "model_not_found" } }'
            meaning="OpenAI doesn't recognize the model id you sent."
            fix="Check the model name (e.g. gpt-4o-mini, gpt-4o, o1-mini). This error comes straight from OpenAI."
          />
          <ErrorRow
            status="502"
            code='{ "error": { "type": "gateway_error" } }'
            meaning="The gateway couldn't reach OpenAI (network failure)."
            fix="Retry. If persistent, check the gateway server logs."
          />
        </div>
      </Section>

      <footer className="border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Anything in the OpenAI SDK that we don&apos;t list here just works
          &mdash; tool calling, JSON mode, vision, structured outputs. AI Gate
          forwards requests and responses verbatim, only swapping the API key
          and logging usage.
        </p>
      </footer>
    </main>
  );
}
