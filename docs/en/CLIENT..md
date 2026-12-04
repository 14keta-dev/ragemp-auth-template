# Client

The RAGE:MP client for the server. It connects the game, the server and the CEF UI.

This file covers the entry file, `utils` (browser, HUD, cutscenes, developer tools), `Auth`, `SpawnSelect`, character creation and `CharacterSelect`.

## Entry file

Imports `rage-rpc`, the utils and the feature modules, then initialises the browser.

| RPC from CEF | Effect                                                                                 |
| ------------ | -------------------------------------------------------------------------------------- |
| `cef:log`    | Writes the message to the client console                                               |
| `cef:ready`  | Calls `auth:startsession` on the server (`AuthServerEvents.StartSession` in `_shared`) |

## Utils

Helpers for the RAGE client: the CEF browser, HUD, cameras, cutscene scenes and developer tools.

### Browser (`$browser`)

A single shared browser instance, created when the module is first imported. It loads `http://localhost:5173/` in development and `package://cef/index.html` otherwise, depending on `__IS_DEV__`. The game chat is hidden and the browser is marked as chat.

| Method                      | Description                                             |
| --------------------------- | ------------------------------------------------------- |
| `init()`                    | Returns the browser instance                            |
| `navigateTo({ to, state })` | Navigates the UI; retries until CEF is ready            |
| `enableCursor(enable)`      | Shows the cursor after a 300 ms delay, hides it at once |
| `openChat(state)`           | Calls `chat:active` in the browser                      |

`navigateTo` returns `true` on success. A newer call cancels an older one that is still retrying. It retries up to 50 times, 200 ms apart.

The client entry file also forwards `cef:log` to the client console, and on `cef:ready` calls `auth:startsession` on the server.

### HUD

`setHudVisible(visible)` toggles the radar, chat and nametags together.

### Cutscenes

A **scene** combines a center position, an optional camera, an optional time of day and a list of elements.

```ts
const scene = new Scene(center, camera, 21, {
  startCameraAfterLoad: true,
}).addElement(new ObjectElement({ model, position, rotation }));

SceneHandler.startScene(scene);
SceneHandler.endScene();
```

The constructor is `new Scene(center, camera, time?, options?)`. `time` is the hour of the day. If it is omitted or `0`, the clock is not changed. The only option is `startCameraAfterLoad`.

Only one scene can be active. `startScene` is ignored, with a warning, until `endScene` has been called. `startScene` does not wait for loading; load errors are logged.

#### Loading

1. The clock is set, if there is a time.
2. The player is moved to the scene center, frozen and made invisible. Streaming focus and collision are set at the center.
3. With `startCameraAfterLoad` the screen is faded out at once. Without it the camera starts immediately.
4. Elements are created one at a time, in the order they were added. After each `create` the scene waits up to 10 s for `isLoaded`, requesting collision every 100 ms. On timeout it logs a warning and continues.
5. `onLoad` of each element runs in the background as soon as the element is loaded. It polls every 200 ms with no timeout of its own and logs a warning every 5 s. Errors in `onLoad` are logged.
6. After the last element is created, the scene waits up to 15 s for all `onLoad` calls, then continues even if some are not done.
7. With `startCameraAfterLoad`, the camera starts now. The camera must fade the screen back in. The character select camera does this with its `fade` option.

#### Ending

`SceneHandler.endScene()` calls `unload`:

- Stops a load that is still running. If it was holding the camera, the camera never starts and **the screen stays faded out**.
- Destroys the elements, stops the scene camera, destroys all cameras and turns script cameras off.
- Clears the streaming focus, unfreezes the player and makes the player visible.

It does not move the player back and does not fade the screen in.

#### Elements

All extend `SceneElement` (`create(dimension)`, `isLoaded`, `onLoad`, `destroy`).

