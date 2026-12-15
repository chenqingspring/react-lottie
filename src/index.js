import React from 'react';
import PropTypes from 'prop-types';
import lottie from 'lottie-web';
import { applyColorFilters, colorFiltersAreEqual } from './colorFilters';

const segmentsAreEqual = (a, b) => {
  if (a === b) return true;
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
};

/* `rendererSettings` is usually written as an object literal inside `options`,
   so a re-render creates a new object even when nothing changed. Compare the
   values, not the identity, to avoid reloading the animation on every render
   while still reacting to a real change (issue #98). */
const rendererSettingsAreEqual = (a, b) => {
  if (a === b) return true;
  if (a == null || b == null) return a == null && b == null;
  if (typeof a !== 'object' || typeof b !== 'object') return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every(key => (
    Object.prototype.hasOwnProperty.call(b, key) && a[key] === b[key]
  ));
};

/* lottie-web falls back to the SVG renderer when `options.renderer` is absent,
   so compare the value it actually ends up with. */
const rendererOf = options => (options && options.renderer ? options.renderer : 'svg');

/* `eventListeners` is a prop, so a callback that closes over new state or a
   listener added/removed after mount has to reach the animation. Callbacks have
   no value equality, so compare the event name and the callback identity;
   non-arrays mean "no listeners", the same rule registerEvents() uses. */
const eventListenersAreEqual = (a, b) => {
  if (a === b) return true;
  const previous = Array.isArray(a) ? a : [];
  const next = Array.isArray(b) ? b : [];
  if (previous.length !== next.length) return false;
  return previous.every((listener, index) => {
    const other = next[index];
    if (listener === other) return true;
    if (!listener || !other) return false;
    return listener.eventName === other.eventName
      && listener.callback === other.callback;
  });
};

/* lottie-web normalises `loop` in setParams(): absent, empty, `null` and `true`
   all mean "loop forever", `false` means "play once", and anything else is a
   repeat count. `AnimationItem#setLoop()` stores its argument as-is, so
   normalise the option here to reach the same value lottie-web would have
   picked at load time. */
const loopOf = (options) => {
  const loop = options ? options.loop : undefined;
  if (loop === false) return false;
  if (loop === true || loop === '' || loop == null) return true;
  return parseInt(loop, 10);
};

/* lottie-web crashes deep inside its renderer with "Cannot read property
   'length' of undefined" when the data is not a plain animation object. Accept
   the shapes users actually pass (a namespace import, a frozen ESM object) and
   fail with an actionable message for the rest (#24, #44, #65). */
const normalizeAnimationData = (animationData, path) => {
  if (animationData === undefined || animationData === null) {
    if (!path) {
      throw new Error(
        '[react-lottie] options must include `animationData` (the imported JSON) '
        + 'or `path` (a URL to the JSON file).'
      );
    }
    return animationData;
  }

  if (typeof animationData === 'string') {
    throw new Error(
      '[react-lottie] options.animationData must be an object, not a string. '
      + 'Pass a file path or URL as options.path instead, or call JSON.parse() '
      + 'on JSON text first.'
    );
  }

  /* `import * as animationData` wraps the payload in a `default` property,
     which lottie-web cannot read (#24, #65). */
  if (!Array.isArray(animationData.layers) && animationData.default) {
    return normalizeAnimationData(animationData.default, path);
  }

  /* lottie-web annotates the loaded animation (`__complete`), which throws on
     the frozen objects produced by strict ESM bundlers (#24). */
  if (Object.isFrozen(animationData)) {
    return JSON.parse(JSON.stringify(animationData));
  }

  return animationData;
};

export default class Lottie extends React.Component {
  componentDidMount() {
    const {
      options,
      eventListeners,
      colorFilters,
    } = this.props;

    const {
      loop,
      autoplay,
      animationData,
      renderer = 'svg',
      rendererSettings,
      segments,
    } = options;

    /* Keep the caller's data and filter list around so a later update can tell
       whether either actually changed. */
    this.animationData = animationData;
    this.colorFilters = colorFilters;
    this.locationHref = options.locationHref;
    this.rendererSettings = rendererSettings;
    this.renderer = rendererOf(options);
    this.loop = loopOf(options);
    const filteredAnimationData = applyColorFilters(
      normalizeAnimationData(animationData, options.path),
      colorFilters,
    );

    this.options = {
      container: this.el,
      renderer,
      loop: loop !== false,
      autoplay: autoplay !== false,
      segments: segments !== false,
      animationData: filteredAnimationData,
      rendererSettings,
    };

    this.options = { ...this.options, ...options };
    /* Spreading `options` restored the unfiltered data; use the filtered copy
       after the merge. */
    this.options.animationData = filteredAnimationData;

    if (
      typeof process !== 'undefined'
      && process.env.NODE_ENV !== 'production'
      && Array.isArray(colorFilters)
      && colorFilters.length > 0
      && !animationData
    ) {
      console.warn(
        '[react-lottie] colorFilters requires options.animationData; '
        + 'animations loaded from options.path are not recolored.'
      );
    }

    /* Must happen before the animation is generated: lottie-web bakes the base
       URL into its mask, matte, gradient and filter references (issue #111). */
    this.setLocationHref(options);

    this.anim = lottie.loadAnimation(this.options);
    this.registerEvents(eventListeners);
    this.setSubframe();

    this.applyPlaybackState();
    this.deferPlaybackStateUntilLoaded();
  }

