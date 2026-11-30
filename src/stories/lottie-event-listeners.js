import React, { useRef, useState } from 'react';
import Lottie from '../index';
import animationData from './pinjump.json';

const boxStyle = {
  width: 200,
  height: 200,
  border: '1px dashed #cbd5e1',
  margin: 0,
};

const panelStyle = {
  fontFamily: 'sans-serif',
  fontSize: 13,
  color: '#334155',
};

/* `eventListeners` is a prop: replacing the array on a mounted component
   re-registers the callbacks, so a handler that closes over new state sees it.
   Play to the end, switch the label, then replay — the `complete` log uses the
   label that is current at replay time, not the one from mount. */
export default function LottieEventListeners() {
  const [label, setLabel] = useState('first');
  const [log, setLog] = useState([]);
  const animationRef = useRef(null);

  return (
    <div style={panelStyle}>
      <Lottie
        ref={animationRef}
        options={{ animationData, loop: false, autoplay: true }}
        eventListeners={[{
          eventName: 'complete',
          callback: () => setLog(previous => [...previous, label]),
        }]}
        height={200}
        width={200}
        style={boxStyle}
      />
      <p>
        Callback label: <code>{label}</code>
      </p>
      <p>
        <button
          type="button"
          onClick={() => setLabel(label === 'first' ? 'second' : 'first')}
        >
          switch label
        </button>
        {' '}
        <button
          type="button"
          onClick={() => animationRef.current.goToAndPlay(0, true)}
        >
          replay
        </button>
        {' '}
        <button type="button" onClick={() => setLog([])}>clear log</button>
      </p>
      <p>
        <code>complete</code> fired with: {log.length ? log.join(', ') : '—'}
      </p>
    </div>
  );
}