| Element           | Creates                                             | Notes                                                                                                                         |
| ----------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `PedElement`      | A ped in the local player's dimension               | Options: `model`, `position`, `rotation` (only `z` is used), `animation`, `scenarioName`, `charData`, `gender`. Exposes `ped` |
| `ObjectElement`   | A world object, model name or hash                  | Local player's dimension                                                                                                      |
| `VehicleElement`  | A vehicle with two colors and the plate `LSJ`       | Dimension is `remoteId + 1`, not the player's dimension                                                                       |
| `InteriorElement` | Requests an IPL and pins its interior at a position | Loaded when the interior is ready. `destroy` unpins it and removes the IPL                                                    |

`PedElement.onLoad` places the ped, freezes it, makes it visible with alpha 255 and disables ragdoll. After 100 ms it applies the character data (errors are logged), then plays the animation, then starts the scenario. The animation dictionary is requested with no timeout: a wrong dictionary leaves the ped without animation and keeps polling until the ped is destroyed.

#### Cameras

All implement `ISceneCamera` (`start`, `stop`, `getActiveCamera`).

| Class                               | Behaviour                                                                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FloatingSceneCamera`               | Points `[position, rotation, ms]`. The first point is the start pose. Interpolates to each next point, looping. Can start from an existing camera |
| `SwitchFloatingSceneCamera`         | Shots `[[fromPos, fromRot], [toPos, toRot], ms]` (`TransactionCamera`). Each shot starts at "from" and interpolates to "to". Loops by default     |
| `SwitchFloatingSceneCameraWithFade` | Same, with a fade-out (`fadeOutTime`, default 0) and a fade-in (`fadeInTime`, default 1000 ms) before each shot                                   |
| `WaypointSceneCamera`               | A start point and segments `{ position, rotation, ms, ease? }`. Options: `fade { inMs, outMs }`, `loop`, `onFinished`                             |

`WaypointSceneCamera` plays the fade (if set) at the start, then each segment in turn. With `loop` it restarts from the start point, with the fade again. Without `loop`, `onFinished` is called when the last segment ends and the last camera stays until the scene is ended.

`Scene` can also change cameras while running:

| Method                       | Behaviour                                                                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `switchCamera(pos, rot, ms)` | Creates a camera and interpolates to it from the current one. The scene camera is stopped and dropped                                                       |
| `takeOverCamera(pos, rot)`   | Stops the scene camera and creates a camera at that pose with the same FOV. It is active at once. The old cameras are destroyed and the new one is returned |
| `switchSceneCamera(camera)`  | Starts another scene camera, interpolating from the current active camera                                                                                   |

#### Scenes

##### Auth scene

Data is in a data file and the scene is built in a builder file next to it. Poses are plain tuples: `Vec3` is `[x, y, z]` and `Pose` is `[x, y, z, rx, ry, rz]`. The scene is started by `auth:clientpreset`, see [Auth](#auth).

- Center `-325.121, 640.246, 172.401`, time 21.
- Camera: `SwitchFloatingSceneCameraWithFade` with 7 shots (`AUTH_CAMERA_SHOTS`, from and to poses). Each shot lasts 30 s (`SHOT_MS`) with a 4 s fade-in and no fade-out. It loops.
- 17 peds (`AUTH_PEDS`: `model`, `position`, `heading`, and `animation` as `[dict, name]` or a `scenario`) and 7 props (`AUTH_PROPS`: `model`, `position`, `rotation`).
- `authScene` is one shared `Scene` object, built when the module is imported and reused every time auth starts. It does not use `startCameraAfterLoad`, so the camera runs while elements are still loading.

##### Character select scene

An intro camera path, then `onIntroDone`. Characters are placed in 3 slots; others are skipped with a warning. See [Scene](#scene) under CharacterSelect.

#### `applyCharacterData(ped, data, gender)`

Applies a character to a freemode ped.

- **DNA:** `setHeadBlendData` with the shape and skin ids and mixes. The third value of each pair is 0.
- **Face:** 19 face features, mapped to slots 0 to 18 in `FACE_FEATURE_SLOT`.
- **Hair:** hair drawable in component 2, and the hair color is used as the highlight color too. Eyebrows and facial hair use `overlayIndex` (a negative value means 255, none) and the same color as first and second color.
- **Body overlays:** ageing, blemishes, body blemishes, sun damage and moles. The `saturation` value is passed as the overlay opacity.
- **Clothes:** top (component 11), torso (3), undershirt (8; blank 15 for male, 14 for female), legs (4) and shoes (6). Texture and palette are 0.

Slot constants are in a `slots` file.

### Developer tools

| Key | Tool                                               |
| --- | -------------------------------------------------- |
| F2  | NoClip. E/Q up and down, Shift faster, Ctrl slower |
| F5  | Calls `pos:log` on the server                      |
| F6  | Scene capture free camera                          |

#### Scene capture

Used to build scenes in game: camera shots, peds and objects. Type `/sc help` for all commands.

1. Press F6. All controls are disabled and the player is frozen while the free camera is on.
2. Fly to a view and press 1, fly to the next and press 2, then press 3 to save the shot.
3. Or press 4 to record a path, 4 to stop, 5 to play it and 6 to save it.
4. Spawn items with `/sc ped <model>` or `/sc obj <model>`, adjust them, and press X to save.
5. Run `/sc dump`. The code is printed to the F8 console.

The server also gets the full output through `sceneCapture:sync` after every save, undo, clear and take save, and writes it to `scene_capture.txt`.

**Keys** (all except F6 work only while the free camera is on and no preview is playing):

| Key               | Action                                                                          |
| ----------------- | ------------------------------------------------------------------------------- |
| F6                | Toggle the free camera                                                          |
| W A S D, E / Q    | Fly, up / down. Shift x4, Ctrl x0.25. Mouse looks (not while the cursor shows)  |
| `,` `.` and `/`   | Roll minus, roll plus, reset roll                                               |
| 1 / 2 / 3         | Store the FROM pose / store the TO pose / save the shot                         |
| 4 / 5 / 6         | Start or stop recording / play the take / save the take                         |
| Arrow keys, R / V | Move the active item along the world X or Y axis nearest to the view; up / down |
| J / L             | Yaw the active item                                                             |
| I / K and O / U   | Pitch and roll (objects only)                                                   |
| F                 | Snap the active item to the crosshair                                           |
| X / Z             | Save / discard the active item                                                  |
| `=` / `-`         | Double / halve the move step                                                    |
| Shift / Ctrl      | Item nudges x5 / x0.2                                                           |

**Commands:**

| Command                                      | Effect                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------ |
| `/sc help`, `/sc free`                       | Show help, toggle the free camera                                              |
| `/sc from`, `/sc to`                         | Store the camera pose (free camera required)                                   |
| `/sc dur <ms>`                               | Default shot duration (minimum 100, default 30000)                             |
| `/sc shot [ms]`                              | Save the shot                                                                  |
| `/sc preview [ms]`                           | Play the from to to interpolation                                              |
| `/sc rec`                                    | Start or stop recording a take                                                 |
| `/sc take play \| save \| tol <m> <deg>`     | Play or save the take, or set the simplify tolerance (default 0.02 m and 0.5°) |
| `/sc ped <model> [dict name \| -s SCENARIO]` | Spawn a ped with an animation or a scenario                                    |
| `/sc anim <dict> <name>` or `-s <SCENARIO>`  | Change the animation of the active ped                                         |
| `/sc obj <model>`                            | Spawn an object                                                                |
| `/sc save`, `/sc cancel`                     | Save or discard the active item                                                |
| `/sc step <m>`, `/sc rot <deg>`              | Move and rotation step (defaults 0.05 m and 5°)                                |
| `/sc undo`, `/sc clear`                      | Remove the last saved entry (shot or element) / remove everything              |
| `/sc dump`                                   | Print all code to the console and sync it to the server                        |

**Details:**

- A spawned item appears where the crosshair hits something (up to 200 m), otherwise 3 m ahead. Spawning turns the free camera on and discards an unsaved active item. A ped faces the camera.
- A take is sampled every 50 ms. Saving simplifies it with the tolerance (`/sc take tol 0 0` keeps every sample) and stores it as chained shots, where each shot starts where the previous one ended.
- The dump has two parts: camera shots as `[[pos, rot], [pos, rot], ms]` items, and elements as `.addElement(new PedElement({...}))` or `.addElement(new ObjectElement({...}))` calls.
- The output uses `new mp.Vector3` and class syntax. The character select slots use that format as it is (`position`, `rotation`, `animation: { dict, name }`). The auth data uses tuples, and the character select intro uses rows `[x, y, z, rx, ry, rz, ms]`, so convert the dump by hand for those.
- Check the result in the real scene. The preview ped is shown 1 m above the saved position (`PED_Z_OFFSET`), and it uses different animation flags than `PedElement`.

## Auth

Signs the player in. The client shows the auth scene behind a blurred screen with the CEF UI on top, forwards the UI's requests to the server, and reacts to the server's answers. It holds no account logic. The server handlers are not documented here.

### Files

| File       | Responsibility                                                     |
| ---------- | ------------------------------------------------------------------ |
| entry      | Registers the server events and the CEF bridge when it is imported |
| events     | Handles the server events                                          |
| bridge     | Forwards RPC from CEF to the server                                |
| utils      | `navigate` and `safely`                                            |
| `constatn` | `AUTH_POSITION` and `BLUR_MS`                                      |

The scene is in `utils/cutscene/scene/auth` (see [Auth scene](#auth-scene)). Event names, payload types and rules are in `_shared` (see [Shared definitions](#shared-definitions)).

### Server to client

The events are `AuthClientEvents` in `_shared`. The client registers them as string literals with the same values.

| Event                 | `AuthClientEvents` | Arguments           | Effect                                                                 |
| --------------------- | ------------------ | ------------------- | ---------------------------------------------------------------------- |
| `auth:clientpreset`   | `Preset`           | none                | Prepares the auth screen and starts the auth scene (see below)         |
| `auth:success`        | `Success`          | none                | Navigates to `/` and removes the blur                                  |
| `auth:verifyRequired` | `VerifyRequired`   | `email`, `cooldown` | Navigates to `/auth/verify` with `state: { email, cooldown }`          |
| `auth:verified`       | `Verified`         | none                | Navigates to `/auth` with `state: { verified: true }`                  |
| `auth:saveSession`    | `SaveSession`      | `token`             | Sends `{ token }` to the browser as RPC `auth:saveSession`, then blurs |
| `auth:clearSession`   | `ClearSession`     | none                | Sends RPC `auth:clearSession` to the browser                           |

The handlers are registered through `BaseEventHandler`, with a priority equal to the position in the list (0 to 5).

`auth:clientpreset` details:

- **The first time**, it blurs the screen (`BLUR_MS`), hides the HUD and moves the player to `AUTH_POSITION`.
- **Every time**, it enables the cursor (errors are caught and logged) and navigates to `/auth`.
- **The first time**, after navigating, it starts `authScene`.
- A second `auth:clientpreset` without an `auth:success` in between only changes the UI. It does not blur again and does not restart the scene. This is tracked with a flag that `auth:success` resets.

`auth:success` details:

- Resets the flag, so the next `auth:clientpreset` sets up the world again.
- Does **not** end the scene, show the HUD or disable the cursor. The next module does it: `CharacterSelect` ends the scene when it starts (`characterSelect::init`), and character creation ends it on `characterEditor::init`. The HUD is shown again by `characterSelect::close` with `entersGame`, or by the end of character creation.

`auth:saveSession` and `auth:clearSession` call the browser with `rpc.callBrowsers`. Errors are ignored, for example when the browser is not ready.

### RPC from CEF (bridge)

Every event is forwarded to the server with the **same name**. The client does not validate anything; the server must.

| `AuthApiEventNames` | Event               | Payload from CEF                   | Sent to the server                                           |
| ------------------- | ------------------- | ---------------------------------- | ------------------------------------------------------------ |
| `ResendCode`        | `auth::resendCode`  | none                               | No arguments                                                 |
| `SignIn`            | `auth::signIn`      | `AuthApiSignInData`                | One string: the data as JSON (`{}` when there is no data)    |
| `SignUp`            | `auth::signUp`      | `AuthApiSignUpData`                | One string: the data as JSON (`{}` when there is no data)    |
| `VerifyEmail`       | `auth::verifyEmail` | `{ code }` or the code as a string | One string: the code, or an empty string when there is none  |
| `Resume`            | `auth::resume`      | The session token as a string      | One string: the token, or an empty string when there is none |

Note the double colon in these names. The server events use a single colon (`auth:startsession`, `auth:clientpreset`).

### Shared definitions

In `_shared`:

| Type                   | Fields                                                         |
| ---------------------- | -------------------------------------------------------------- |
| `AuthApiSignInData`    | `username`, `password`, `remember?`                            |
| `AuthApiSignUpData`    | `username`, `password`, `repass`, `email`                      |
| `AuthRouteState`       | `{ verified?: boolean, screen?: "login" \| "signUp" } \| null` |
| `AuthVerifyRouteState` | `{ email: string, cooldown: number }`                          |

The route states are what the UI receives from `navigate`. The client sends only `{ verified: true }` for `/auth` and `{ email, cooldown }` for `/auth/verify`. It never sends `screen`.

**`AuthRules`:**

| Field          | Rule                                   |
| -------------- | -------------------------------------- |
| `username`     | 3 to 32 characters, `A-Z a-z 0-9 _`    |
| `password`     | 8 to 72 characters                     |
| `email`        | Up to 255 characters, `x@y.zz` pattern |
| `verifyCode`   | Exactly 6 digits                       |
| `sessionToken` | 64 lowercase hex characters            |

**`AuthValidationRegExps`** (a second set, with different values):

| Field       | Length  | Allowed characters                                                      |
| ----------- | ------- | ----------------------------------------------------------------------- |
| `username`  | 3 to 25 | `a-z 0-9`, case-insensitive (no underscore)                             |
| `password`  | 6 to 18 | Letters, digits and `. , ! ? @ # $ % ^ & * ( ) _ - + = { } [ ] / \ ; :` |
| `mail`      | none    | `x@y.zz` pattern                                                        |
| `promocode` | none    | `a-z 0-9`, 6 to 15 characters                                           |

