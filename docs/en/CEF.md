# CEF

The in-game user interface for the RAGE server, built with React and Vite. It runs inside the game's embedded browser (CEF) and talks to the game client through `rage-rpc`.

The UI does not call the API directly in the code covered here. It sends requests to the game client.

## Stack

- React 19, TypeScript, Vite
- Tailwind CSS 4, with UI components in `@/components/ui`
- React Router (`HashRouter`)
- Redux Toolkit
- React Hook Form with Zod
- `rage-rpc`

## Getting started

From the project root:

```bash
pnpm install
pnpm dev:cef
```

You can also run `pnpm dev` inside `_cef`. Open the URL that Vite prints (Vite's default is http://localhost:5173).

## Build and configuration

- **Output:** `pnpm build` writes to `../client_packages/cef`. That folder is emptied on every build, so don't keep anything else there.
- **Shared code:** `@shared` points to `../_shared`. The dev server is allowed to read from it.
- **Local code:** `@` points to `./src`.
- **Browser target:** CSS is processed with Lightning CSS for Chrome 103.

## Scripts

These run inside `_cef`. From the project root, `pnpm dev:cef` runs `dev`, and `pnpm build` and `pnpm lint` run the script of the same name in every package, including this one.

| Command          | Description                       |
| ---------------- | --------------------------------- |
| `pnpm dev`       | Start the Vite dev server         |
| `pnpm build`     | Type-check and build              |
| `pnpm preview`   | Preview the build                 |
| `pnpm typecheck` | Type-check without emitting files |
| `pnpm lint`      | Lint with ESLint                  |
| `pnpm format`    | Format with Prettier              |

## Developing in a normal browser

Outside the game there is no global `mp` object. `src/lib/mp` provides a mock when it is missing. It is imported first in the entry file; keep it that way.

The mock logs `mp.trigger`, `mp.invoke` and `mp.callProc` calls to the console. It does not simulate the game client or the API, so requests such as login get no real answer.

In development you can show a test notification from the browser console:

```js
notify();
notify({ text: "Saved", duration: 6 });
```

## Routes

Because of `HashRouter`, routes follow a `#` in the URL, for example `/#/auth`.

| Path                | Screen                |
| ------------------- | --------------------- |
| `/`                 | Nothing               |
| `/auth`             | Log in and sign up    |
| `/auth/verify`      | Email verification    |
| `/character-create` | Character creation    |
| `/character-select` | Character selection   |
| `/spawn-select`     | Spawn point selection |

All routes are children of `Master` (`App.tsx`), which registers the global RPC handlers and renders the notification host.

## Communication with the game client

Event names and types shared between projects are imported from `@shared`.

### Handled by the UI (game client calls these)

| Event                           | Payload         | Effect                       |
| ------------------------------- | --------------- | ---------------------------- |
| `cef:navigateTo`                | `{ to, state }` | Navigates, replacing history |
| `executeRpc`                    | Redux action    | Dispatches it to the store   |
| `AuthClientEvents.SaveSession`  | `{ token }`     | Stores the session token     |
| `AuthClientEvents.ClearSession` | none            | Removes the session token    |

### Sent by the UI

| Event                           | Payload                                 | When                           |
| ------------------------------- | --------------------------------------- | ------------------------------ |
| `cef:ready`                     | none                                    | `Master` has mounted           |
| `cef:log`                       | message                                 | Startup, errors, rejections    |
| `AuthApiEventNames.SignIn`      | `{ username, password, remember }`      | Log in form                    |
| `AuthApiEventNames.SignUp`      | `{ username, email, password, repass }` | Sign up form                   |
| `AuthApiEventNames.VerifyEmail` | code                                    | Verification form              |
| `AuthApiEventNames.ResendCode`  | none                                    | Resend button                  |
| `AuthApiEventNames.Resume`      | token                                   | Auth screen, if a token exists |

To listen for an event inside a component, use the `useRpcEvent(name, handler)` hook. It unregisters when the component unmounts.

## Authentication screens

- **Auto-resume:** `useAutoResume` tries the stored token once per page load.
- **Session token:** kept in `localStorage` under `auth.sessionToken`.
- **Validation:** forms use the rules in `AuthRules` from `@shared`.
- **Verification:** `/auth/verify` accepts `{ email, cooldown }` as route state. The resend cooldown defaults to 60 seconds.
- **After verification:** navigating to `/auth` with `{ verified: true }` shows a success notice. `{ screen: "signUp" }` opens the sign up form.

## State

The Redux store is created by `setupStore()`. The `notifications` slice shows at most 5 active notifications per position; older ones are closed first.

Use `useAppDispatch` and `useAppSelector` instead of the untyped React Redux hooks.
