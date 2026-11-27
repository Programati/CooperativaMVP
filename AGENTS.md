<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project UI skill

For frontend work in this repository, read and follow `.agents/skills/shadcn/SKILL.md`. Respect the project's `components.json` configuration and inspect existing components before adding or updating them.

## Form feedback and notifications

- Show field-specific validation errors next to the relevant inputs, using the project's `Field` validation pattern (`data-invalid` and `aria-invalid`).
- Show submission errors that do not belong to one field as a visible form-level message, not a toast. For authentication failures, use generic wording that does not reveal whether an account exists or which credential was incorrect.
- Use Sonner toasts for brief, non-blocking confirmations after successful actions, such as a welcome message after login.
- Keep important or actionable success details visible in the page. Avoid duplicating the same information in both a persistent success state and a toast.