The two sets disagree, see the notes below the README. It is not known which one the server and the UI use.

### Navigation (`navigate`)

`navigate(options)` takes the same options as `$browser.navigateTo` and puts the call at the end of a promise chain, so navigations run one after another in the order they were requested. Errors are logged with `console.log` and swallowed, so the returned promise never rejects. `CharacterSelect` uses it too.

`safely(label, fn)` runs `fn` and logs any error. The `label` is not used.

### Config

| Value           | Setting                         |
| --------------- | ------------------------------- |
| `AUTH_POSITION` | `-326.2754, 639.0650, 172.8681` |
| `BLUR_MS`       | 500                             |

`AUTH_POSITION` is about 1.7 m from the scene center. The scene moves the player to its own center when it loads, so `AUTH_POSITION` only matters until then.

## SpawnSelect

Lets the player pick a spawn point. The client shows an overhead camera with a marker at each option, and passes messages between the server and the CEF UI.

### Files

| File     | Responsibility                               |
| -------- | -------------------------------------------- |
| entry    | Registers server events and the CEF bridge   |
| events   | Handles open, data and close from the server |
| bridge   | Handles ready, confirm and hover from CEF    |
| `Camera` | Overhead camera, markers and HUD visibility  |

### Server to client

| Event               | Effect                                                                           |
| ------------------- | -------------------------------------------------------------------------------- |
| `spawnSelect:open`  | Fades out, enables the cursor, navigates the UI to `/spawn-select`               |
| `spawnSelect:data`  | Takes a JSON list of options, starts the camera, fades in, sends the list to CEF |
| `spawnSelect:close` | Stops the camera, disables the cursor, navigates to `/`                          |

