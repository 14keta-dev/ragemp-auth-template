# Server

The RAGE:MP server side of the game (`_server`). It talks to the `_api` over HTTP, to the client through events and to the CEF UI through `rage-rpc`.

This file covers the entry file, types, environment, `utils` (API client, notifications, scene capture, position log), the player stages, event handling (`BaseEventHandler`, `EventBus`), `Auth`, `CharacterCreation`, `CharacterSelect`, `SpawnSelect` and the `playerQuit` handlers.

## Entry file

Imports the feature modules, in this order:

`CharacterCreation`, `utils`, `Auth`, `CharacterSelect`, `events`, `SpawnSelect`.

## Types

The global `PlayerMp` is extended:

| Field          | Type                                | Meaning                                                                                                                 |
| -------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `_id`          | `number \| null`                    | Not used in the code shown                                                                                              |
| `accountId`    | `string?`                           | Account of the signed-in player. Set by the auth session after sign-in, and reset when an auth session is created       |
| `characterIds` | `number[]?`                         | Ids of the player's characters. Set by `CharacterSelectHandler`. Reset when an auth session is created                  |
| `eventBus`     | `EventBus` (from `_shared`)         | Not used in the code shown (see [EventBus](#eventbus))                                                                  |
| `character`    | `{ id, slot, name, surname, sex }?` | The character in the world. `sex` is `"male"` or `"female"`. Set by `enterWorld`. Reset when an auth session is created |

`player.character` being set is what marks a player as **in game** (see [Player stages](#player-stages)). The only code shown that clears it is the start of an auth session.

`RPCEvent` is also declared globally: `{ environment, id?, player? }`.

## Environment

`env.ts` loads `_server/.env`, relative to the working directory of the process. A failed load is logged with `dotenv failed:`, and the schema check then decides if the server can start. Invalid values throw `Invalid environment variables` with a list of the fields.

| Variable     | Rule                                  | Default                 |
| ------------ | ------------------------------------- | ----------------------- |
| `NODE_ENV`   | `development`, `test` or `production` | `development`           |
| `SERVER_KEY` | A string of at least 1 character      | none, required          |
| `API_URL`    | A string                              | `http://127.0.0.1:3001` |

The API client is stricter: it throws at import time if `SERVER_KEY` has fewer than 32 characters.

## Utils

### API client (`api`)

A small HTTP client for the `_api`, built on `node-fetch`.

- The base URL is `API_URL` without trailing slashes. Paths get a leading `/` if they have none.
- Every request sends `x-server-key` and `accept: application/json`. A body is sent as JSON.
- Query values that are `null` or `undefined` are skipped.
- The default timeout is 10 s (`timeoutMs` overrides it).
- The result is the `data` field of the response, or `undefined` for status 204.

| Method                                                              | Description                                                 |
| ------------------------------------------------------------------- | ----------------------------------------------------------- |
| `api.get(path, opts?)`                                              | GET                                                         |
| `api.post(path, body?, opts?)`, `put`, `patch`                      | Request with a JSON body                                    |
| `api.delete(path, opts?)`                                           | DELETE                                                      |
| `api.setToken(player, token)`, `getToken`, `hasToken`, `clearToken` | Access token per player, stored in memory by `player.id`    |
| `api.onSessionExpired(handler)`                                     | Adds a handler called with the player on an expired session |

**Options** (`RequestOptions`): `player`, `token`, `query`, `timeoutMs`.

- With `player`, the stored token of that player is sent as `Authorization: Bearer`. If the player has none, an `ApiError` 401 is thrown and **no request is made**. `player` wins over `token`.
- With only `token`, that token is sent.
- With neither, only the server key is sent.

**Errors** (`ApiError`): `status`, `body` (`ApiErrorBody`) and the getters `requestId`, `isUnauthorized` (401), `isForbidden` (403), `isNetworkError` (status 0) and `fieldErrors`.

- Network errors and timeouts become status 0, and details are logged with `[api]`.
- Any non-2xx status throws with the message from the body, or `METHOD path -> status`.
- A 401 on a request that used a **stored token** deletes that token and calls every `onSessionExpired` handler. A 401 with `token` or with no token does not.

`isApiError(e)` is the type guard. `attempt(promise)` returns `{ ok: true, data }` or `{ ok: false, error }` for an `ApiError`, and rethrows anything else.

### Notifications

`showNotify(player, type, text, duration = 4, position = TopRight, label = type)` calls the browser of the player with `rpc.callBrowsers(player, "executeRpc", NotifyApi.show({...}))`.

The event `notify:show` (priority 2) calls `showNotify` for the player who sent it, with the arguments of the client. It can only show a message to the sender.

### Scene capture

The client sends the code of the scene capture tool with `sceneCapture:sync`.

- The text is ignored unless it is a string of at most 500,000 characters.
- It is written to `scene_capture_<socialClub>.txt` in the working directory. Characters other than letters, digits, `_` and `-` in the Social Club name become `_`.
- The first write of a session first copies an existing file to `scene_capture_<socialClub>_<timestamp>.txt`. The record is cleared when the player quits.
- Write errors are logged with `[SceneCapture]`.
- **The handler returns at once when `NODE_ENV` is `development`**, so the file is written only in other environments.
- There is no permission check.

### Position log

`pos:log` (F5 on the client) logs `[Pos] <name> x, y, z, heading` to the server console. There is no permission check.

## Player stages

`stageOf(player)` finds the stage from the state of the handlers, in this order:

| Stage     | When                                             |
| --------- | ------------------------------------------------ |
| `ingame`  | `player.character` is set                        |
| `creator` | A character editor service exists for the player |
| `select`  | A character select service exists for the player |
| `spawn`   | A spawn select entry exists for the player       |
| `auth`    | None of the above                                |

The auth session is not checked by `stageOf`. `auth` is only the fallback. CharacterSelect uses `stageOf` to accept its client events only in the `select` stage.

Normal path: `auth` → `select` → `spawn` → `ingame`. Without characters, or with Create: `auth`/`select` → `creator` → `ingame`.

## Event handling

Both classes are in `_shared`.

### BaseEventHandler and BaseEvent

Most handlers listen to RAGE:MP events (`playerJoin`, `playerQuit`, and the custom events) through `BaseEventHandler`.

| Method                                   | Description                                                                                                                                                                                                      |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BaseEventHandler.get(name)`             | Returns the `BaseEvent` of that name. The first call creates it and adds **one** `mp.events.add` listener for the name. That listener passes all arguments to the handlers of the event                          |
| `BaseEventHandler.unregisterEvent(name)` | Deletes the `BaseEvent` with all its handlers. The `mp.events` listener stays, so the event does nothing until `get(name)` is called again. That creates an empty `BaseEvent` and does not add a second listener |
| `BaseEventHandler.getAllEvents()`        | The names of all events that have a `BaseEvent`                                                                                                                                                                  |

`BaseEvent`:

- `addHandler(handler, priority = 100)`. The same function added twice is ignored, even with another priority.
- **A higher priority runs first.** Handlers with the same priority run in the order they were added.
- There is no method to remove a single handler. Only `unregisterEvent` removes them, all at once.
- `executeHandlers(...args)` runs the handlers one after another, on a copy of the list. Return values are ignored.
- A handler that throws is logged as `[event] handler for "<name>" failed` and the next handler still runs. A handler that returns a promise is **not awaited**, so the next handler starts at once. A rejection is logged as `[event] async handler for "<name>" failed`. Errors are written with `mp.console.logError` if it exists, otherwise with `console.error`.

Priorities used in the code shown:

| Priority | Used by                                            |
| -------- | -------------------------------------------------- |
| 2        | `notify:show`                                      |
| 1        | Auth: `auth:startsession` and the `auth::` events  |
| 0        | `playerJoin` (Auth), `playerQuit` (Auth, `events`) |

### EventBus

An in-memory bus. The type of `PlayerMp.eventBus`, but no code shown uses it. Sync and async handlers are kept in separate lists per name.

| Method                                         | Description                                                                                                                            |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `register(name, handler, priority = 100)`      | Adds a sync handler. The same function can be added more than once                                                                     |
| `registerAsync(name, handler, priority = 100)` | Adds an async handler                                                                                                                  |
| `call(name, ...args)`                          | Runs the sync handlers one after another and returns the results that are not `null` or `undefined`                                    |
| `callAsync(name, ...args)`                     | Starts all async handlers at once and waits for all of them with `Promise.all`. Returns the results that are not `null` or `undefined` |
| `unregister(name, handler)`                    | Removes the first match of the handler from the sync list and from the async list                                                      |

- **A lower priority runs first.** This is the opposite of `BaseEvent`.
- For `callAsync` the priority only decides the order in which the handlers are started.
- If a handler throws (`call`) or rejects (`callAsync`), the error is logged as `EventBus error:` or `EventBus error callAsync:` and the call returns `[]`. With `call`, the handlers after the failing one are not run, and the results of the earlier ones are lost.

## Auth

Signs the player in before anything else. One `AuthSession` per player holds the state of the sign-in, calls the `_api` and the client, and at the end hands the player over to [CharacterSelect](#characterselect). The client and CEF sides are described in the client and `_cef` READMEs.

### Files

| File             | Responsibility                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| `index`          | Registers the events                                                                                  |
| `sessionHandler` | `AuthSessionHandler`: one session per player                                                          |
| `session`        | `AuthSession`: the state, the limits and the actions                                                  |
| `bridge`         | `AuthClientBridge`: calls to the client, notifications and kick                                       |
| `authApi`        | `AuthApi`: the HTTP calls to `/auth/...` and `bindAccessToken`                                        |
| `authErros`      | `describeApiError`: the text and the flood rule for an API error (the file name is spelled like this) |
| `validator`      | `validateLogin`, `validateRegister`, `validateVerifyCode`, `isSessionToken`                           |
| `payload`        | `parseJson` and `asString`                                                                            |
| `onlineAccounts` | `OnlineAccounts`: which player holds which account                                                    |
| `config`         | Times and limits                                                                                      |
| `messages`       | `AuthText`: texts shown to the player                                                                 |
| `status`         | `AuthStatus`: `Success`, `Timeout`, `Flood`                                                           |
| `types`          | Request and result types of the API                                                                   |

From `_shared`: `AuthClientEvents`, `AuthServerEvents`, `AuthApiEventNames`, `AuthApiSignInData`, `AuthApiSignUpData` and `AuthRules`.

### What the server expects from the client

- `auth:startsession` is sent when the player should see the sign-in UI.
- The five `auth::` events below are sent with the formats in the table. Anything else is treated as invalid.
- A session token received with `auth:saveSession` is meant to be sent back later with `auth::resume`. Where the client and the CEF keep it is described in their READMEs.
- `auth:success` is the last auth event the server sends. Character select (or the character editor) follows from the server.

### Client to server

Registered through `BaseEventHandler.get(event).addHandler(handler, priority)` (see [Event handling](#event-handling)). The handler gets `(player, ...args)`. A higher priority runs first.

Every `auth::` event is ignored without a message if the player has **no auth session** (for example after sign-in has finished).

| Event               | Priority | Arguments                                           | Handler                                                                              |
| ------------------- | -------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `playerJoin`        | 0        | none                                                | Creates the session                                                                  |
| `auth:startsession` | 1        | none                                                | Creates or gets the session and calls `show()`. Ignored if `player.accountId` is set |
| `auth::signIn`      | 1        | JSON string `{ username, password, remember? }`     | `onPlayerTryLogin`                                                                   |
| `auth::signUp`      | 1        | JSON string `{ username, password, repass, email }` | `onPlayerTryRegister`                                                                |
| `auth::verifyEmail` | 1        | the code as a string, trimmed at both ends          | `onPlayerTryVerify`                                                                  |
| `auth::resume`      | 1        | the session token as a string                       | `onPlayerTryResume`                                                                  |
| `auth::resendCode`  | 1        | none                                                | `onPlayerTryResend`                                                                  |
| `playerQuit`        | 0        | none                                                | See [Cleanup on quit](#cleanup-on-quit)                                              |

**Payload rules** (`parseJson`, `asString`):

- The JSON string of `signIn` and `signUp` is accepted only if it is a string of at most `maxPayloadChars` (1024) that parses to an object (not an array, not `null`). Otherwise the session counts a **failure** (`reportTampering`).
- Missing or non-string fields become `""`. `remember` counts only when it is exactly `true`.
- The verify code and the resume token have no length limit before validation, but the patterns in [Rules](#rules) are anchored.

### Server to client (`AuthClientEvents`)

| Event                 | Arguments            | Sent when                                                                                                      |
| --------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `auth:clientpreset`   | none                 | `show()`                                                                                                       |
| `auth:verifyRequired` | `email, cooldownSec` | `show()` with a pending verification, after sign up, and after a successful resend                             |
| `auth:verified`       | none                 | The code was accepted                                                                                          |
| `auth:success`        | none                 | Sign-in finished, just before `startCharacterFlow`                                                             |
| `auth:saveSession`    | `token`              | The login result has a `sessionToken`                                                                          |
| `auth:clearSession`   | none                 | The stored token is invalid, or a plain login should forget the device (see [Session tokens](#session-tokens)) |

Errors are shown as an error notification at the bottom for 4 s, with the label `Error`. All calls to the client are skipped when the player no longer exists.

### Session handler

| Method                               | Description                                                                                                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuthSessionHandler.create(player)`  | Returns the existing session if it belongs to this player object. Otherwise disposes the old one with the same id, creates a new one and stores it by `player.id` |
| `AuthSessionHandler.get(player)`     | Returns the session only if `session.player === player`, so a reused id does not give a new player the old session                                                |
| `AuthSessionHandler.dispose(player)` | Disposes the session of this player, if any                                                                                                                       |

A session removes itself from the handler when it ends.

### Session lifecycle

1. **Created** on `playerJoin`, or on `auth:startsession` if there is none. The constructor sets `player.accountId`, `player.character` and `player.characterIds` to `undefined` and starts a deadline of `authTimeoutMs` (10 min).
2. **`show()`** sends `auth:clientpreset` and, if a verification is pending, `auth:verifyRequired` with the remaining cooldown. It does nothing if the session is finished or the player is gone, if the last call was less than `showMinIntervalMs` (1 s) ago, or after `maxShowsPerSession` (20) calls.
3. **Actions** (sign in, sign up, verify, resend, resume) run one at a time. While one is running, or after the session finished, a new action is dropped **without a message or a failure**. An unexpected error is logged with `[auth] unexpected error` and shows `Something went wrong`.
4. **Ends** with one of the statuses below, or silently through `dispose()` on `playerQuit`.

| Status    | What happens                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| `Success` | `auth:success` is sent, then `startCharacterFlow(player, characters)` with the characters of the login result |
| `Timeout` | Error `Auth session timed out`, kick with `bad login` after `kickDelayMs` (5 s)                               |
| `Flood`   | Error `Too many failed attempts, you were kicked`, kick with `bad login` after 5 s                            |

If ending throws, it is logged with `[auth] ending session failed`, the player sees `Something went wrong` and is kicked after 5 s with `login error`. After any end the session is removed from the handler.

**Deadlines:** 10 min from the start of the session. When the first verification starts (sign up) the deadline is replaced by `verifyTimeoutMs` (20 min). A second sign up while a verification is pending does not move the deadline. After a successful verification it is set to 10 min again. A successful sign-in clears it.

**Stale results:** after every API call the session checks that it is not finished and the player still exists. If not, the result is dropped and nothing else happens (no token is stored, nothing is sent to the client).

### Failures

The session counts failures. At `maxFailedAttempts` (10) it ends with `Flood`. The counter is never reset.

| Counts as a failure                                                   | Does **not** count                                           |
| --------------------------------------------------------------------- | ------------------------------------------------------------ |
| An invalid sign-in or sign-up payload                                 | Empty fields, passwords that don't match                     |
| Login with a username over 32 or a password over 72 characters        | `Sign up first...`, resend limit and resend cooldown         |
| Sign up with a username, password or email that fails `AuthRules`     | API errors 429, 403, network errors and 5xx                  |
| A verify code that is not 6 digits                                    | API errors with a field error (400 with a list of fields)    |
| A resume token that is not 64 hex characters, or an API 401 on resume | Any API error on resend, and any non-401 API error on resume |
| API 401, or 400 without field errors, on login, sign up or verify     |                                                              |

### Sign in (`onPlayerTryLogin`)

1. Validation. Empty username or password shows `Enter username and password` (no failure). A username over 32 or a password over 72 characters shows `Invalid username or password` and counts a failure. Login does **not** check the creation rules.
2. `POST /auth/login` with `username`, `password`, `rockstarId` (`player.rgscId`) and `ip`. With `remember` it also sends `rememberMe: true` and `serial`.
3. On an API error: `describeApiError` (see below). On success: [Logged in](#logged-in).

### Sign up (`onPlayerTryRegister`)

1. Validation, in this order: an empty username, password or email shows `Fill in all fields`. Different passwords show `Passwords don't match`. A failed rule shows `Invalid username, password or email` and counts a failure.
2. `POST /auth/register` with `username`, `email`, `password`, `rockstarId` and `ip`. There is no promo code field.
3. On success the verification starts: it stores `accountId`, the email the API returned, the cooldown (`resendCooldown` from the API, or `fallbackResendCooldownSec` = 60), the time and `resends = 0`. A second sign up replaces a pending verification. The player gets `auth:verifyRequired`. The player is **not** signed in yet.

### Verify (`onPlayerTryVerify`)

1. With no pending verification: `Sign up first to get a verification code`.
2. The code must match `^\d{6}$`. Otherwise `Invalid verification code` and a failure.
3. `POST /auth/verify-email` with `accountId` and `code`. Any successful response counts as verified. The returned value is not checked.
4. The verification is cleared, the deadline goes back to 10 min and `auth:verified` is sent. The player still has to sign in.

### Resend (`onPlayerTryResend`)

1. With no pending verification: `Sign up first to get a verification code`.
2. With `maxResends` (5) resends done: `Resend limit reached, sign up again`.
3. While the cooldown is running: `Please wait <n>s before requesting another code`.
4. `POST /auth/resend-code` with `accountId`. API errors are shown but never counted.
5. On success: `resends` goes up, the time is updated, the email and the cooldown are taken from the answer (the old cooldown stays if the API sends none), and `auth:verifyRequired` is sent.

### Resume (`onPlayerTryResume`)

Signs in with a stored session token.

1. A token that does not match `^[a-f0-9]{64}$` sends `auth:clearSession` and counts a failure.
2. `POST /auth/session/resume` with `token`, `rockstarId`, `serial` and `ip`.
3. Success: [Logged in](#logged-in).
4. API 401: `auth:clearSession` and a failure. Any other error: the error text is shown, nothing is counted and the stored token is kept.

### Logged in

`onLoggedIn(result, forgetDevice)`:

1. `OnlineAccounts.claim(account.id, player)`. If another player object holds the account and still exists, it is kicked with `Logged in from another client`.
2. `api.setToken(player, accessToken)` (through `AuthApi.bindAccessToken`). This is the only place in Auth that stores the token.
3. `player.accountId` is set and the characters of the result are kept.
4. Session token: see below.
5. The session ends with `Success`, which calls `startCharacterFlow`.

### Session tokens

- With a `sessionToken` in the result: `auth:saveSession`.
- Without one, on a sign-in without `remember` (`forgetDevice` is true) and with `forgetStoredTokenOnPlainLogin` set (it is `true`): `auth:clearSession`.
- On resume `forgetDevice` is false, so a successful resume never clears the token.
- A sign-in **with** `remember` that returns no `sessionToken` does nothing.

### API errors (`describeApiError` in Auth)

| Error                         | Text shown                                                                                                                                                                                         | Counts as failure                                                        |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 429                           | `Please wait <retryAfter>s and try again` if `body.retryAfter` is a number above 0 (treated as seconds), otherwise `Too many requests, wait a moment`                                              | No                                                                       |
| 403                           | If the body has `duration`: `null` gives `Your account is suspended`, a number (treated as milliseconds) gives `Your account is suspended for <n min / n h / n days>`. Otherwise the error message | No                                                                       |
| Network error, timeout or 5xx | `Something went wrong`. Logged with `[auth] API error <status>` and the request id                                                                                                                 | No                                                                       |
| Other                         | The first field error, or the error message                                                                                                                                                        | Yes for 401, and for 400 without field errors (when the call is tracked) |

Auth has its own `describeApiError`. It is not the one used in CharacterCreation.

### Rules

The server validates with `AuthRules` from `_shared`:

| Field         | Rule                                                    |
| ------------- | ------------------------------------------------------- |
| Username      | 3 to 32 characters, `^[A-Za-z0-9_]+$`                   |
| Password      | 8 to 72 characters, no character rule                   |
| Email         | At most 255 characters, `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$` |
| Verify code   | `^\d{6}$`                                               |
| Session token | `^[a-f0-9]{64}$`                                        |

The password has no character rule on the server, only the length. The server code shown does **not** use `AuthValidationRegExps` (username 3 to 25 without `_`, password 6 to 18 with an allowed character set, and a `promocodeRegExps`). The sign-up on the server has no promo code field. Which set the UI uses is not shown here.

### Online accounts

`OnlineAccounts` keeps a map from account id to player, in memory.

| Method                     | Description                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `claim(accountId, player)` | Stores the player and returns the previous holder if it is another player that still exists |
| `release(player)`          | Removes the entry of `player.accountId`, only if this player is the holder                  |
| `get(accountId)`           | Returns the holder if it still exists. Not used in the code shown                           |

### Cleanup on quit

`playerQuit` (priority 0) in Auth:

1. `AuthSessionHandler.dispose(player)`: ends the session silently.
2. `OnlineAccounts.release(player)`.
3. `CharacterEditorServiceHandler.remove(player)`.
4. `api.clearToken(player)`: the stored access token of the player is removed.

Handlers with the same priority run in the order they were added. `Auth` is imported before `events` in the entry file, so this handler runs before the one in [Events](#events).

### Config

| Value                           | Setting |
| ------------------------------- | ------- |
| `authTimeoutMs`                 | 10 min  |
| `verifyTimeoutMs`               | 20 min  |
| `maxFailedAttempts`             | 10      |
| `maxResends`                    | 5       |
| `fallbackResendCooldownSec`     | 60      |
| `showMinIntervalMs`             | 1 s     |
| `maxShowsPerSession`            | 20      |
| `kickDelayMs`                   | 5 s     |
| `maxPayloadChars`               | 1024    |
| `forgetStoredTokenOnPlainLogin` | `true`  |

### Notes

- A session is created when the player joins, so the 10-minute deadline starts at join, not when the UI is shown.
- `AuthClientBridge.characterSelect` is not used by the session. It would send `characterSelect::init` as a string literal. The flow goes through `startCharacterFlow` instead.
- `session.ts` imports `CharacterEditorServiceHandler` but does not use it.
- A pending verification exists only in the memory of the session. A player who reconnects starts with a new session and no pending verification.
- A verify code with a space inside (for example `123 456`) fails the pattern, shows `Invalid verification code` and counts a failure. Only spaces at the start and end are removed.

## CharacterCreation

Lets the player build a new character. The client side is described in the client README. The server sends the defaults, validates everything the client sends and creates the character through the API.

### Files

| File                               | Responsibility                                                        |
| ---------------------------------- | --------------------------------------------------------------------- |
| `CharacterEditorServiceHandler`    | One editor service per player                                         |
| `CharacterEditorService`           | `init` and `save`: checks, API call, result                           |
| `CharacterEditorBridge`            | Calls to the client and error notifications                           |
| events                             | Registers `characterEditor:save`                                      |
| `payloade`                         | `readPayload`: parses the JSON string from the client                 |
| `schema`                           | `CreateCharacterBody` (the API body), `CharacterSaveInput`, key lists |
| `validation/validateCharacterSave` | Validates the whole save                                              |
| `validation/sections`              | Validates DNA, hair, face, body and clothes                           |
| `validation/rules`                 | Helpers: `range`, `int`, `oneOf`, `readNumbers` and others            |
| `charApi`                          | `characterApi.create`: `POST /characters`                             |
| `default`                          | The default character data for both genders, as JSON                  |
| `errors`                           | `describeApiError`: the text shown for an API error                   |
| `messages`, `config`               | Texts and limits                                                      |
| `afterCharacterCreated`            | Not used by the code shown (see the notes below)                      |

### Server to client (`CharacterEditorClientEvents`)

| Event                     | Arguments                | Sent when                                               |
| ------------------------- | ------------------------ | ------------------------------------------------------- |
| `characterEditor::init`   | JSON of the default data | `service.init()`                                        |
| `characterEditor::finish` | none                     | The character was created, just before `onCreated` runs |

Errors are shown as an error notification at the bottom for 4 s. All calls are skipped when the player no longer exists.

### Client to server (`CharacterEditorServerEvents.Save`)

`characterEditor:save` with the arguments `firstName`, `lastName`, `gender`, `data`, `age`. All of them are treated as `unknown`.

1. If the player has no editor service, the event is ignored without a message.
2. `data` goes through `readPayload` (limit `maxPayloadChars`, 4096). A string longer than the limit, or one that is not valid JSON, becomes `null`. A value that is not a string is passed on as it is.
3. `service.save(...)` runs. An unexpected error is logged with `[characterEditor] save failed`.

### Handler

| Method                          | Description                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| `create(player, onCreated)`     | Disposes the old service, creates one and stores it by `player.id`. It does **not** call `init()` |
| `get(player)`, `remove(player)` | Gets the service, or disposes and deletes it. `remove` is also called on `playerQuit`             |

Before `onCreated` runs, the service is removed, so the `creator` stage ends first. In the current flow `onCreated` is the callback of `CharacterSelectHandler.openCreator`.

### Save (`CharacterEditorService.save`)

1. **Silently ignored** if a save is running (`busy`), the service is finished, or the last save was less than `minSaveIntervalMs` (500 ms) ago. The time is updated by every request that gets this far, also those that fail later.
2. **No account or no API token:** shows `Please log in again`. This is not counted as a rejection.
3. **Validation** (see below). On failure: a warning with all issues is logged, the player sees one error text, and the rejection counter goes up. At `maxRejectedSaves` (10) the player is kicked with `Too many invalid requests`. The counter is never reset on a service.
4. **API call:** `POST /characters` with the body, using the stored token of the player. A successful creation is logged with the account, character id and slot.
5. **Result is dropped** if the service was finished or the player left while the request was running. The character exists in the API, but the player does not enter the world (see the notes below).
6. **API error:** logged with the status and request id. The player sees `describeApiError(error)`. The editor stays open, so the player can try again.
7. **Success:** the service is finished, `characterEditor::finish` is sent, and `onCreated(character)` runs. An error in `onCreated` is logged only.
8. An unexpected exception shows `Something went wrong, try again`.

`describeApiError`:

| Error                         | Text shown                                               |
| ----------------------------- | -------------------------------------------------------- |
| Network error, timeout or 5xx | `Something went wrong, try again`                        |
| 429                           | `Too many attempts, wait a moment`                       |
| 401                           | `Your session expired, please reconnect`                 |
| Other                         | The first field error from the API, or the API's message |

### Validation

`validateCharacterSave` returns the API body or an error text plus a list of issues for the log. Fields are checked in this order, and the first failing check wins for the text shown: first name, last name, age, gender, the data object, then all five sections together (all issues of all sections are collected).

| Field                   | Rule                                                                                             | Text shown                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `firstName`, `lastName` | A string, trimmed, 3 to 20 characters, letters only (`\p{L}`, no spaces, hyphens or apostrophes) | `First name must be 3-20 letters` (or last name) |
| `age`                   | An integer from 18 to 100                                                                        | `Age must be 18-100`                             |
| `gender`                | The number `0` (male) or `1` (female), compared with `===`                                       | `Choose gender`                                  |
| `data`                  | An object (not an array)                                                                         | `Invalid appearance data`                        |

`data` is keyed by `CharacterDataType`, so the JSON keys are `"0"` DNA, `"1"` hair, `"2"` face, `"3"` body, `"4"` clothes. Unknown extra keys are ignored. A section that fails shows `Invalid appearance data`. The details are only in the server log, with values shortened to 40 characters.

| Section | Rule                                                                                                                                                                               |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DNA     | `shapeFirstId` and `skinFirstId` must be a father id, `shapeSecondId` and `skinSecondId` a mother id (`PARENT_IDS`). `shapeMix` and `skinMix` from 0 to 1                          |
| Hair    | `hairStyle`, `facialHair` from the list for the gender. `hairColor`, `browsStyle`, `browsColor`, `facialColor` from the shared lists (`CharacterOptions`)                          |
| Face    | 19 keys, each a number from -1 to 1                                                                                                                                                |
| Body    | 5 overlays (`ageing`, `blemishes`, `bodyBlemishes`, `sunDamage`, `moles`). `value` an integer from -1 to its maximum (`OVERLAY_MAX`), `saturation` from 0 to 1                     |
| Clothes | `top` from the list for the gender, `legs` and `shoes` from their lists. The **torso is taken from the server** at the same index as the top. The torso from the client is ignored |

Only the values in `CharacterOptions` are accepted, so a new hair style, top, legs or shoes in the UI must be added to `_shared` as well.

The result is a `CreateCharacterBody`: `name`, `surname`, `age`, `sex` (`"male"` or `"female"`), `dna`, `hair`, `face`, `body`, `clothes`. The API answers with the created character (`ApiCharacter`).

### Defaults (`default`)

The JSON sent with `init` holds the data for `male` and `female`:

- DNA: the first father id (0) and first mother id (21) for all four ids, mixes 0.5.
- Hair: the first value of each list.
- Face: 0 for all 19 keys.
- Body: `value` -1 (none) and `saturation` 1 for each overlay.
- Clothes: the first top, torso, legs and shoes of the gender.

The JSON is built once, when the module is imported.

### Config

| Value               | Setting |
| ------------------- | ------- |
| `maxPayloadChars`   | 4096    |
| `minSaveIntervalMs` | 500     |
| `maxRejectedSaves`  | 10      |

## CharacterSelect

Lets the player pick one of their characters or create a new one. The client side is described in the client README. The server decides what is sent, checks every request and moves the player to the next stage.

### Files

| File         | Responsibility                                                                           |
| ------------ | ---------------------------------------------------------------------------------------- |
| flow         | `startCharacterFlow(player, characters)`: the entry point after sign-in                  |
| `handler`    | `CharacterSelectHandler`: one service per player, and the next step after play or create |
| `service`    | `CharacterSelectService`: the character list, the checks and the actions                 |
| `bridge`     | `CharacterSelectBridge`: calls to the client, notifications and kick                     |
| `guard`      | `AbuseGuard`: rate limit and strikes                                                     |
| events       | Registers the client events                                                              |
| `spawn`      | `enterWorld`: puts the character into the world                                          |
| `appearence` | `applyAppearance`: applies the look of a character to the player                         |
| `stage`      | `stageOf`                                                                                |
| `config`     | Limits and the fallback spawn                                                            |
| `messages`   | Texts shown to the player                                                                |

### Start

`startCharacterFlow(player, characters)` is called by the auth session when sign-in succeeds (see [Auth](#auth)), with the characters of the login result:

- With no characters, it calls `CharacterSelectHandler.openCreator(player)` and sends nothing to character select.
- Otherwise it creates the service and calls `init()`.

### Server to client (`CharacterSelectClientEvents`)

| Event                    | Arguments      | Sent when                                               |
| ------------------------ | -------------- | ------------------------------------------------------- |
| `characterSelect::init`  | JSON           | `init()`: start or after a failed play                  |
| `characterSelect::close` | none or `true` | `close()`. `true` only when the player is going to play |

`init` sends `toSelectorData(...)` as JSON, only for characters whose `slot` is an integer from 0 to `maxCharacters - 1`. Others are left out with a warning. `close(true)` is sent only by `play`.

All calls to the client are skipped when the player no longer exists.

### Client to server (`CharacterSelectServerEvents`)

Both are accepted only while `stageOf(player)` is `select`. Otherwise they are ignored without a message.

| Event                     | Arguments           | Handler                     |
| ------------------------- | ------------------- | --------------------------- |
| `characterSelect::play`   | `characterId` (any) | `service.play(characterId)` |
| `characterSelect::create` | none                | `service.create()`          |

**`play`**

1. Ignored if the service is disposed, or if the last accepted action was less than 500 ms ago.
2. The id must match (`===`) one of the characters of the player. Otherwise it is a **strike** and nothing else happens. A string `"5"` does not match the number `5`.
3. `close(true)` is sent to the client.
4. `onPlay` runs: it opens SpawnSelect with that character and removes the select service.
5. If `onPlay` throws, the error is logged, an error notification is shown and `init()` is sent again.

**`create`**

1. Same disposed and rate checks.
2. With `maxCharacters` characters or more, it shows `You can't create more characters` and does not close the UI.
3. Otherwise it sends `close()` and runs `onCreate`, which opens the character editor (see [CharacterCreation](#charactercreation)).

### Abuse guard

One `AbuseGuard` per service, with `minIntervalMs` 500 and `maxStrikes` 5.

- `tooSoon()` is true if the last accepted call was less than the interval ago. Rejected calls do not move the time and do not add a strike.
- `strike()` adds a strike and is true from the 5th. The player is then kicked with `Too many invalid requests`.
- Strikes are never reset on a service. A new service starts with 0.

### Handler

| Method                          | Description                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `create(player, characters)`    | Disposes the old service, creates one, stores it by `player.id` and sets `player.characterIds`        |
| `add(player, character)`        | Adds or replaces a character by id. Creates an empty service if there is none. Updates `characterIds` |
| `openCreator(player)`           | Creates the character editor service with a callback and calls `init()`. Errors are logged            |
| `get(player)`, `remove(player)` | Gets the service, or disposes and deletes it                                                          |

When the editor saves a character, the callback adds it to the list, calls `enterWorld` with a random spawn point from `SPAWN_POINTS`, and removes the select service. SpawnSelect is skipped for new characters.

### Enter the world (`enterWorld`)

`enterWorld(player, character, spawnOverride?)`:

1. Sets the model: `mp_m_freemode_01` or `mp_f_freemode_01`, from `appearance.sex`.
2. Applies the appearance.
3. Sets the position and heading from `spawnOverride`, or else from `character.position` if it has finite `x`, `y`, `z` and `heading`, or else the fallback `195.17, -933.77, 30.69` (heading 144).
4. Sets health (a finite number of at least 1, at most 100, otherwise 100) and armour (a finite number of at least 0, at most 100, otherwise 0).
5. Sets `player.character` to `{ id, slot, name, surname, sex }`.

A saved position of `0, 0, 0` is valid for `character.position`. SpawnSelect handles it by using a random point instead. No dimension is set.

### Appearance (`applyAppearance`)

| Step                  | What is applied                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `setCustomization`    | Sex, shape and skin ids, shape and skin mix, hair color, and 19 face features in the order of `FACE_ORDER`. Third values, eye color and hair highlight are 0 |
| Hair                  | Component 2 with `hairStyle`                                                                                                                                 |
| Eyebrows, facial hair | Overlays 2 and 1: `[index, 1, color, 0]`. A negative value means 255 (none)                                                                                  |
| Body overlays         | Blemishes (0), ageing (3), sun damage (7), moles (9), body blemishes (11): `[value, saturation, 0, 0]`                                                       |
| Clothes               | Torso (3), top (11), undershirt (8; 15 for male, 14 for female), legs (4), shoes (6). Texture and palette are 0                                              |

The order of the face features matches the client slots 0 to 18.

### Config

| Value                 | Setting                               |
| --------------------- | ------------------------------------- |
| `maxCharacters`       | 3                                     |
| `minActionIntervalMs` | 500                                   |
| `maxStrikes`          | 5                                     |
| `fallbackSpawn`       | `195.17, -933.77, 30.69`, heading 144 |

Messages: `limitReached`, `somethingWentWrong`, `kickReason`. Errors are shown at the bottom, for 4 s.

## SpawnSelect

Lets the player pick where to enter the world. The client side is described in the client README.

### State

`pending` holds one entry per `player.id`: the character and its options. It exists from `open` until `confirm` or `remove`.

| Option   | Position                                                                       |
| -------- | ------------------------------------------------------------------------------ |
| `latest` | The saved position, or a random spawn point if the saved position is `0, 0, 0` |
| `random` | A random spawn point                                                           |

The positions are chosen once, when SpawnSelect is opened.

### Methods

| Method                    | Effect                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `open(player, character)` | Stores the entry and calls `spawnSelect:open` on the client                                                    |
| `init(player)`            | If there is an entry, calls `spawnSelect:data` with the options as JSON                                        |
| `confirm(player, type)`   | Finds the option by `type`. Calls `enterWorld` with its position, deletes the entry, calls `spawnSelect:close` |
| `has(player)`             | True if there is an entry                                                                                      |
| `resync(player)`          | Calls `spawnSelect:open` again. The client then asks for the data again                                        |
| `remove(player)`          | Deletes the entry. Also called on `playerQuit`                                                                 |

### Client to server

| Event                             | Handler                                              |
| --------------------------------- | ---------------------------------------------------- |
| `SpawnSelectServerEvents.Init`    | `SpawnSelectHandler.init`                            |
| `SpawnSelectServerEvents.Confirm` | `SpawnSelectHandler.confirm`, with `type` as unknown |

An unknown `type`, or a `Confirm` with no entry, is ignored without a message, a strike or a rate limit.

## Events

`events` registers one `playerQuit` handler with priority 0:

1. `savePosition`: if `player.character` is set, it sends `PUT /server/<characterId>/position` with `x, y, z, heading, health, armour`. The call is not awaited, and a failure is logged as `[quit] failed to save position`. The request has no `player` option, so only the server key is sent. It does not need the token of the player, so it does not matter that Auth has already cleared it.
2. `CharacterSelectHandler.remove(player)`.
3. `CharacterEditorServiceHandler.remove(player)`.

A player who has not entered the world yet (auth, select, creator, spawn) has no `character` and nothing is saved.

`Auth` (see [Cleanup on quit](#cleanup-on-quit)), `SpawnSelect` and the scene capture also register their own `playerQuit` handlers. The Auth one also calls `CharacterEditorServiceHandler.remove(player)`, so that call happens twice.