  componentDidUpdate(prevProps) {
    /* Recreate the animation handle if the data, its remote path or the color
       filters changed. Done here rather than in componentWillUpdate, which
       React has deprecated and which is unsafe in concurrent rendering
       (#77, #100, #119). */
    const dataChanged = this.animationData !== this.props.options.animationData;
    const pathChanged = this.options.path !== this.props.options.path;
    const colorFiltersChanged = !colorFiltersAreEqual(
      this.colorFilters,
      this.props.colorFilters,
    );
    /* lottie-web bakes the base URL into each generated `url(#id)` reference,
       so a new href only takes effect when the animation is generated again. */
    const locationHrefChanged = this.locationHref !== this.props.options.locationHref;
    /* `preserveAspectRatio`, `progressiveLoad` and the other renderer settings
       are read by lottie-web when it generates the renderer, so a change has to
       regenerate the animation too (issue #98). */
    const rendererSettingsChanged = !rendererSettingsAreEqual(
      this.rendererSettings,
      this.props.options.rendererSettings,
    );
    /* `renderer` selects the engine that generates the animation (`svg`,
       `canvas` or `html`), so it can only change by loading again. A change
       used to be ignored, which left the animation on the old engine. */
    const rendererChanged = this.renderer !== rendererOf(this.props.options);
    /* The wrapper element is part of lottie-web's configuration, so a new
       element means the animation has to be bound to the new node. */
    const containerChanged = prevProps.as !== this.props.as;

    /* A reload re-registers the listeners below; without a reload the running
       animation would keep the callbacks from mount, so a handler that closes
       over new state or a listener added later would never take effect. */
    const eventListenersChanged = !eventListenersAreEqual(
      prevProps.eventListeners,
      this.props.eventListeners,
    );

    let animationReloaded = false;
    let reloadRestoresFrame = false;
    if (
      dataChanged
      || pathChanged
      || colorFiltersChanged
      || locationHrefChanged
      || rendererSettingsChanged
      || rendererChanged
      || containerChanged
    ) {
      animationReloaded = true;
      const currentFrame = this.anim ? this.anim.currentFrame : 0;
      const wasPaused = this.anim ? this.anim.isPaused : true;
      /* lottie-web cannot recolor a loaded animation and cannot move one to
         another node, so those changes load the same data again. Only then is
         it worth restoring the frame and playback state. */
      const reloadInPlace = !dataChanged && !pathChanged;

      this.deRegisterEvents(prevProps.eventListeners);
      if (this.anim && typeof this.anim.removeEventListener === 'function') {
        this.anim.removeEventListener('DOMLoaded', this.handleAnimationLoaded);
      }
      this.destroy();

      this.animationData = this.props.options.animationData;
      this.colorFilters = this.props.colorFilters;
      this.locationHref = this.props.options.locationHref;
      this.rendererSettings = this.props.options.rendererSettings;
      this.renderer = rendererOf(this.props.options);
      this.loop = loopOf(this.props.options);
      this.options = { ...this.options, ...this.props.options };
      /* `options` is caller-owned and knows nothing about the wrapper, so the
         ref (already pointing at the newly rendered node) wins. */
      this.options.container = this.el;
      /* Spreading does not delete a key the caller dropped, so a removed
         rendererSettings or renderer would otherwise keep its old value. */
      this.options.rendererSettings = this.props.options.rendererSettings;
      this.options.renderer = this.renderer;
      this.options.animationData = applyColorFilters(
        normalizeAnimationData(
          this.props.options.animationData,
          this.props.options.path,
        ),
        this.props.colorFilters,
      );
      this.setLocationHref(this.options);
      this.anim = lottie.loadAnimation(this.options);
      this.registerEvents(this.props.eventListeners);

      /* Keep the frame and playback state so a theme or element change does
         not restart a paused or half-played animation. */
      if (reloadInPlace) {
        reloadRestoresFrame = true;
        if (this.props.segments) this.anim.playSegments(this.props.segments, true);
        if (Number.isFinite(currentFrame)) this.anim.goToAndStop(currentFrame, true);
        if (!wasPaused) this.anim.play();
      } else {
        /* A new remote path is still being fetched; the reload above applied
           the range and hold to an empty handle. Re-apply them on load. */
        this.deferPlaybackStateUntilLoaded();
      }
    } else if (eventListenersChanged) {
      this.deRegisterEvents(prevProps.eventListeners);
      this.registerEvents(this.props.eventListeners);
    }

    /* Only drive playback when a playback prop asks for it. Re-rendering used
       to call play() unconditionally, which started an animation that was
       created with `autoplay: false` and restarted one the caller had paused
       (#32, #43, #58). A newly loaded animation is left to its own `autoplay`
       setting unless one of the playback props overrides it below. */
    const segmentsChanged = !segmentsAreEqual(prevProps.segments, this.props.segments);
    const stoppedChanged = prevProps.isStopped !== this.props.isStopped;
    const playbackChanged = stoppedChanged
      || prevProps.isPaused !== this.props.isPaused
      || segmentsChanged;

    /* A held animation (`isPaused` or `isStopped`) skipped a new range because
       only the playback branch below applied `segments`, and dropping the prop
       never gave the whole timeline back: the old range stayed active forever.
       Apply the range the way mount does and let the held state be restored
       right after, so the playhead moves to the new `fromFrame` and stays put. */
    if (segmentsChanged) {
      if (!this.props.segments) {
        this.anim.resetSegments(true);
      } else if (
        Array.isArray(this.props.segments)
        && this.props.segments.length === 2
        && (this.props.isStopped || this.props.isPaused)
      ) {
        this.playSegments();
      }
    }

    if (this.props.isStopped) {
      /* `stop()` rewinds the playhead, so only apply it when the stopped state
         is new, the range changed or a different animation was loaded. Calling
         it on every update discarded a frame chosen with goToAndStop() through
         a ref on the next unrelated render; an in-place reload already restored
         that frame above. Otherwise re-assert the held state without moving
         the playhead. */
      if (stoppedChanged || segmentsChanged || (animationReloaded && !reloadRestoresFrame)) {
        this.stop();
      } else {
        this.pause();
      }
    } else if (this.props.isPaused) {
      this.pause();
    } else if (playbackChanged) {
      /* Only a new range needs `playSegments()`: `force` re-enters it at its
         start. Replaying an unchanged range on every pause/resume rewound the
         playhead to `fromFrame`, which threw away the frame the docs promise
         `isPaused` keeps. */
      if (this.props.segments && segmentsChanged) {
        this.playSegments();
      } else {
        this.play();
      }
    }

    this.setSpeed();
    this.setDirection();
    this.setSubframe();
    this.setLoop();
  }