### CEF to client

| Event                              | Effect                                                         |
| ---------------------------------- | -------------------------------------------------------------- |
| `SpawnSelectApiEventNames.Ready`   | Calls `SpawnSelectServerEvents.Init` on the server             |
| `SpawnSelectApiEventNames.Confirm` | Sends the chosen type to the server                            |
| `SpawnSelectApiEventNames.Hover`   | Moves the camera to that option, or to the overview for `null` |

### Camera

- Starts with an overview that fits all options.
- Moves smoothly toward the hovered option, at the same speed at any frame rate.
- Draws a cylinder marker per option; the hovered one is wider and more opaque.
- While active, the player is frozen and the HUD is hidden. `stopSpawnCamera` restores both.
- An empty option list starts no camera.

## Character creation

Lets the player build a character on their own model, while the CEF UI sends the changes.

### Flow

1. `characterEditor::init` arrives with default data for both genders. Any previous editor is destroyed and the active scene ends.
2. The player gets a freemode model, is moved to a spot, and the UI opens `/character-create`.
3. The UI sends changes, which are applied to the player.
4. Saving calls `characterEditor:save` on the server with first name, last name, gender, data as JSON, and age.
5. `characterEditor::finish` closes the editor, hides the cursor and restores the HUD.

While the editor is open, game controls are disabled.

