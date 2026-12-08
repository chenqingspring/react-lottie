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
      direction: 1,
      isDataA: true,
      segment: [0, 50],
    };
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
    } = this.state;
    const startFrame = segment ? segment[0] : '';
    const endFrame = segment ? segment[1] : '';
    const defaultOptions = { animationData: (isDataA ? animationDataA : animationDataB) };

    return (<div>
      <Lottie
        options={defaultOptions}
        height={400}
        width={400}
        isStopped={isStopped}
        isPaused={isPaused}
        speed={speed}
        segments={segment}
        direction={direction}
      />

      <p style={centerStyle}>Speed: x{speed}</p>
      <input
        style={centerStyle}
        type="range" value={speed} min="0" max="3" step="0.5"
        onChange={e => this.setState({ speed: e.currentTarget.value })}
      />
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
        <button type="button" onClick={() => this.setSegment([0, 30])}>
          Range [0, 30]
        </button>
        <button type="button" onClick={() => this.setSegment([45, 90])}>
          Range [45, 90]
        </button>
        <button type="button" onClick={() => this.setSegment(undefined)}>
          Whole timeline
        </button>
      </div>
    </div>);
  }
}
