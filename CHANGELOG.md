# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [2.5.12](https://github.com/chenqingspring/react-lottie/compare/v2.5.11...v2.5.12) (2026-12-20)

### Security

* document that lottie-web compiles the expressions saved in an animation with `eval` when the file loads, and that both `options.animationData` and `options.path` reach that compiler: an animation from a source you do not control (user-uploaded JSON, a URL taken from user input, an unreviewed third-party export) can execute arbitrary JavaScript in the page's origin with access to the DOM, storage and the user's session. The README now tells callers to treat animation files like code, to disable expressions with `rendererSettings: { runExpressions: false }` inside `options` when the data cannot be fully trusted, and to keep a Content Security Policy without `'unsafe-eval'` unless every animation loaded is trusted; the existing expression-error advice no longer suggests relaxing CSP for animations you did not write ([eb7043f](https://github.com/chenqingspring/react-lottie/commit/eb7043f944133330ffef2cce7b84ad4b31484472))

### CI

* declare `permissions: contents: read` at the workflow level so the default branch token cannot push or create releases if a dependency or install script is compromised ([396b21c](https://github.com/chenqingspring/react-lottie/commit/396b21c59e499501bc0ff8cb71168165cd10304f))

### Documentation

* add a README-contract test pinning the untrusted-animation warning and the `runExpressions: false` opt-out, and a component test proving the opt-out skips `eval` while the default still evaluates expressions

### [2.5.11](https://github.com/chenqingspring/react-lottie/compare/v2.5.10...v2.5.11) (2026-12-15)


### Bug Fixes

* keep a ref jump while `isStopped` is set across unrelated re-renders: every update re-ran `stop()`, which rewound the playhead to the first frame of the range and discarded a frame chosen with `goToAndStop()` through a ref even though the docs promise the jump holds until `play()`. `stop()` now runs only when `isStopped` becomes true, when the `segments` range changes, or when different animation data or a new `path` is loaded; an unrelated re-render and an in-place reload such as a `rendererSettings` change restore the frame and re-assert pause without moving the playhead ([1f7f21c](https://github.com/chenqingspring/react-lottie/commit/1f7f21c3a800269c2ba56464bbd96ab6154de4fc))

### Documentation

* document that a stopped ref jump survives unrelated re-renders and in-place reloads, that a new `animationData` or `path` resets it to the segment's first frame, and that `isStopped` still pauses a ref `play()`/`goToAndPlay()` on the next render

## [2.5.10](https://github.com/chenqingspring/react-lottie/compare/v2.5.9...v2.5.10) (2026-12-14)

### CI

* audit dependencies against the public registry on every push and pull request. `npm audit` reads the configured registry, and the npm mirror used here does not implement the advisories API, so an audit could not answer at all; `npm run audit` pins `registry.npmjs.org` and separates the two cases that matter for a published library: a production advisory fails the run, a devDependency advisory is printed with its version range and the chain that pulls it in but does not fail, because it never reaches a consumer's `node_modules`. A registry that cannot answer exits non-zero, so "could not check" never reads as "clean"

### Documentation

* document the audit script in CONTRIBUTING, including why the remaining devDependency advisories (all tracing to `enzyme`) are reported rather than gated, and why a Dependabot bump should be rebased on `master` and judged by the advisory range rather than the branch name

## [2.5.9](https://github.com/chenqingspring/react-lottie/compare/v2.5.8...v2.5.9) (2026-12-13)

### Bug Fixes

* address composition frames with `goToAndStop()`/`goToAndPlay()` through a ref while a `segments` range is active: lottie-web stores the *raw* frame and draws `raw + firstFrame`, so inside `segments={[45, 90]}` a `goToAndStop(60, true)` landed on frame 105 instead of 60. The value is now shifted by the range start, so the ref API keeps using the same composition frames as the `segments` prop; without a range the value passes through unchanged, a time in seconds stays relative to the range start, and a marker name still reaches lottie-web to be resolved

### Documentation

* document that ref frame numbers are composition frames inside a segment, that a time in seconds is relative to the range start, and that a jump holds the frame until `play()`
* Storybook demo `with-segments` gains a go-to-frame control that drives `goToAndStop()` through the ref

## [2.5.8](https://github.com/chenqingspring/react-lottie/compare/v2.5.7...v2.5.8) (2026-12-12)

### Bug Fixes

* keep the paused frame when `isPaused` resumes inside a `segments` range: every pause/resume replayed the range with `force`, and lottie-web's `adjustSegment()` moved the playhead back to `fromFrame`, so resuming jumped to the start of the range instead of continuing where it stopped as the `isPaused` docs promise. A plain resume now only calls `play()`; a changed `segments` value still restarts at the new `fromFrame`, and `isStopped` still discards the position

### Documentation

* document that resuming from `isPaused` keeps the paused frame inside a segment, and that only a new `segments` value restarts the range
* Storybook demo `with-segments` shows the current frame so pause/resume and range changes are visible

## [2.5.7](https://github.com/chenqingspring/react-lottie/compare/v2.5.6...v2.5.7) (2026-12-11)

### Bug Fixes

* hold a stopped reversed `segments` range on its `fromFrame`: `isStopped` calls lottie-web's `stop()`, which rewinds to range-relative frame 0, and for a reversed range (`[90, 45]`) that is the range's `toFrame` (45). `isPaused`, a held segment change and the docs all park the playhead on `fromFrame` (90), so the stopped state now matches, both on mount and when the range changes, including animations loaded from `options.path`

### Documentation

* document that `isStopped` resets to the first frame of the current segment, which is `fromFrame` for a reversed range
* Storybook demo `with-segments` gains a Stop/Resume control so the stopped state, including a reversed range, can be exercised

## [2.5.6](https://github.com/chenqingspring/react-lottie/compare/v2.5.5...v2.5.6) (2026-12-10)

### Bug Fixes

* apply mount-time playback props to animations loaded from `options.path`: lottie-web fetches the JSON after mount, then resets the frame range in `configAnimation()` and starts playing when `autoplay` is set, so an `isPaused`/`isStopped` and a `segments` range passed on the first render were silently discarded once the data arrived. They are now re-applied when the animation reports `DOMLoaded`
* keep the `segments` range when a new `options.path` is loaded: the reload used to apply the range to the not-yet-loaded handle, so the new animation played the whole timeline

### Documentation

* document that playback props can be set before a `path` animation has loaded
* Storybook demo `with-remote-path`: a `beating-heart.json` fetched from `public/`, held on mount, with a play/pause toggle and a segment preset



### Bug Fixes

* honour `direction` and a negative `speed` on an animation created with a `segments` prop: mount applied both before lottie-web's `adjustSegment()` rewrote them to match the order of the range, so the animation silently played forward at normal speed while a mounted component honoured the same props
* keep a reversed `segments` range (`[90, 45]`) playing backwards across re-renders; the documented direction default (1) used to be re-applied on every render and flipped the range forward

### Documentation

* document reversed ranges, and that an explicit `direction` overrides the order of the range
* Storybook demo `with-segments` gains a direction control (auto / forward / backward), a reversed-range preset and a negative speed range

## [2.5.4](https://github.com/chenqingspring/react-lottie/compare/v2.5.3...v2.5.4) (2026-12-08)

### Bug Fixes

* apply a `segments` change while the animation is held: with `isPaused` or `isStopped` set the new range used to be ignored, so the animation kept the old range until it was reloaded. The playhead now moves to the new `fromFrame` and stays held
* restore the whole timeline when `segments` is removed; the old range used to stay active for the rest of the animation's life

### Documentation

* document changing `segments` while paused or stopped, and dropping the prop to get the whole timeline back
* Storybook demo `with-segments` gains a pause toggle, preset ranges and a whole-timeline reset

## [2.5.3](https://github.com/chenqingspring/react-lottie/compare/v2.5.2...v2.5.3) (2026-11-30)

### Bug Fixes

* re-register `eventListeners` when the prop changes on a mounted component, so a callback that closes over new state, or a listener added or removed after mount, takes effect on the running animation (the animation used to keep the callbacks from `componentDidMount` until it was reloaded by a data, `path` or renderer change)

### Documentation

* document updating `eventListeners` after mount, and that callback identity decides whether a listener is re-bound
* Storybook demo `lottie-event-listeners` with a live `complete` log, a label switch and a replay button

## [2.5.2](https://github.com/chenqingspring/react-lottie/compare/v2.5.1...v2.5.2) (2026-11-13)

### Bug Fixes

* apply a changed `options.loop` to the running animation instead of ignoring it until the next load: `false` now plays once and a number plays that many times even when set after mount, and the current frame and play/pause state are kept (a change used to be silently ignored)

### Documentation

* document changing `options.loop` on a mounted component, and correct the props table: `loop` and `autoplay` default to `true`, matching lottie-web
* Storybook demo `lottie-loop` with a live loop / play-once / repeat-count toggle and a restart button

## [2.5.1](https://github.com/chenqingspring/react-lottie/compare/v2.5.0...v2.5.1) (2026-11-13)

### Bug Fixes

* regenerate the animation when `options.renderer` changes, so a mounted component can switch between the `svg`, `canvas` and `html` engines and keeps its current frame and play/pause state; dropping the key falls back to `svg` (a change used to be silently ignored)

### Documentation

* document switching `options.renderer` on a mounted component, and that a light `lottie-web` build registers one renderer only
* Storybook demo `lottie-renderer` with a live `svg` / `canvas` toggle next to both engines on their own component

## [2.5.0](https://github.com/chenqingspring/react-lottie/compare/v2.4.2...v2.5.0) (2026-11-10)

### Features

* regenerate the animation when `options.rendererSettings` changes, so `preserveAspectRatio` and the other renderer settings can be switched on a mounted component; the current frame and play/pause state are kept, and recreating an equal object does not reload anything ([#98](https://github.com/chenqingspring/react-lottie/issues/98))
* Storybook demo of the live `preserveAspectRatio` toggle next to the three static modes

### Documentation

* document switching `rendererSettings` on a mounted component instead of remounting the animation ([#98](https://github.com/chenqingspring/react-lottie/issues/98))

## [2.4.2](https://github.com/chenqingspring/react-lottie/compare/v2.4.1...v2.4.2) (2026-11-09)

### Documentation

* state that there is no npm version requirement, and why 1.x printed an `Unsupported engine` warning with npm 6 and newer ([#87](https://github.com/chenqingspring/react-lottie/issues/87))

## [2.4.1](https://github.com/chenqingspring/react-lottie/compare/v2.4.0...v2.4.1) (2026-11-08)

### Documentation

* explain that `rendererSettings` belongs inside `options`, not on `<Lottie />`, and how `preserveAspectRatio` fits (`meet`), crops (`slice`) or stretches (`none`) an animation ([#98](https://github.com/chenqingspring/react-lottie/issues/98))
* explain why an embedded base64 image can raise `Invalid or unexpected token` from an `eval` inside a lottie expression, and how to find the offending expression ([#88](https://github.com/chenqingspring/react-lottie/issues/88))
* document taking a presentational animation out of the tab order and exposing it to screen readers with `tabIndex`, `ariaRole` and `ariaLabel` ([#130](https://github.com/chenqingspring/react-lottie/issues/130))
* add a Storybook demo of the `preserveAspectRatio` modes on a square animation in a wide container

## [2.4.0](https://github.com/chenqingspring/react-lottie/compare/v2.3.3...v2.4.0) (2026-11-08)

### Features

* apply `options.locationHref` before loading, so Safari keeps the masks, mattes, gradients and filters that lottie-web bakes into `url(#id)` references when the page uses a `<base>` tag or is served from a sub-path; changing it reloads the animation ([#111](https://github.com/chenqingspring/react-lottie/issues/111))
* expose the container `margin` as a prop, accepting any CSS `margin` value or a number of pixels (default `0 auto`), applied before `style` so an explicit `style.margin` still wins ([#107](https://github.com/chenqingspring/react-lottie/issues/107))

### Documentation

* explain how to load animation data from a URL and why a URL belongs in `options.path`, not `animationData` ([#106](https://github.com/chenqingspring/react-lottie/issues/106))
* explain the default click-to-pause behaviour and the `isClickToPauseDisabled` opt-out ([#110](https://github.com/chenqingspring/react-lottie/issues/110))
* state that the `componentWill*` lifecycles deprecated in React 16.3 and removed in React 17 are not used ([#112](https://github.com/chenqingspring/react-lottie/issues/112), [#119](https://github.com/chenqingspring/react-lottie/issues/119))

## [2.3.3](https://github.com/chenqingspring/react-lottie/compare/v2.3.2...v2.3.3) (2026-11-08)

### Documentation

* document animations that reference raster images: the `assets` array, the `assetsPath` option and rewriting assets to bundler-hashed URLs ([#49](https://github.com/chenqingspring/react-lottie/issues/49), [#59](https://github.com/chenqingspring/react-lottie/issues/59))
* document aliasing `lottie-web` to `lottie_light`, `lottie_light_canvas` or `lottie_light_html` to cut the bundled player by about 45% ([#79](https://github.com/chenqingspring/react-lottie/issues/79))
* document server-side rendering and add a regression test that renders the component in a Node process without a DOM ([#17](https://github.com/chenqingspring/react-lottie/issues/17))

## [2.3.2](https://github.com/chenqingspring/react-lottie/compare/v2.3.1...v2.3.2) (2026-11-07)

### Bug Fixes

* accept a namespace import (`import * as animationData`) by unwrapping its `default` export and clone frozen animation objects before handing them to lottie-web, so they no longer fail with `Cannot read property 'length' of undefined` (#24, #65)
* throw an actionable error when `options.animationData` is a string or when neither `animationData` nor `path` is provided, instead of lottie-web's `Cannot create property 'tf' on string` / `Cannot read property 'length' of undefined` deep in the renderer (#44)
* fix the README examples that read `.default` from a default import, which passed `undefined` as the animation data

## [2.3.1](https://github.com/chenqingspring/react-lottie/compare/v2.3.0...v2.3.1) (2026-11-05)

### Bug Fixes

* tolerate a missing or non-array `eventListeners` prop instead of throwing `eventListeners.forEach is not a function` on mount and unmount, which could break animations rendered through `React.lazy` ([#137](https://github.com/chenqingspring/react-lottie/issues/137))

## [2.3.0](https://github.com/chenqingspring/react-lottie/compare/v2.2.0...v2.3.0) (2026-11-05)

### Features

* add an `as` prop to choose the element rendered around the animation, so `<Lottie as="span" />` can be nested in a `<p>` without invalid HTML. Changing `as` rebinds the animation to the new node and keeps the current frame ([#73](https://github.com/chenqingspring/react-lottie/issues/73))

## [2.2.0](https://github.com/chenqingspring/react-lottie/compare/v2.1.0...v2.2.0) (2026-11-05)

### Features

* add a `colorFilters` prop that replaces the colors of fills, strokes and solid layers by keypath, mirroring lottie-react-native's API. The filters are applied to a copy of `animationData`; changing them reloads the animation while preserving the current frame and playback state ([#144](https://github.com/chenqingspring/react-lottie/issues/144))

## [2.1.0](https://github.com/chenqingspring/react-lottie/compare/v2.0.1...v2.1.0) (2026-11-05)

### Features

* add an `isSubframe` prop that is passed to lottie-web's `setSubframe()`, so `enterFrame` can fire only on whole After Effects frames, e.g. to trigger audio exactly on frame boundaries ([#71](https://github.com/chenqingspring/react-lottie/issues/71))
* expose `goToAndStop(frame, isFrame)` and `goToAndPlay(frame, isFrame)` on the component instance, which makes it possible to drive an animation from scroll position or jump to an exact frame/marker through a `ref` ([#40](https://github.com/chenqingspring/react-lottie/issues/40))

### Bug Fixes

* keep a playing animation running when an unrelated prop changes; added a regression test for the state-change pause reported in [#43](https://github.com/chenqingspring/react-lottie/issues/43)

## [2.0.1](https://github.com/chenqingspring/react-lottie/compare/v2.0.0...v2.0.1) (2026-11-05)

### Bug Fixes

* apply the `segments` prop on mount, so an animation starts inside the requested range instead of playing the full timeline until the prop changes; an animation created with `autoplay: false` stays paused at the start of the range

## [2.0.0](https://github.com/chenqingspring/react-lottie/compare/v1.2.10...v2.0.0) (2026-11-04)

This release folds in the changes that were prepared as 1.2.11 (never
published) and modernizes the development toolchain.

### Breaking Changes

* the `react` peer dependency is now `>=16.8.0` (previously `>=15.0.0`);
  React 15 is no longer supported. The component is tested against React 18
  and works with React 19.
* import animation JSON with a default import
  (`import animationData from './pinjump.json'`). A namespace import
  (`import * as animationData`) yields a frozen ESM module object that
  lottie-web cannot annotate, which fails under Vite and other strict ESM
  bundlers.

### Features

* add a `tabIndex` prop so presentational animations can be removed from the tab order ([#130](https://github.com/chenqingspring/react-lottie/issues/130))
* support the `renderer` option and document it in the README
* print a highlighted maintenance banner after `npm install` (maintained automatically by Relay; report bugs and feature requests on GitHub; https://get-relay.cc) and document it in the README

### Bug Fixes

* leave playback alone on re-renders unless a playback prop changed, so an `autoplay: false` animation no longer starts itself and a paused one is not restarted; a re-created but equal `segments` array no longer replays the animation ([#32](https://github.com/chenqingspring/react-lottie/issues/32), [#43](https://github.com/chenqingspring/react-lottie/issues/43))
* apply the initial `isStopped`, `isPaused` and `direction` props on mount instead of only on update
* replay changed segments immediately by passing `force` to `playSegments` ([#82](https://github.com/chenqingspring/react-lottie/issues/82))
* reload the animation when the remote `path` option changes ([#99](https://github.com/chenqingspring/react-lottie/issues/99))
* run the data/path reload on modern React instead of the deprecated `componentWillUpdate` ([#77](https://github.com/chenqingspring/react-lottie/issues/77))
* guard `destroy()` when the animation was never created ([#51](https://github.com/chenqingspring/react-lottie/issues/51))
* make the imperative `pause()` method actually pause, and stop restarting a paused animation on unrelated prop updates ([#58](https://github.com/chenqingspring/react-lottie/issues/58))
* drop the runtime dependency on `babel-runtime`, which broke consumers' builds ([#177](https://github.com/chenqingspring/react-lottie/issues/177))

### [1.2.10](https://github.com/chenqingspring/react-lottie/compare/v1.2.9...v1.2.10) (2024-11-30)


### Bug Fixes

* add babel-runtime ([eb089a4](https://github.com/chenqingspring/react-lottie/commit/eb089a4335a85a2996159762c8860673bf45b547))

### [1.2.9](https://github.com/chenqingspring/react-lottie/compare/v1.2.8...v1.2.9) (2024-11-22)

### [1.2.8](https://github.com/chenqingspring/react-lottie/compare/v1.2.7...v1.2.8) (2024-11-20)

### [1.2.7](https://github.com/chenqingspring/react-lottie/compare/v1.2.6...v1.2.7) (2024-11-16)


### Bug Fixes

* repository.url ([4093792](https://github.com/chenqingspring/react-lottie/commit/409379290c78fd9ef4e029b689e0a7028e9bb67d))

### [1.2.6](https://github.com/chenqingspring/react-lottie/compare/v1.2.5...v1.2.6) (2024-11-16)


### Features

* update lottie-web to latest ([8018d02](https://github.com/chenqingspring/react-lottie/commit/8018d02c0c5a42b315d3f1e3e4d2edb9572e5d46))

<a name="1.2.5"></a>
## [1.2.5](https://github.com/chenqingspring/react-lottie/compare/v1.2.4...v1.2.5) (2024-11-16)



<a name="1.2.4"></a>
## [1.2.4](https://github.com/chenqingspring/react-lottie/compare/v1.2.3...v1.2.4) (2024-01-04)



<a name="1.2.3"></a>
## [1.2.3](https://github.com/chenqingspring/react-lottie/compare/v1.2.2...v1.2.3) (2018-06-14)



<a name="1.2.2"></a>
## [1.2.2](https://github.com/chenqingspring/react-lottie/compare/v1.2.1...v1.2.2) (2018-06-14)



<a name="1.2.1"></a>
## [1.2.1](https://github.com/chenqingspring/react-lottie/compare/v1.2.0...v1.2.1) (2018-06-14)



<a name="1.2.0"></a>
# [1.2.0](https://github.com/chenqingspring/react-lottie/compare/v1.1.0...v1.2.0) (2018-06-14)


### Features

* Allow custom styles (helps fix [#18](https://github.com/chenqingspring/react-lottie/issues/18)) ([d624a51](https://github.com/chenqingspring/react-lottie/commit/d624a51))



<a name="1.1.0"></a>
# [1.1.0](https://github.com/chenqingspring/react-lottie/compare/v1.0.0...v1.1.0) (2018-04-03)



<a name="1.0.0"></a>
# [1.0.0](https://github.com/chenqingspring/react-lottie/compare/v0.2.5...v1.0.0) (2018-01-17)



<a name="0.2.5"></a>
## [0.2.5](https://github.com/chenqingspring/react-lottie/compare/v0.2.4...v0.2.5) (2017-12-12)



<a name="0.2.4"></a>
## [0.2.4](https://github.com/chenqingspring/react-lottie/compare/v0.2.3...v0.2.4) (2017-11-08)



<a name="0.2.3"></a>
## [0.2.3](https://github.com/chenqingspring/react-lottie/compare/v0.2.2...v0.2.3) (2017-11-06)



<a name="0.2.2"></a>
## [0.2.2](https://github.com/chenqingspring/react-lottie/compare/v0.2.1...v0.2.2) (2017-10-14)



<a name="0.2.1"></a>
## [0.2.1](https://github.com/chenqingspring/react-lottie/compare/v0.2.0...v0.2.1) (2017-08-21)



<a name="0.2.0"></a>
# [0.2.0](https://github.com/chenqingspring/react-lottie/compare/v0.1.1...v0.2.0) (2017-08-21)



<a name="0.1.1"></a>
## [0.1.1](https://github.com/chenqingspring/react-lottie/compare/v0.1.0...v0.1.1) (2017-07-07)



<a name="0.1.0"></a>
# [0.1.0](https://github.com/chenqingspring/react-lottie/compare/v0.0.8...v0.1.0) (2017-06-27)



<a name="0.0.8"></a>
## [0.0.8](https://github.com/chenqingspring/react-lottie/compare/v0.0.7...v0.0.8) (2017-04-24)



<a name="0.0.7"></a>
## [0.0.7](https://github.com/chenqingspring/react-lottie/compare/v0.0.6...v0.0.7) (2017-04-24)



<a name="0.0.6"></a>
## [0.0.6](https://github.com/chenqingspring/react-lottie/compare/v0.0.5...v0.0.6) (2017-04-22)



<a name="0.0.5"></a>
## [0.0.5](https://github.com/chenqingspring/react-lottie/compare/v0.0.4...v0.0.5) (2017-04-22)



<a name="0.0.4"></a>
## 0.0.4 (2017-04-22)