### RPC from CEF (`CreateCharApiEventNames`)

| Event            | Payload                        |
| ---------------- | ------------------------------ |
| `UpdateCategory` | `{ categoryId }`               |
| `UpdateGender`   | `{ gender }`                   |
| `UpdateData`     | `{ type, data }`               |
| `Save`           | `{ firstName, lastName, age }` |

### Classes

| Class                    | Responsibility                                          |
| ------------------------ | ------------------------------------------------------- |
| `CharacterEditorService` | Holds editor state and coordinates the others           |
| `CameraController`       | Camera positions, fades and glides                      |
| `PlayerController`       | Moves the player to a named spot                        |
| `PartEditor`             | Base class for `Dna`, `Face`, `Body`, `Hair`, `Clothes` |

### Cameras

| Category         | Camera set | Player spot |
| ---------------- | ---------- | ----------- |
| DNA              | wide       | `dna`       |
| Face, Body, Hair | close      | `dna`       |
| Clothes          | clothes    | `clothes`   |

Space cycles through the positions in the current set. Changing set on the same spot glides; otherwise it fades. The close positions are recorded at the barber spot and moved to the `dna` spot by `relocateCamera`.

Positions, timings and the switch key are in the config file.

### Parts

- Each part keeps its own data. `update` merges only known keys, one level deep.
- Changing gender resets all parts to that gender's defaults.
- After a model change, parts are applied again after `modelSettleMs` (150 ms).

