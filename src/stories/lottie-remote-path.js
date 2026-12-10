import React from 'react';
import Lottie from '../index';

/* lottie-web fetches `path` after mount, like an animation served from an API
   or `public/`. The hold and the range below are set on the first render,
   before the file exists, so they have to be applied once the data arrives
   instead of being dropped by the load. */
export default class LottieRemotePath extends React.Component {

  constructor(props) {
    super(props);

    this.state = {
      isPaused: true,
      segment: [0, 8],
    };
  }

  togglePause = () => {
    this.setState(state => ({ isPaused: !state.isPaused }));
  }

  useFirstHalf = () => {
    this.setState({ segment: [0, 8], isPaused: true });
  }

  useWholeTimeline = () => {
    this.setState({ segment: undefined });
  }

  render() {
    const centerStyle = {
      display: 'block',
      margin: '10px auto',
      textAlign: 'center',
    };
    const { isPaused, segment } = this.state;

    return (<div>
      <Lottie
        options={{ path: 'beating-heart.json', loop: true, autoplay: true }}
        height={300}
        width={300}
        isPaused={isPaused}
        segments={segment}
      />

      <p style={centerStyle}>
        {isPaused ? 'held' : 'playing'}
        {' · '}
        {segment ? `frames ${segment[0]}–${segment[1]}` : 'whole timeline'}
      </p>

      <p style={centerStyle}>
        <button type="button" onClick={this.togglePause}>
          {isPaused ? 'Play' : 'Pause'}
        </button>
        {' '}
        <button type="button" onClick={this.useFirstHalf}>First half [0, 8]</button>
        {' '}
        <button type="button" onClick={this.useWholeTimeline}>Whole timeline</button>
      </p>
    </div>);
  }
}
