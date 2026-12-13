import React from 'react';
import Lottie from '../index';
import animationDataA from './pinjump.json';
import animationDataB from './TwitterHeart.json';

export default class LottieControlSegment extends React.Component {

  constructor(props) {
    super(props);

    this.state = {
      isStopped: false,
      isPaused: false,
      speed: 1,
      /* `undefined` leaves the direction to the order of the segment range. */
      direction: undefined,
      isDataA: true,
      segment: [0, 50],
      frame: 0,
      jumpTo: '30',
    };
    this.animRef = React.createRef();
  }

  /* Show the playhead so pause/resume is visible: `isPaused` keeps the frame,
     a new range restarts at its `fromFrame`. Polled rather than driven by the
     animation's `enterFrame` event: `isStopped` re-runs `stop()` on every
     update, which emits `enterFrame`, so a listener that calls setState would
     feed a render loop. */
  componentDidMount() {
    this.frameTimer = setInterval(this.readFrame, 150);
  }

  componentWillUnmount() {
    clearInterval(this.frameTimer);
  }

  readFrame = () => {
    const lottie = this.animRef.current;
    if (!lottie || !lottie.anim) return;
    const frame = Math.round(lottie.anim.firstFrame + lottie.anim.currentFrame);
    this.setState(state => (state.frame === frame ? null : { frame }));
  }

  /* A range set while the animation is paused or stopped still takes effect:
     the playhead jumps to the new `fromFrame` and stays held. */
  setSegment = (segment) => {
    this.setState({ segment });
  }

  setBound = (index, value) => {
    const segment = this.state.segment ? [...this.state.segment] : [0, 50];
    segment[index] = parseInt(value, 10) || 0;
    this.setSegment(segment);
  }

  togglePause = () => {
    this.setState(state => ({ isPaused: !state.isPaused }));
  }

  toggleDirection = () => {
    this.setState(state => ({
      direction: state.direction === undefined ? 1 : (state.direction === 1 ? -1 : undefined),
    }));
  }

  toggleStop = () => {
    this.setState(state => ({ isStopped: !state.isStopped, isPaused: false }));
  }

  /* The ref API takes composition frames, the same numbers the range uses, so
     a jump inside `segments` lands on the frame that was typed rather than on
     that frame counted from the start of the range. */
  jumpToFrame = () => {
    const lottie = this.animRef.current;
    if (!lottie) return;
    const frame = parseFloat(this.state.jumpTo);
    lottie.goToAndStop(Number.isFinite(frame) ? frame : 0, true);
    this.readFrame();
  }

  render() {
    const centerStyle = {
      display: 'block',
      margin: '10px auto',
      textAlign: 'center',
    };
    const {
      isStopped,
      isPaused,
      direction,
      speed,
      isDataA,
      segment,
      frame,
      jumpTo,
    } = this.state;
    const startFrame = segment ? segment[0] : '';
    const endFrame = segment ? segment[1] : '';
    const directionLabel = direction === undefined
      ? 'auto (range order)'
      : (direction === 1 ? 'forward' : 'backward');
    const directionButton = direction === undefined
      ? 'Force forward'
      : (direction === 1 ? 'Force backward' : 'Back to auto');
    const defaultOptions = { animationData: (isDataA ? animationDataA : animationDataB) };

    return (<div>
      <Lottie
        ref={this.animRef}
        options={defaultOptions}
        height={400}
        width={400}
        isStopped={isStopped}
        isPaused={isPaused}
        speed={speed}
        segments={segment}
        direction={direction}
      />

      <p style={centerStyle}>Frame: {frame}</p>
      <p style={centerStyle}>Speed: x{speed}</p>
      <input
        style={centerStyle}
        type="range" value={speed} min="-1" max="3" step="0.5"
        onChange={e => this.setState({ speed: e.currentTarget.value })}
      />
      <p style={centerStyle}>
        Direction: {directionLabel}
      </p>
      <div style={centerStyle}>
        <button type="button" onClick={this.toggleDirection}>
          {directionButton}
        </button>
      </div>
      <p style={centerStyle}>
        Segment range: {segment ? `[${startFrame}, ${endFrame}]` : 'whole timeline'}
      </p>
      <div style={centerStyle}>
        <input
          type="text" value={startFrame}
          onChange={e => this.setBound(0, e.currentTarget.value)}
        />
        <input
          type="text" value={endFrame}
          onChange={e => this.setBound(1, e.currentTarget.value)}
        />
      </div>
      <div style={centerStyle}>
        <button type="button" onClick={this.togglePause}>
          {isPaused ? 'Play' : 'Pause'}
        </button>
        <button type="button" onClick={this.toggleStop}>
          {isStopped ? 'Resume' : 'Stop'}
        </button>
        <button type="button" onClick={() => this.setSegment([0, 30])}>
          Range [0, 30]
        </button>
        <button type="button" onClick={() => this.setSegment([45, 90])}>
          Range [45, 90]
        </button>
        <button type="button" onClick={() => this.setSegment([90, 45])}>
          Reversed [90, 45]
        </button>
        <button type="button" onClick={() => this.setSegment(undefined)}>
          Whole timeline
        </button>
      </div>
      <p style={centerStyle}>
        Jump with the ref API (composition frames)
      </p>
      <div style={centerStyle}>
        <input
          type="text" value={jumpTo}
          onChange={e => this.setState({ jumpTo: e.currentTarget.value })}
        />
        <button type="button" onClick={this.jumpToFrame}>
          Go to frame
        </button>
      </div>
    </div>);
  }
}