  componentWillUnmount() {
    /* A remote animation can still be in flight; its DOMLoaded listener must
       not run against a torn-down instance. */
    if (this.anim && typeof this.anim.removeEventListener === 'function') {
      this.anim.removeEventListener('DOMLoaded', this.handleAnimationLoaded);
    }
    this.deRegisterEvents(this.props.eventListeners);
    this.destroy();
    /* A failed loadAnimation (e.g. invalid animationData) leaves no options. */
    if (this.options) this.options.animationData = null;
    this.anim = null;
  }

  /* Apply the mount-time range and playback props. Called once the animation
     exists and again when a remote animation finishes loading, because
     lottie-web resets the frame range in `configAnimation()` and starts
     playback in `checkLoaded()` when `autoplay` is set. */
  applyPlaybackState() {
    /* Apply a segment passed on mount. The component otherwise only reacts to
       `segments` changes, so the animation used to play the whole timeline
       until the prop was updated. */
    if (this.props.segments && this.props.segments.length === 2) {
      const wasPaused = this.anim.isPaused;
      this.playSegments();
      if (wasPaused) {
        this.pause();
      }
    }

    /* Speed and direction go after the segment: `playSegments()` ends up in
       lottie-web's `adjustSegment()`, which rewrites both to match the order
       of the range. Applying them first (as mount used to) silently dropped a
       negative `speed` or `direction`, while the same props applied to a
       mounted component were honoured. */
    this.setSpeed();
    this.setDirection();

    /* Apply the initial playback props, which are otherwise only read on update */
    if (this.props.isStopped) {
      this.stop();
    } else if (this.props.isPaused) {
      this.pause();
    }
  }