## CharacterSelect

Lets the player pick one of their characters. The characters stand in a scene, the UI shows a card for each, and the camera zooms to the face of the selected one while the others fade.

The scene is built by `buildCharacterSelectScene` (see [Scene](#scene)). This module adds the zoom camera, the fading and the bridge to the server and CEF. It uses `navigate` and `BLUR_MS` from [Auth](#auth).

### Files

| File                                   | Responsibility                                               |
| -------------------------------------- | ------------------------------------------------------------ |
| entry                                  | Server events, CEF RPC, and the single `service` instance    |
| `CharacterSelectService`               | Holds the selected id and coordinates the camera and fader   |
| `SelectCamera`                         | Zoom camera, taken over from the scene camera                |
| `PedFader`                             | Fades the peds that are not selected                         |
| `FrameLoop`                            | Runs a callback on `render` only while something is changing |
| `facepose`                             | Computes the camera pose in front of a ped's face            |
| `math`                                 | Vector, angle and easing helpers                             |
| config                                 | Fade and zoom values                                         |
| `utils/cutscene/scene/characterSelect` | Scene builder, slot data and the intro path                  |

### Server to client

| Event                    | Effect                                                                                                             |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `characterSelect::init`  | Takes a JSON list of characters, builds and starts the scene, enables the cursor, navigates to `/character-select` |
| `characterSelect::close` | Closes the module. With `entersGame` it also ends the scene and restores the screen and HUD                        |

The names match `CharacterSelectClientEvents` in `_shared`, but the client entry registers them as string literals.

`init` details:

- The payload is a JSON array of `CharacterSelectorDataType`: `characterId`, `slot`, `level`, `sex`, `name`, `surname`, `cash`, `bank` and `character` (the full character data, used for the peds).
- Invalid JSON is logged as `[charselect] bad payload` and the event is ignored. An existing service is left running.
- A previous service is destroyed first. The new service ends any active scene before starting its own. This is how the server can send `init` again to resync, and how the auth scene ends.
- The blur is removed with `transitionFromBlurred(BLUR_MS)`.
- The UI gets `state.characters`, a list of cards with `characterId`, `slot`, `level`, `name`, `surname`, `cash` and `bank`. The other data is not sent to the UI.
- The UI is opened at once, while the scene is still loading. The screen stays black until the intro camera fades in.

`close` details:

- Always destroys the service, disables the cursor and navigates to `/`.
- Only with `entersGame` (the server sends a single `true`): ends the scene, fades the screen in at once and shows the HUD, which Auth hid.
- Without `entersGame` the scene stays active and there is no fade-in. The server does this when the player goes to character creation, and `characterEditor::init` then ends the scene.

### RPC from CEF

| Event                     | Payload               | Effect                                                   |
| ------------------------- | --------------------- | -------------------------------------------------------- |
| `characterSelect::select` | `characterId \| null` | Selects a character, or clears the selection with `null` |
| `characterSelect::play`   | `characterId`         | Calls `characterSelect::play` on the server              |
| `characterSelect::create` | none                  | Calls `characterSelect::create` on the server            |

These names are string literals in the entry file. `play` and `create` match `CharacterSelectServerEvents` in `_shared`; `select` exists only on the client.

### Flow

1. `init` builds the scene and the peds through `buildCharacterSelectScene` and starts it. The scene loads, then the intro camera runs.
2. When the intro ends, `onIntroDone` marks the camera ready and starts the frame loop.
3. The UI sends `select`. The service stores the id, the camera retargets and the fader changes the alpha targets.
4. The UI sends `play` or `create` to the server. The server answers with `close` (see [Server contract](#server-contract)).

`select` is ignored after the service is destroyed. A selection made before the intro ends is kept, and the camera moves to it when the intro ends.

### Scene

Built by `buildCharacterSelectScene(characters, onIntroDone)`, which returns the `scene` and the `peds` (`SelectablePed`: `characterId`, `element`, optional `zoomElevation` and `zoomSide`).

- **Interior:** the IPL `apa_v_mp_h_01_a`, pinned in memory, at `-786.8663, 315.7642, 217.6385`. This is also the scene center. It is added first, so it loads before the peds.
- **Time and loading:** time 18, with `startCameraAfterLoad`.
- **Intro:** a `WaypointSceneCamera` with a start pose and 23 segments, with a 600 ms fade-in and no loop. Every segment duration is divided by `INTRO_SPEED` (2.5), so about 5.1 s become about 2.1 s. `onFinished` is `onIntroDone`.
- **Overview pose:** the last intro point (`getOverviewPose`). The overview FOV is read from the camera when it is taken over.
- **Peds:** one `PedElement` per character, on the freemode model for its `sex`, with `charData` and `gender`. A character with no slot position is skipped with the warning `no scene position for slot N`. A character with a bad `sex` is skipped with an error.

Slots are in `getSlots` (position, rotation, animation and zoom values):

| Slot | Animation                                          | `zoomElevation` | `zoomSide`           |
| ---- | -------------------------------------------------- | --------------- | -------------------- |
| 0    | `rcmfanatic3` / `binoculars`                       | 15°             | `right`              |
| 1    | `amb@world_human_sunbathe@male@back@base` / `base` | 60°             | default (`overview`) |
| 2    | `timetable@maid@couch@` / `base`                   | 15°             | default (`overview`) |

### Server contract

What the client relies on from the server:

- **Only 3 slots.** The server sends only characters with an integer `slot` from 0 to 2 (`maxCharacters` is 3) and logs a warning for the rest. The client skips other slots as well.
- **No characters.** The server opens character creation directly and never sends `init`.
- **`play`.** The server accepts it only while the player is in the `select` stage, at most once per 500 ms, and only for an id from the player's own list. It then sends `close(true)` and opens SpawnSelect. An unknown id counts as a strike, and 5 strikes kick the player.
- **`create`.** Same stage and rate checks. With 3 characters it shows an error notification and does not close the UI. Otherwise it sends `close()` and opens character creation.
- **Play fails on the server.** It shows an error notification and sends `init` again, so the client builds the scene again.
- **Character created.** The server adds it to the list and spawns the player at a random spawn point, without SpawnSelect.
- **Resync.** When the player is in the `select` stage, the server can send `init` again with the same list.

### Frame loop

`FrameLoop` adds a `render` handler only when needed. Each frame it runs the fader and the camera, and removes the handler when neither is still moving. `select` and `onIntroDone` start it again. The frame time is capped at 100 ms, so a stall does not make a jump. While a character is selected the camera keeps following, so the handler stays registered until the selection is cleared.

### Camera (`SelectCamera`)

- Does nothing until the intro is done. It takes over the scene camera the first time a character is selected, not when the intro ends, so before that the intro camera stays at its last point. The takeover starts at the overview pose and reads the field of view from the old camera.
- On `retarget` it tweens from the current pose to the new target in 900 ms with ease-in-out cubic.
- After the tween, while a character is selected, the camera keeps following the target with smoothing (`followTauMs`, 300 ms), so it follows a moving ped. With no selection it settles at the overview pose and the loop stops.
- The target is the overview pose when nothing is selected, when the ped is not loaded or no longer exists, or when the computed pose is not finite.
- `destroy` only forgets the camera. The taken-over camera is destroyed when the scene ends.

### Face pose (`facepose`)

The camera looks at the head bone (`31086`), raised by `faceZOffset`, from `distance` away at an elevation angle, with `fov` 32. Two optional fields on each ped entry control it (set per slot, see [Scene](#scene)):

| Field           | Default                     | Meaning                                                                                                                               |
| --------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `zoomElevation` | 20° (`defaultElevationDeg`) | Camera elevation above the head                                                                                                       |
| `zoomSide`      | `overview`                  | Side of the ped the camera stands on. `overview`: toward the overview camera. `front`, `left`, `right`: relative to the ped's heading |

### Fading (`PedFader`)

- When nothing is selected, or for the selected ped, the target alpha is 255. Other peds go to 100.
- Alpha moves exponentially with a time constant of 90 ms and is set with `setAlpha(value, false)`.
- Each ped gets its first alpha as soon as it is loaded, without animation. Loading is polled every 100 ms.
- Peds that are not loaded yet or no longer exist are skipped.

### Config

| Value                      | Setting |
| -------------------------- | ------- |
| `ALPHA_IDLE`               | 100     |
| `ALPHA_ACTIVE`             | 255     |
| `ALPHA_TAU_MS`             | 90      |
| `ZOOM.headBone`            | 31086   |
| `ZOOM.distance`            | 1.3     |
| `ZOOM.fov`                 | 32      |
| `ZOOM.durationMs`          | 900     |
| `ZOOM.followTauMs`         | 300     |
| `ZOOM.faceZOffset`         | 0.03    |
| `ZOOM.defaultElevationDeg` | 20      |
| `MAX_FRAME_DT_MS`          | 100     |
| `INTRO_SPEED`              | 2.5     |
| `INTRO_FADE_IN_MS`         | 600     |
| `SCENE_TIME`               | 18      |