  /* `options.path` animations are fetched after componentDidMount() returns,
     and an animation whose fonts load late finishes even later, so the data is
     not in place when the props above are applied. lottie-web then replaces the
     frame range in `configAnimation()` and starts playback when `autoplay` is
     set, which silently discarded a mount-time `isPaused`/`isStopped` and
     `segments`. Re-apply them once the animation reports it is ready; the
     listener removes itself so later loads do not reset the playhead. */
  deferPlaybackStateUntilLoaded() {
    if (!this.anim || this.anim.isLoaded) return;
    if (typeof this.anim.addEventListener !== 'function') return;
    this.anim.addEventListener('DOMLoaded', this.handleAnimationLoaded);
  }

  handleAnimationLoaded = () => {
    if (!this.anim) return;
    this.anim.removeEventListener('DOMLoaded', this.handleAnimationLoaded);
    this.applyPlaybackState();
  }

  setSpeed() {
    this.anim.setSpeed(this.props.speed);
  }

  /* `loop` is read on every frame, so a change can be applied to the running
     animation instead of loading it again. It used to be read only on mount,
     which left an animation looping (the default) after the caller turned it
     off, and ignored a repeat count set later. */
  setLoop() {
    const loop = loopOf(this.props.options);
    if (this.loop === loop) return;
    this.loop = loop;
    this.anim.setLoop(loop);
  }

  /* lottie-web's `playSegments()` calls `adjustSegment()`, which rewrites the
     direction to match the order of the range: a reversed range ([90, 45])
     plays backwards. Falling back to the documented default (1) after that
     would force every reversed range forward on the next render, so keep the
     range's own direction when the prop is absent. An explicit `direction`
     always wins. */
  setDirection() {
    const { direction, segments } = this.props;
    if (direction != null) {
      this.anim.setDirection(direction);
      return;
    }
    const reversed = Array.isArray(segments)
      && segments.length === 2
      && segments[1] < segments[0];
    this.anim.setDirection(reversed ? -1 : 1);
  }

  /* `isSubframe` mirrors lottie-web's setSubframe(): with it enabled (the
     default) frames are interpolated, with it disabled `enterFrame` fires only
     on whole After Effects frames (issue #71). */
  setSubframe() {
    this.anim.setSubframe(this.props.isSubframe);
  }

  /* lottie-web writes its internal mask, matte, gradient and filter references
     as `url(<locationHref>#id)`. Safari resolves them against the page's base
     URL, so a `<base href>` (or a mismatched asset URL) makes it drop the
     masks; other browsers are more forgiving. lottie-web's documented fix is
     the global `setLocationHref()`, which has to run before the animation is
     generated (issue #111). Passing `options.locationHref` lets callers do
     that without importing lottie-web themselves, which also works when the
     bundler gives them a different copy of the player. */
  setLocationHref(options) {
    if (options.locationHref != null) {
      lottie.setLocationHref(options.locationHref);
    }
  }

  play() {
    this.anim.play();
  }

  /* lottie-web addresses frames relative to the active segment: `goToAndStop()`
     stores the *raw* frame and the renderer draws `raw + firstFrame`. Inside a
     `segments` range `firstFrame` is the range's start, so the composition
     frame the caller asked for came out shifted by that start (`[10, 90]` with
     `goToAndStop(45, true)` drew frame 55). Subtract the range start so the ref
     API keeps using the same composition frames as the `segments` prop; without
     a range `firstFrame` is 0 and the value passes through unchanged.
     A time in seconds is already relative to the range start, and a marker name
     (or any non-numeric value) has to reach lottie-web untouched so that it can
     resolve it, so only frame mode is translated. */
  frameInRange(value, isFrame) {
    if (!isFrame) return value;
    const frame = Number(value);
    const firstFrame = this.anim ? this.anim.firstFrame : 0;
    if (!Number.isFinite(frame) || !firstFrame) return value;
    return frame - firstFrame;
  }

  /* Frame/marker control from a ref, e.g. to sync an animation to scroll.
     `isFrame` false treats the value as a time in seconds (issue #40). */
  goToAndStop(value, isFrame) {
    this.anim.goToAndStop(this.frameInRange(value, isFrame), isFrame);
  }

  goToAndPlay(value, isFrame) {
    this.anim.goToAndPlay(this.frameInRange(value, isFrame), isFrame);
  }

  playSegments() {
    /* Passing `force` replays the new segments even if the animation is
       already running, so a segments prop change takes effect immediately. */
    this.anim.playSegments(this.props.segments, true);
  }

  stop() {
    this.anim.stop();

    /* lottie-web's `stop()` rewinds to raw frame 0, which for a reversed range
       is its `toFrame` (adjustSegment() makes `firstFrame` the smaller bound).
       The documented contract is that a held playhead sits on `fromFrame` —
       the frame playback would start from on resume — so park there. A
       forward range already starts at raw 0 and is left untouched. */
    const { segments } = this.props;
    if (
      Array.isArray(segments)
      && segments.length === 2
      && segments[1] < segments[0]
    ) {
      this.anim.goToAndStop(this.anim.totalFrames - 0.001, true);
    }
  }

  pause() {
    this.anim.pause();
  }

  destroy() {
    /* The animation may already be gone, e.g. after a fast unmount or a
       failed loadAnimation call (issue #51). */
    if (!this.anim) return;
    this.anim.destroy();
  }

  registerEvents(eventListeners) {
    /* `eventListeners` is array-valued and defaults to `[]`, but a wrapper
       component (React.lazy, an HOC, a prop spread with `null`) can hand us
       something else. Treat anything that is not an array as "no listeners";
       blindly calling forEach used to crash on mount and unmount (#137). */
    if (!this.anim || !Array.isArray(eventListeners)) return;
    eventListeners.forEach((eventListener) => {
      this.anim.addEventListener(eventListener.eventName, eventListener.callback);
    });
  }

  deRegisterEvents(eventListeners) {
    if (!this.anim || !Array.isArray(eventListeners)) return;
    eventListeners.forEach((eventListener) => {
      this.anim.removeEventListener(eventListener.eventName, eventListener.callback);
    });
  }

  handleClickToPause = () => {
    // The pause() method is for handling pausing by passing a prop isPaused
    // This method is for handling the ability to pause by clicking on the animation
    if (this.anim.isPaused) {
      this.anim.play();
    } else {
      this.anim.pause();
    }
  }

  render() {
    const {
      width,
      height,
      margin,
      ariaRole,
      ariaLabel,
      isClickToPauseDisabled,
      title,
      tabIndex,
      as: Container,
    } = this.props;

    const getSize = (initial) => {
      let size;

      if (typeof initial === 'number') {
        size = `${initial}px`;
      } else {
        size = initial || '100%';
      }

      return size;
    };

    const lottieStyles = {
      width: getSize(width),
      height: getSize(height),
      overflow: 'hidden',
      /* `margin` is a prop so callers do not have to fight the default through
         `style` on browsers where centring with `0 auto` misbehaves (#107). */
      margin: getSize(margin),
      outline: 'none',
      ...this.props.style,
    };

    const onClickHandler = isClickToPauseDisabled ? () => null : this.handleClickToPause;

    return (
      // Click-to-pause is intentional and role="button" is set by default;
      // keyboard control is not part of the API yet.
      <Container
        ref={(c) => {
          this.el = c;
        }}
        style={lottieStyles}
        onClick={onClickHandler}
        title={title}
        role={ariaRole}
        aria-label={ariaLabel}
        tabIndex={tabIndex}
      />
    );
  }
}

Lottie.propTypes = {
  eventListeners: PropTypes.arrayOf(PropTypes.object),
  options: PropTypes.object.isRequired,
  colorFilters: PropTypes.arrayOf(PropTypes.shape({
    keypath: PropTypes.string.isRequired,
    color: PropTypes.string.isRequired,
  })),
  height: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  width: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  margin: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  isStopped: PropTypes.bool,
  isPaused: PropTypes.bool,
  speed: PropTypes.number,
  segments: PropTypes.arrayOf(PropTypes.number),
  direction: PropTypes.number,
  isSubframe: PropTypes.bool,
  ariaRole: PropTypes.string,
  ariaLabel: PropTypes.string,
  isClickToPauseDisabled: PropTypes.bool,
  title: PropTypes.string,
  style: PropTypes.object,
  tabIndex: PropTypes.number,
  as: PropTypes.elementType,
};

Lottie.defaultProps = {
  eventListeners: [],
  colorFilters: [],
  isStopped: false,
  isPaused: false,
  speed: 1,
  isSubframe: true,
  ariaRole: 'button',
  ariaLabel: 'animation',
  isClickToPauseDisabled: false,
  title: '',
  tabIndex: 0,
  as: 'div',
  margin: '0 auto',
};
