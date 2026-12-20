import React from 'react';
import { act } from 'react-dom/test-utils';
import { shallow, mount } from 'enzyme';
import { expect } from 'chai';
import sinon from 'sinon';
import lottie from 'lottie-web';
import ReactLottie from '../index';
import pinjump from '../stories/pinjump.json';
import beatingHeart from '../stories/beating-heart.json';

const { describe, it } = global;
const defaultOptions = {
  loop: true,
  autoplay: true,
  animationData: pinjump,
  rendererSettings: {
    preserveAspectRatio: 'xMidYMid slice',
  },
};

describe('react-lottie', () => {
  describe('props', () => {
    describe('isClickToPauseDisabled', () => {
      it('should prevent handleClickToPause from being called when true', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const spy = sinon.stub();

        component.instance().handleClickToPause = spy;
        act(() => {
          component.instance().forceUpdate();
        });
        component.update();
        component.find('div').at(0).simulate('click');

        expect(spy.callCount).to.equal(1);

        spy.reset();
        component.setProps({ isClickToPauseDisabled: true });
        component.find('div').at(0).simulate('click');

        expect(spy.callCount).to.equal(0);
      });
    });

    describe('ariaRole, ariaLabel, and title', () => {
      it('should set the aria role correctly', () => {
        const component = shallow(
          <ReactLottie
            options={defaultOptions}
            ariaRole="test"
            ariaLabel="testlabel"
            title="title"
          />
        );

        expect(component.find('div').prop('role')).to.equal('test');
        expect(component.find('div').prop('aria-label')).to.equal('testlabel');
        expect(component.find('div').prop('title')).to.equal('title');
      });
    });

    describe('height and width', () => {
      it('should set the inline styles correctly', () => {
        const component = shallow(
          <ReactLottie
            options={defaultOptions}
            height={199}
            width={188}
          />
        );

        expect(component.find('div').prop('style').height).to.equal('199px');
        expect(component.find('div').prop('style').width).to.equal('188px');
      });
    });

    describe('margin', () => {
      it('defaults to centring and accepts a custom value (#107)', () => {
        const component = shallow(<ReactLottie options={defaultOptions} />);
        expect(component.find('div').prop('style').margin).to.equal('0 auto');

        component.setProps({ margin: '10px auto' });
        expect(component.find('div').prop('style').margin).to.equal('10px auto');

        component.setProps({ margin: 20 });
        expect(component.find('div').prop('style').margin).to.equal('20px');
      });

      it('still lets style override margin', () => {
        const component = shallow(
          <ReactLottie options={defaultOptions} margin="0 auto" style={{ margin: 0 }} />
        );

        expect(component.find('div').prop('style').margin).to.equal(0);
      });
    });

    describe('tabIndex', () => {
      it('defaults to 0 and can be removed from the tab order (#130)', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        expect(component.find('div').at(0).prop('tabIndex')).to.equal(0);
        expect(component.find('div').at(0).getDOMNode().getAttribute('tabindex'))
          .to.equal('0');

        component.setProps({ tabIndex: -1 });
        expect(component.find('div').at(0).prop('tabIndex')).to.equal(-1);
        expect(component.find('div').at(0).getDOMNode().getAttribute('tabindex'))
          .to.equal('-1');
        component.unmount();
      });
    });

    describe('rendererSettings', () => {
      it('forwards preserveAspectRatio to the rendered SVG (issue #98)', () => {
        const component = mount(
          <ReactLottie
            options={{
              ...defaultOptions,
              rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
            }}
            height={200}
            width={400}
          />
        );
        const svg = component.getDOMNode().querySelector('svg');

        expect(svg.getAttribute('preserveAspectRatio')).to.equal('xMidYMid slice');
        component.unmount();
      });

      it('keeps lottie-web\'s letterboxing default without rendererSettings', () => {
        const { loop, autoplay, animationData } = defaultOptions;
        const component = mount(
          <ReactLottie options={{ loop, autoplay, animationData }} />
        );
        const svg = component.getDOMNode().querySelector('svg');

        expect(svg.getAttribute('preserveAspectRatio')).to.equal('xMidYMid meet');
        component.unmount();
      });

      it('re-applies a changed preserveAspectRatio on a mounted component (#98)', () => {
        const component = mount(
          <ReactLottie
            options={{
              ...defaultOptions,
              rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
            }}
            height={200}
            width={400}
          />
        );
        const first = component.instance().anim;

        component.setProps({
          options: {
            ...defaultOptions,
            rendererSettings: { preserveAspectRatio: 'none' },
          },
        });

        expect(component.instance().anim).to.not.equal(first);
        /* lottie-web clears the container with `innerText = ''`, which jsdom
           does not implement, so the stale <svg> stays in the test DOM; the
           freshly generated one is last. A real browser removes the old node. */
        const svgs = component.getDOMNode().querySelectorAll('svg');
        expect(svgs[svgs.length - 1].getAttribute('preserveAspectRatio')).to.equal('none');
        component.unmount();
      });

      it('does not reload when an equal rendererSettings object is recreated', () => {
        const component = mount(
          <ReactLottie
            options={{
              ...defaultOptions,
              rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
            }}
            height={200}
            width={400}
          />
        );
        const first = component.instance().anim;
        const destroy = sinon.spy(first, 'destroy');

        component.setProps({
          options: {
            ...defaultOptions,
            rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
          },
        });

        expect(destroy.callCount).to.equal(0);
        expect(component.instance().anim).to.equal(first);
        component.unmount();
      });

      // lottie-web compiles animation expressions with `eval` when the file
      // loads. The README tells callers who load untrusted JSON to turn that
      // off with rendererSettings.runExpressions: false; keep the opt-out
      // working through react-lottie (the enabled mount proves the expression
      // would otherwise run in this harness).
      it('skips expression evaluation when runExpressions is false', () => {
        const animatedData = {
          ...pinjump,
          layers: pinjump.layers.map((layer, index) => (index === 0
            ? {
              ...layer,
              ks: {
                ...layer.ks,
                o: {
                  a: 0,
                  k: 100,
                  x: 'globalThis.__reactLottieExpressionRan = true; $bm_rt = 100',
                },
              },
            }
            : layer)),
        };
        const { loop, autoplay, rendererSettings } = defaultOptions;
        delete globalThis.__reactLottieExpressionRan;

        const enabled = mount(
          <ReactLottie
            options={{ loop, autoplay, animationData: animatedData, rendererSettings }}
          />
        );
        expect(globalThis.__reactLottieExpressionRan).to.equal(true);
        enabled.unmount();

        delete globalThis.__reactLottieExpressionRan;
        const disabled = mount(
          <ReactLottie
            options={{
              loop,
              autoplay,
              animationData: animatedData,
              rendererSettings: { runExpressions: false },
            }}
          />
        );
        expect(globalThis.__reactLottieExpressionRan).to.equal(undefined);
        disabled.unmount();
      });
    });

    describe('colorFilters', () => {
      const filters = [{ keypath: 'Pin 1.Shape 2.Fill 1', color: '#00ff00' }];
      const getFill = data => data.layers
        .find(layer => layer.nm === 'Pin 1')
        .shapes.find(shape => shape.nm === 'Shape 2')
        .it.find(item => item.nm === 'Fill 1')
        .c.k;

      it('recolors animationData and leaves the source untouched', () => {
        const original = getFill(pinjump);
        const component = mount(
          <ReactLottie options={defaultOptions} colorFilters={filters} />
        );

        expect(getFill(component.instance().anim.animationData)).to.deep.equal([0, 1, 0, 1]);
        expect(getFill(pinjump)).to.deep.equal(original);
        expect(component.html()).to.contain('rgb(0,255,0)');
        component.unmount();
      });

      it('reloads when the filters change and keeps a paused frame', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const first = component.instance().anim;

        component.instance().goToAndStop(12, true);
        expect(first.currentFrame).to.equal(12);

        component.setProps({ colorFilters: filters });
        const second = component.instance().anim;

        expect(second).to.not.equal(first);
        expect(second.currentFrame).to.equal(12);
        expect(second.isPaused).to.equal(true);
        expect(getFill(second.animationData)).to.deep.equal([0, 1, 0, 1]);
        component.unmount();
      });

      it('keeps a playing animation running when the filters change', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);

        component.instance().play();
        component.setProps({ colorFilters: filters });

        expect(component.instance().anim.isPaused).to.equal(false);
        component.unmount();
      });

      it('does not reload when an equal filter array is re-created', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} colorFilters={filters} />
        );
        const animation = component.instance().anim;

        component.setProps({ colorFilters: filters.map(filter => ({ ...filter })) });
        expect(component.instance().anim).to.equal(animation);
        component.unmount();
      });

      it('restores the original colors when the filters are removed', () => {
        const original = getFill(pinjump);
        const component = mount(
          <ReactLottie options={defaultOptions} colorFilters={filters} />
        );

        component.setProps({ colorFilters: [] });
        expect(getFill(component.instance().anim.animationData)).to.deep.equal(original);
        component.unmount();
      });
    });

    describe('animationData validation', () => {
      it('accepts a namespace import by using its default export (#24, #65)', () => {
        const namespace = { default: pinjump };
        const component = mount(
          <ReactLottie options={{ ...defaultOptions, animationData: namespace }} />
        );

        expect(component.instance().anim.animationData).to.equal(pinjump);
        expect(component.html()).to.contain('<svg');
        component.unmount();
      });

      it('clones a frozen animation object before handing it to lottie-web', () => {
        const frozen = Object.freeze(JSON.parse(JSON.stringify(pinjump)));
        const component = mount(
          <ReactLottie options={{ ...defaultOptions, animationData: frozen }} />
        );

        expect(component.instance().anim.animationData).to.not.equal(frozen);
        expect(component.instance().anim.animationData.layers)
          .to.have.length(pinjump.layers.length);
        component.unmount();
      });

      it('explains that a string or URL belongs in options.path (#44, #106)', () => {
        ['a.json', 'https://someurl.com/animationData.json'].forEach((animationData) => {
          expect(() => mount(
            <ReactLottie options={{ ...defaultOptions, animationData }} />
          )).to.throw(/options\.path/);
        });
      });

      it('explains that animationData or path is required', () => {
        expect(() => mount(
          <ReactLottie options={{ loop: true }} />
        )).to.throw(/animationData.*path/);
      });
    });

    describe('as', () => {
      it('renders a div by default', () => {
        const component = shallow(<ReactLottie options={defaultOptions} />);
        expect(component.find('div')).to.have.length(1);
      });

      it('renders the requested element instead of a div', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} as="span" />
        );

        expect(component.find('span')).to.have.length(1);
        expect(component.find('div')).to.have.length(0);
        expect(component.instance().el.tagName).to.equal('SPAN');
        component.unmount();
      });

      it('can be nested in a paragraph without invalid DOM nesting (#73)', () => {
        const component = mount(
          <p><ReactLottie options={defaultOptions} as="span" /></p>
        );

        expect(component.find('p div')).to.have.length(0);
        component.unmount();
      });

      it('supports a component that forwards its ref', () => {
        const Span = React.forwardRef(function Span(props, ref) {
          return <span ref={ref} {...props} />;
        });
        const component = mount(
          <ReactLottie options={defaultOptions} as={Span} />
        );

        expect(component.find('span')).to.have.length(1);
        expect(component.instance().el.tagName).to.equal('SPAN');
        component.unmount();
      });

      it('rebinds the animation to the new element and keeps the frame', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const first = component.instance().anim;
        const destroy = sinon.spy(first, 'destroy');

        component.instance().goToAndStop(12, true);
        component.setProps({ as: 'span' });

        expect(destroy.callCount).to.equal(1);
        expect(component.instance().anim).to.not.equal(first);
        expect(component.instance().el.tagName).to.equal('SPAN');
        expect(component.instance().anim.currentFrame).to.equal(12);
        expect(component.instance().anim.isPaused).to.equal(true);
        component.unmount();
      });
    });

    describe('renderer', () => {
      it('defaults to svg and passes an override to lottie-web', () => {
        const svg = mount(<ReactLottie options={defaultOptions} />);
        expect(svg.instance().options.renderer).to.equal('svg');
        svg.unmount();

        const loadAnimation = sinon.stub(lottie, 'loadAnimation').returns({
          addEventListener: sinon.stub(),
          removeEventListener: sinon.stub(),
          setSpeed: sinon.stub(),
          setDirection: sinon.stub(),
          setSubframe: sinon.stub(),
          stop: sinon.stub(),
          pause: sinon.stub(),
          destroy: sinon.stub(),
        });
        const component = shallow(
          <ReactLottie options={{ ...defaultOptions, renderer: 'canvas' }} />
        );

        component.instance().componentDidMount();
        expect(loadAnimation.firstCall.args[0].renderer).to.equal('canvas');
        loadAnimation.restore();
      });

      /* The canvas renderer needs a real 2D context, which jsdom does not
         provide, so these tests stub lottie-web and inspect what it is asked
         to load instead of the rendered node. */
      const fakeAnimation = () => ({
        addEventListener() {},
        removeEventListener() {},
        destroy() {},
        setSpeed() {},
        setDirection() {},
        setSubframe() {},
        goToAndStop() {},
        isPaused: true,
        currentFrame: 0,
      });

      const mountWithRenderer = renderer => mount(
        <ReactLottie options={{ ...defaultOptions, renderer }} />
      );

      it('regenerates the animation when options.renderer changes', () => {
        const loadAnimation = sinon.stub(lottie, 'loadAnimation').callsFake(fakeAnimation);
        try {
          const component = mountWithRenderer('svg');
          expect(loadAnimation.callCount).to.equal(1);

          component.setProps({ options: { ...defaultOptions, renderer: 'canvas' } });

          expect(loadAnimation.callCount).to.equal(2);
          expect(loadAnimation.secondCall.args[0].renderer).to.equal('canvas');
          component.unmount();
        } finally {
          loadAnimation.restore();
        }
      });

      it('falls back to the svg renderer when the key is dropped', () => {
        const loadAnimation = sinon.stub(lottie, 'loadAnimation').callsFake(fakeAnimation);
        try {
          const component = mountWithRenderer('canvas');

          component.setProps({ options: { ...defaultOptions } });

          expect(loadAnimation.callCount).to.equal(2);
          expect(loadAnimation.secondCall.args[0].renderer).to.equal('svg');
          component.unmount();
        } finally {
          loadAnimation.restore();
        }
      });

      it('does not reload when a re-render keeps the same renderer', () => {
        const loadAnimation = sinon.stub(lottie, 'loadAnimation').callsFake(fakeAnimation);
        try {
          const component = mountWithRenderer('svg');

          component.setProps({ options: { ...defaultOptions, renderer: 'svg' } });

          expect(loadAnimation.callCount).to.equal(1);
          component.unmount();
        } finally {
          loadAnimation.restore();
        }
      });
    });

    describe('loop', () => {
      it('applies a changed options.loop without reloading the animation', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const animation = component.instance().anim;

        expect(animation.loop).to.equal(true);

        component.setProps({ options: { ...defaultOptions, loop: false } });

        expect(component.instance().anim).to.equal(animation);
        expect(animation.loop).to.equal(false);

        component.setProps({ options: { ...defaultOptions, loop: true } });
        expect(animation.loop).to.equal(true);

        component.unmount();
      });

      it('applies a repeat count set through options.loop', () => {
        const component = mount(
          <ReactLottie options={{ ...defaultOptions, loop: 2 }} />
        );
        const animation = component.instance().anim;

        expect(animation.loop).to.equal(2);

        component.setProps({ options: { ...defaultOptions, loop: 3 } });
        expect(component.instance().anim).to.equal(animation);
        expect(animation.loop).to.equal(3);

        component.unmount();
      });

      it('resumes looping after a play-once finish when options.loop goes back to true', () => {
        const options = { ...defaultOptions, autoplay: false, loop: false };
        const component = mount(<ReactLottie options={options} />);
        const animation = component.instance().anim;

        /* Drive the animation past its last frame: with loop off it stops and
           fires `complete`, which is the state a caller is in when they turn
           looping back on. */
        animation.play();
        animation.advanceTime(10000);
        expect(animation.isPaused).to.equal(true);
        expect(animation.currentFrame).to.equal(animation.totalFrames - 1);
        expect(animation.loop).to.equal(false);

        component.setProps({ options: { ...options, loop: true } });

        /* Replaying has to wrap around now. Before setLoop() was applied to a
           mounted animation this stayed paused here, because lottie-web reads
           `loop` while advancing frames. */
        animation.play();
        animation.advanceTime(10000);
        expect(animation.isPaused).to.equal(false);
        expect(animation.currentFrame).to.be.below(animation.totalFrames - 1);
        expect(animation.playCount).to.equal(1);

        component.unmount();
      });

      it('falls back to looping when options.loop is dropped', () => {
        const component = mount(
          <ReactLottie options={{ ...defaultOptions, loop: false }} />
        );
        const animation = component.instance().anim;
        const optionsWithoutLoop = { ...defaultOptions };
        delete optionsWithoutLoop.loop;

        expect(animation.loop).to.equal(false);

        component.setProps({ options: optionsWithoutLoop });
        expect(component.instance().anim).to.equal(animation);
        expect(animation.loop).to.equal(true);

        component.unmount();
      });
    });

    describe('locationHref (#111)', () => {
      const stubAnimation = () => ({
        addEventListener: sinon.stub(),
        removeEventListener: sinon.stub(),
        setSpeed: sinon.stub(),
        setDirection: sinon.stub(),
        setSubframe: sinon.stub(),
        stop: sinon.stub(),
        pause: sinon.stub(),
        destroy: sinon.stub(),
      });

      it('applies options.locationHref before the animation is generated', () => {
        const setLocationHref = sinon.stub(lottie, 'setLocationHref');
        const loadAnimation = sinon.stub(lottie, 'loadAnimation').returns(stubAnimation());
        const component = shallow(
          <ReactLottie
            options={{ ...defaultOptions, locationHref: 'https://example.com/app/' }}
          />
        );

        component.instance().componentDidMount();

        expect(setLocationHref.calledWith('https://example.com/app/')).to.equal(true);
        expect(setLocationHref.calledBefore(loadAnimation)).to.equal(true);

        setLocationHref.restore();
        loadAnimation.restore();
      });

      it('leaves lottie-web alone when no locationHref is given', () => {
        const setLocationHref = sinon.stub(lottie, 'setLocationHref');
        const component = mount(<ReactLottie options={defaultOptions} />);

        expect(setLocationHref.callCount).to.equal(0);

        component.unmount();
        setLocationHref.restore();
      });

      it('regenerates the animation when locationHref changes', () => {
        const setLocationHref = sinon.spy(lottie, 'setLocationHref');
        const component = mount(
          <ReactLottie options={{ ...defaultOptions, locationHref: 'https://example.com/a/' }} />
        );

        component.setProps({
          options: { ...defaultOptions, locationHref: 'https://example.com/b/' },
        });

        expect(setLocationHref.callCount).to.equal(2);
        expect(setLocationHref.lastCall.args[0]).to.equal('https://example.com/b/');

        component.unmount();
        setLocationHref.restore();
      });
    });
  });

  describe('when props change', () => {
    it('should change the animation that is being played', () => {
      const component = mount(<ReactLottie options={defaultOptions} />);

      expect(component.instance().anim.animationData).to.equal(pinjump);

      component.setProps({
        options: {
          ...defaultOptions,
          animationData: beatingHeart,
        },
      });

      expect(component.instance().anim.animationData).to.equal(beatingHeart);
    });

    it('should reload the animation when the remote path changes', () => {
      const createAnimation = () => ({
        addEventListener: sinon.stub(),
        removeEventListener: sinon.stub(),
        setSpeed: sinon.stub(),
        setDirection: sinon.stub(),
        setSubframe: sinon.stub(),
        stop: sinon.stub(),
        pause: sinon.stub(),
        play: sinon.stub(),
        playSegments: sinon.stub(),
        destroy: sinon.stub(),
      });
      const firstAnimation = createAnimation();
      const secondAnimation = createAnimation();
      const loadAnimation = sinon.stub(lottie, 'loadAnimation');
      loadAnimation.onFirstCall().returns(firstAnimation);
      loadAnimation.onSecondCall().returns(secondAnimation);

      const component = mount(
        <ReactLottie options={{ loop: true, autoplay: true, path: 'a.json' }} />
      );

      expect(component.instance().anim).to.equal(firstAnimation);

      component.setProps({ options: { loop: true, autoplay: true, path: 'b.json' } });

      expect(loadAnimation.callCount).to.equal(2);
      expect(loadAnimation.secondCall.args[0].path).to.equal('b.json');
      /* No stale `animationData` may be handed to lottie-web; it would take
         precedence over the new path and keep the old animation on screen. */
      expect(loadAnimation.secondCall.args[0].animationData).to.equal(undefined);
      /* The component has to play the newly loaded animation, not the one it
         destroyed. */
      expect(firstAnimation.destroy.callCount).to.equal(1);
      expect(component.instance().anim).to.equal(secondAnimation);

      component.unmount();
      loadAnimation.restore();
    });

    it('keeps a playing animation running when an unrelated prop changes (#43)', () => {
      const component = mount(<ReactLottie options={defaultOptions} />);
      const animation = component.instance().anim;

      expect(animation.isPaused).to.equal(false);

      component.setProps({ width: 320 });
      expect(animation.isPaused).to.equal(false);

      component.unmount();
    });

    it('does not start an animation created with autoplay: false (#32)', () => {
      const options = { ...defaultOptions, autoplay: false };
      const component = mount(<ReactLottie options={options} />);
      const animation = component.instance().anim;

      expect(animation.isPaused).to.equal(true);

      component.setProps({ width: 320 });
      expect(animation.isPaused).to.equal(true);

      component.setProps({ options: { ...options } });
      expect(component.instance().anim).to.equal(animation);
      expect(animation.isPaused).to.equal(true);

      component.unmount();
    });

    it('does not restart the animation when an equal segments array is re-created', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} segments={[0, 30]} />
      );
      const spy = sinon.stub();
      component.instance().anim.playSegments = spy;

      component.setProps({ segments: [0, 30] });
      expect(spy.callCount).to.equal(0);

      component.setProps({ segments: [0, 60] });
      expect(spy.callCount).to.equal(1);
      expect(spy.calledWith([0, 60], true)).to.equal(true);

      component.unmount();
    });

    it('applies the segments prop on mount', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} segments={[10, 30]} />
      );
      const animation = component.instance().anim;

      expect(animation.firstFrame).to.equal(10);
      expect(animation.totalFrames).to.equal(20);

      component.unmount();
    });

    it('keeps a mount-time segment paused when autoplay is false', () => {
      const component = mount(
        <ReactLottie
          options={{ ...defaultOptions, autoplay: false }}
          segments={[10, 30]}
        />
      );
      const animation = component.instance().anim;

      expect(animation.firstFrame).to.equal(10);
      expect(animation.isPaused).to.equal(true);

      component.unmount();
    });

    it('applies a segments change while the animation is paused', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} isPaused segments={[0, 30]} />
      );
      const animation = component.instance().anim;

      component.setProps({ segments: [10, 20] });

      expect(animation.firstFrame).to.equal(10);
      expect(animation.totalFrames).to.equal(10);
      /* lottie-web parks a forced segment just past its first frame. */
      expect(animation.currentFrame).to.equal(0.001);
      expect(animation.isPaused).to.equal(true);

      component.unmount();
    });

    it('applies a segments change while the animation is stopped', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} isStopped segments={[0, 30]} />
      );
      const animation = component.instance().anim;

      component.setProps({ segments: [10, 20] });

      expect(animation.firstFrame).to.equal(10);
      expect(animation.totalFrames).to.equal(10);
      expect(animation.currentFrame).to.equal(0);
      expect(animation.isPaused).to.equal(true);

      component.unmount();
    });

    it('honours direction and a negative speed on a mount-time segment', () => {
      const reversed = mount(
        <ReactLottie options={defaultOptions} direction={-1} segments={[10, 30]} />
      );
      expect(reversed.instance().anim.playDirection).to.equal(-1);
      reversed.unmount();

      const backwards = mount(
        <ReactLottie options={defaultOptions} speed={-1} segments={[10, 30]} />
      );
      expect(backwards.instance().anim.playSpeed).to.equal(-1);
      expect(backwards.instance().anim.frameModifier).to.be.below(0);
      backwards.unmount();
    });

    it('applies an explicit direction to a segment changed after mount', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} direction={-1} />
      );
      const animation = component.instance().anim;

      component.setProps({ segments: [10, 30] });

      expect(animation.playDirection).to.equal(-1);

      component.unmount();
    });

    it('plays a reversed range backwards and keeps it across re-renders', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} segments={[30, 10]} />
      );
      const animation = component.instance().anim;

      expect(animation.playDirection).to.equal(-1);
      expect(animation.firstFrame).to.equal(10);
      expect(animation.totalFrames).to.equal(20);

      /* A re-render used to fall back to the documented default (1), which
         flipped the reversed range forward even though the prop never changed. */
      component.setProps({ title: 'unrelated' });

      expect(animation.playDirection).to.equal(-1);

      component.unmount();
    });

    it('keeps a stopped reversed range on its fromFrame', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} isStopped segments={[30, 10]} />
      );
      const animation = component.instance().anim;

      /* `currentFrame` is relative to `firstFrame`, so the range's start
         (`fromFrame` = 30) is raw frame `totalFrames`. `stop()` used to rewind
         to raw 0, which is the range's `toFrame`, while the documented contract
         is that a held playhead sits on `fromFrame` like `isPaused` leaves it. */
      expect(animation.firstFrame + animation.currentFrame).to.be.closeTo(30, 0.01);
      expect(animation.isPaused).to.equal(true);

      component.unmount();
    });

    it('keeps a reversed range on its fromFrame when it changes while stopped', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} isStopped segments={[10, 30]} />
      );
      const animation = component.instance().anim;

      component.setProps({ segments: [20, 5] });

      expect(animation.firstFrame).to.equal(5);
      expect(animation.totalFrames).to.equal(15);
      expect(animation.firstFrame + animation.currentFrame).to.be.closeTo(20, 0.01);
      expect(animation.isPaused).to.equal(true);

      component.unmount();
    });

    it('resumes a paused segment from the frame it was paused on', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} segments={[10, 90]} />
      );
      const animation = component.instance().anim;

      /* Raw frame 30 is absolute frame 40 inside [10, 90]. */
      animation.goToAndStop(30, true);
      component.setProps({ isPaused: true });
      component.setProps({ isPaused: false });

      /* `isPaused` promises to keep the frame; replaying an unchanged range
         used to force it back to `fromFrame` (raw 0). */
      expect(animation.currentFrame).to.equal(30);
      expect(animation.firstFrame).to.equal(10);
      expect(animation.isPaused).to.equal(false);

      component.unmount();
    });

    it('resumes a paused reversed segment from the frame it was paused on', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} segments={[90, 10]} />
      );
      const animation = component.instance().anim;

      animation.goToAndStop(20, true);
      component.setProps({ isPaused: true });
      component.setProps({ isPaused: false });

      expect(animation.currentFrame).to.equal(20);
      expect(animation.playDirection).to.equal(-1);
      expect(animation.isPaused).to.equal(false);

      component.unmount();
    });

    it('resumes without a segment from the frame it was paused on', () => {
      const component = mount(<ReactLottie options={defaultOptions} />);
      const animation = component.instance().anim;

      animation.goToAndStop(25, true);
      component.setProps({ isPaused: true });
      component.setProps({ isPaused: false });

      expect(animation.currentFrame).to.equal(25);
      expect(animation.isPaused).to.equal(false);

      component.unmount();
    });

    it('still re-enters a segment that changes while the animation plays', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} segments={[10, 90]} />
      );
      const animation = component.instance().anim;

      animation.goToAndStop(20, true);
      component.setProps({ segments: [40, 60] });

      /* A new range has to start at its own `fromFrame`, unlike a resume. */
      expect(animation.firstFrame).to.equal(40);
      expect(animation.totalFrames).to.equal(20);
      expect(animation.currentFrame).to.equal(0.001);

      component.unmount();
    });

    it('lets an explicit direction override the order of the range', () => {
      const component = mount(<ReactLottie options={defaultOptions} />);
      const animation = component.instance().anim;

      component.setProps({ segments: [30, 10], direction: 1 });

      expect(animation.playDirection).to.equal(1);

      component.unmount();
    });

    it('restores the whole timeline when segments is removed', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} segments={[10, 20]} />
      );
      const animation = component.instance().anim;

      component.setProps({ segments: undefined });

      expect(animation.firstFrame).to.equal(pinjump.ip);
      expect(animation.totalFrames).to.equal(pinjump.op - pinjump.ip);

      component.unmount();
    });
  });

  describe('eventListeners updates', () => {
    /* `eventListeners` is a normal prop; a callback that closes over new state,
       or a listener added/removed after mount, has to reach the running
       animation instead of staying at whatever was passed to componentDidMount. */
    it('registers the listener passed after mount instead of keeping the old one', () => {
      const first = sinon.stub();
      const second = sinon.stub();
      const component = mount(
        <ReactLottie
          options={defaultOptions}
          eventListeners={[{ eventName: 'complete', callback: first }]}
        />
      );

      component.setProps({
        eventListeners: [{ eventName: 'complete', callback: second }],
      });

      component.instance().anim.trigger('complete');
      expect(first.callCount).to.equal(0);
      expect(second.callCount).to.equal(1);

      component.unmount();
    });

    it('stops listening when the list becomes empty', () => {
      const callback = sinon.stub();
      const component = mount(
        <ReactLottie
          options={defaultOptions}
          eventListeners={[{ eventName: 'complete', callback }]}
        />
      );

      component.setProps({ eventListeners: [] });

      component.instance().anim.trigger('complete');
      expect(callback.callCount).to.equal(0);

      component.unmount();
    });

    it('does not re-register when the same callbacks are re-created', () => {
      const callback = sinon.stub();
      const component = mount(
        <ReactLottie
          options={defaultOptions}
          eventListeners={[{ eventName: 'complete', callback }]}
        />
      );
      const animation = component.instance().anim;
      const add = sinon.spy(animation, 'addEventListener');
      const remove = sinon.spy(animation, 'removeEventListener');

      component.setProps({
        eventListeners: [{ eventName: 'complete', callback }],
      });

      expect(add.callCount).to.equal(0);
      expect(remove.callCount).to.equal(0);

      add.restore();
      remove.restore();
      component.unmount();
    });
  });

  describe('hover playback', () => {
    const hoverOptions = {
      ...defaultOptions,
      autoplay: false,
    };

    it('plays on enter and reverses from the current frame on leave', () => {
      const component = mount(
        <ReactLottie options={hoverOptions} isStopped direction={1} />
      );
      const animation = component.instance().anim;

      expect(animation.isPaused).to.equal(true);

      component.setProps({ isStopped: false });
      expect(animation.isPaused).to.equal(false);
      expect(animation.playDirection).to.equal(1);

      component.setProps({ direction: -1 });
      expect(animation.isPaused).to.equal(false);
      expect(animation.playDirection).to.equal(-1);

      component.setProps({ direction: 1 });
      expect(animation.isPaused).to.equal(false);
      expect(animation.playDirection).to.equal(1);

      component.unmount();
    });

    it('applies the initial playback props on mount', () => {
      const reversed = mount(<ReactLottie options={hoverOptions} direction={-1} />);
      expect(reversed.instance().anim.playDirection).to.equal(-1);
      reversed.unmount();

      const stopped = mount(
        <ReactLottie
          options={{ ...hoverOptions, autoplay: true }}
          isStopped
        />
      );
      expect(stopped.instance().anim.isPaused).to.equal(true);
      stopped.unmount();

      const paused = mount(
        <ReactLottie
          options={{ ...hoverOptions, autoplay: true }}
          isPaused
        />
      );
      expect(paused.instance().anim.isPaused).to.equal(true);
      paused.unmount();
    });

    it('keeps a ref jump while stopped across an unrelated re-render', () => {
      const component = mount(
        <ReactLottie options={hoverOptions} isStopped />
      );
      const animation = component.instance().anim;

      /* A ref jump holds the frame until play(); re-running stop() on every
         update rewound it to the first frame on the next parent render. */
      component.instance().goToAndStop(12, true);
      component.setProps({ title: 'unrelated' });

      expect(animation.currentFrame).to.equal(12);
      expect(animation.isPaused).to.equal(true);
      component.unmount();
    });

    it('keeps a ref jump while stopped inside a segments range across re-renders', () => {
      const component = mount(
        <ReactLottie
          options={hoverOptions}
          isStopped
          segments={[10, 90]}
        />
      );
      const animation = component.instance().anim;

      component.instance().goToAndStop(45, true);
      component.setProps({ title: 'unrelated' });

      expect(animation.firstFrame).to.equal(10);
      expect(animation.firstFrame + animation.currentFrame).to.equal(45);
      expect(animation.isPaused).to.equal(true);
      component.unmount();
    });

    it('keeps a stopped ref jump on a reversed range across re-renders', () => {
      const component = mount(
        <ReactLottie
          options={hoverOptions}
          isStopped
          segments={[90, 45]}
        />
      );
      const animation = component.instance().anim;

      component.instance().goToAndStop(70, true);
      component.setProps({ title: 'unrelated' });

      expect(animation.firstFrame + animation.currentFrame).to.equal(70);
      expect(animation.isPaused).to.equal(true);
      component.unmount();
    });

    it('keeps a stopped ref jump across an in-place reload', () => {
      const component = mount(
        <ReactLottie options={hoverOptions} isStopped />
      );

      component.instance().goToAndStop(12, true);
      component.setProps({
        options: {
          ...hoverOptions,
          rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
        },
      });
      const animation = component.instance().anim;

      expect(animation.currentFrame).to.equal(12);
      expect(animation.isPaused).to.equal(true);
      component.unmount();
    });

    it('still resets to the first frame when isStopped becomes true', () => {
      const component = mount(
        <ReactLottie options={hoverOptions} />
      );
      const animation = component.instance().anim;

      component.instance().goToAndStop(20, true);
      component.setProps({ isStopped: true });

      expect(animation.currentFrame).to.equal(0);
      expect(animation.isPaused).to.equal(true);
      component.unmount();
    });

    it('resets a stopped ref jump when new animation data loads', () => {
      const component = mount(
        <ReactLottie options={hoverOptions} isStopped />
      );

      component.instance().goToAndStop(12, true);
      component.setProps({
        options: { ...hoverOptions, animationData: beatingHeart },
      });
      const animation = component.instance().anim;

      expect(animation.currentFrame).to.equal(0);
      expect(animation.isPaused).to.equal(true);
      component.unmount();
    });

    it('registers eventListeners on the animation, not on the DOM node', () => {
      let calls = 0;
      const component = mount(
        <ReactLottie
          options={hoverOptions}
          eventListeners={[{
            eventName: 'complete',
            callback: () => { calls += 1; },
          }]}
        />
      );

      component.find('div').at(0).simulate('mouseover');
      expect(calls).to.equal(0);

      component.instance().anim.trigger('complete');
      expect(calls).to.equal(1);

      component.unmount();
    });
  });

  describe('remote animation loading', () => {
    /* lottie-web fetches `options.path` after mount. The fake XHR hands the
       JSON over on a later tick, like a real request, so the component has to
       survive the gap between mount and the data arriving. */
    const stubRemoteXHR = (animationData = pinjump) => {
      const OriginalXMLHttpRequest = global.XMLHttpRequest;
      global.XMLHttpRequest = class {
        constructor() {
          this.readyState = 0;
          this.status = 0;
        }

        open() {}

        getResponseHeader() {
          return 'application/json';
        }

        send() {
          setTimeout(() => {
            this.readyState = 4;
            this.status = 200;
            this.response = JSON.parse(JSON.stringify(animationData));
            if (this.onreadystatechange) this.onreadystatechange();
          }, 5);
        }
      };
      return () => {
        global.XMLHttpRequest = OriginalXMLHttpRequest;
      };
    };

    const tick = ms => new Promise((resolve) => { setTimeout(resolve, ms); });

    const waitForLoad = async (animation) => {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        if (animation.isLoaded) return;
        await tick(5);
      }
      throw new Error('the remote animation never loaded');
    };

    it('keeps a mount-time isPaused after the remote data arrives', async () => {
      const restore = stubRemoteXHR();
      const component = mount(
        <ReactLottie
          options={{ loop: true, autoplay: true, path: 'paused.json' }}
          isPaused
        />
      );
      try {
        const animation = component.instance().anim;
        await waitForLoad(animation);
        await tick(10);

        expect(animation.isPaused).to.equal(true);
        expect(animation.currentFrame).to.equal(0);
      } finally {
        component.unmount();
        restore();
      }
    });

    it('keeps a mount-time isStopped after the remote data arrives', async () => {
      const restore = stubRemoteXHR();
      const component = mount(
        <ReactLottie
          options={{ loop: true, autoplay: true, path: 'stopped.json' }}
          isStopped
        />
      );
      try {
        const animation = component.instance().anim;
        await waitForLoad(animation);
        await tick(10);

        expect(animation.isPaused).to.equal(true);
        expect(animation.currentFrame).to.equal(0);
      } finally {
        component.unmount();
        restore();
      }
    });

    it('keeps a stopped reversed range on its fromFrame after the remote data arrives', async () => {
      const restore = stubRemoteXHR();
      const component = mount(
        <ReactLottie
          options={{ loop: true, autoplay: true, path: 'reversed.json' }}
          isStopped
          segments={[20, 5]}
        />
      );
      try {
        const animation = component.instance().anim;
        await waitForLoad(animation);
        await tick(10);

        expect(animation.firstFrame).to.equal(5);
        expect(animation.totalFrames).to.equal(15);
        expect(animation.firstFrame + animation.currentFrame).to.be.closeTo(20, 0.01);
        expect(animation.isPaused).to.equal(true);
      } finally {
        component.unmount();
        restore();
      }
    });

    it('applies a mount-time segment after the remote data arrives', async () => {
      const restore = stubRemoteXHR();
      const component = mount(
        <ReactLottie
          options={{ loop: true, autoplay: true, path: 'segment.json' }}
          isPaused
          segments={[10, 30]}
        />
      );
      try {
        const animation = component.instance().anim;
        await waitForLoad(animation);
        await tick(10);

        expect(animation.firstFrame).to.equal(10);
        expect(animation.totalFrames).to.equal(20);
        expect(animation.isPaused).to.equal(true);
      } finally {
        component.unmount();
        restore();
      }
    });

    it('still plays a remote animation when nothing holds it', async () => {
      const restore = stubRemoteXHR();
      const component = mount(
        <ReactLottie options={{ loop: true, autoplay: true, path: 'playing.json' }} />
      );
      try {
        const animation = component.instance().anim;
        await waitForLoad(animation);
        await tick(10);

        expect(animation.isPaused).to.equal(false);
      } finally {
        component.unmount();
        restore();
      }
    });

    it('keeps the segment when the remote path changes', async () => {
      const restore = stubRemoteXHR();
      const component = mount(
        <ReactLottie
          options={{ loop: true, autoplay: true, path: 'first.json' }}
          segments={[10, 30]}
        />
      );
      try {
        await waitForLoad(component.instance().anim);
        await tick(10);

        component.setProps({ options: { loop: true, autoplay: true, path: 'second.json' } });
        const reloaded = component.instance().anim;
        await waitForLoad(reloaded);
        await tick(10);

        expect(reloaded.firstFrame).to.equal(10);
        expect(reloaded.totalFrames).to.equal(20);
      } finally {
        component.unmount();
        restore();
      }
    });
  });

  describe('lazy loading (#137)', () => {
    it('mounts and unmounts when eventListeners is null', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} eventListeners={null} />
      );

      expect(component.instance().anim).to.not.equal(undefined);
      expect(() => component.unmount()).to.not.throw();
    });

    it('tolerates eventListeners becoming null before a reload', () => {
      const component = mount(
        <ReactLottie
          options={defaultOptions}
          eventListeners={[{ eventName: 'complete', callback: () => {} }]}
        />
      );

      expect(() => component.setProps({
        eventListeners: null,
        options: { ...defaultOptions, animationData: beatingHeart },
      })).to.not.throw();
      expect(component.instance().anim.animationData).to.equal(beatingHeart);

      expect(() => component.unmount()).to.not.throw();
    });

    it('ignores another non-array value instead of throwing', () => {
      const component = mount(
        <ReactLottie options={defaultOptions} eventListeners={{}} />
      );

      expect(() => component.unmount()).to.not.throw();
    });
  });

  describe('component lifecycle', () => {
    // Issue #119: React 16.3 deprecated the will* lifecycles and React 17 only
    // honors the UNSAFE_ spelling. The data/path reload runs in
    // componentDidUpdate instead, so neither name should reappear.
    describe('deprecated lifecycles (#119)', () => {
      it('does not use the lifecycles React 17 removed', () => {
        [
          'componentWillMount',
          'componentWillReceiveProps',
          'componentWillUpdate',
        ].forEach((name) => {
          expect(ReactLottie.prototype[name]).to.equal(undefined);
          expect(ReactLottie.prototype[`UNSAFE_${name}`]).to.equal(undefined);
        });
        expect(ReactLottie.prototype.componentDidUpdate).to.be.a('function');
      });
    });

    describe('componentDidMount', () => {
      it('should register events', () => {
        const registerEventsSpy = sinon.stub();
        const component = mount(<ReactLottie options={defaultOptions} />);

        component.instance().registerEvents = registerEventsSpy;
        component.update();

        component.instance().componentDidMount();

        expect(registerEventsSpy.callCount).to.equal(1);
      });

      it('should load the animation', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const animation = component.instance().anim;

        expect(animation.animationData).to.equal(pinjump);
      });
    });

    describe('componentDidUpdate', () => {
      it('should register events when animationData changes', () => {
        const registerEventsSpy = sinon.stub();
        const component = mount(<ReactLottie options={defaultOptions} />);

        component.instance().registerEvents = registerEventsSpy;
        component.setProps({
          options: {
            ...defaultOptions,
            animationData: beatingHeart,
          },
        });

        expect(registerEventsSpy.callCount).to.equal(1);
      });

      it('should not recreate the animation when options are unchanged', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const original = component.instance().anim;

        component.setProps({ width: 320 });

        expect(component.instance().anim).to.equal(original);
        component.unmount();
      });
    });

    describe('componentDidUnmount', () => {
      it('should de-register events', () => {
        const spy = sinon.stub();
        const component = mount(<ReactLottie options={defaultOptions} />);

        component.instance().deRegisterEvents = spy;
        component.update();
        component.unmount();

        expect(spy.callCount).to.equal(1);
      });

      it('should destroy the animation', () => {
        const spy = sinon.stub();
        const component = mount(<ReactLottie options={defaultOptions} />);

        component.instance().anim = {
          destroy: spy,
        };

        component.unmount();

        expect(spy.callCount).to.equal(1);
      });

      it('should not throw when the animation is already gone', () => {
        const component = shallow(<ReactLottie options={defaultOptions} />);
        component.instance().anim = null;

        expect(() => component.instance().destroy()).to.not.throw();
      });
    });

    describe('playSegments', () => {
      it('should force the new segments to play when already running', () => {
        const spy = sinon.stub();
        const component = mount(
          <ReactLottie options={defaultOptions} segments={[0, 30]} />
        );

        component.instance().anim.playSegments = spy;
        component.instance().playSegments();

        expect(spy.calledWith([0, 30], true)).to.equal(true);
      });
    });

    describe('imperative playback', () => {
      it('pause() pauses a playing animation even when isPaused is false', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const animation = component.instance().anim;

        component.instance().pause();
        expect(animation.isPaused).to.equal(true);

        component.instance().play();
        expect(animation.isPaused).to.equal(false);
        component.unmount();
      });

      it('does not restart an animation paused by prop on unrelated updates', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} isPaused />
        );
        const animation = component.instance().anim;
        expect(animation.isPaused).to.equal(true);

        component.setProps({ width: 300 });
        expect(animation.isPaused).to.equal(true);

        component.setProps({ isPaused: false });
        expect(animation.isPaused).to.equal(false);
        component.unmount();
      });
    });

    describe('frame control', () => {
      it('applies the isSubframe prop on mount and on change', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} isSubframe={false} />
        );
        const animation = component.instance().anim;

        expect(animation.isSubframeEnabled).to.equal(false);

        component.setProps({ isSubframe: true });
        expect(animation.isSubframeEnabled).to.equal(true);
        component.unmount();
      });

      it('moves to an exact frame and honors isSubframe', () => {
        const subframe = mount(<ReactLottie options={defaultOptions} />);
        subframe.instance().goToAndStop(12.7, true);
        expect(subframe.instance().anim.currentFrame).to.equal(12.7);
        expect(subframe.instance().anim.isPaused).to.equal(true);
        subframe.unmount();

        const whole = mount(
          <ReactLottie options={defaultOptions} isSubframe={false} />
        );
        whole.instance().goToAndStop(12.7, true);
        expect(whole.instance().anim.currentFrame).to.equal(12);
        whole.unmount();
      });

      it('uses composition frames inside a segments range', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} isPaused segments={[10, 90]} />
        );
        const animation = component.instance().anim;

        /* lottie-web stores the raw frame and draws `raw + firstFrame`, so the
           ref API used to land on 55 when asked for 45 inside [10, 90]. */
        component.instance().goToAndStop(45, true);
        expect(animation.firstFrame + animation.currentFrame).to.equal(45);

        component.instance().goToAndStop(45.5, true);
        expect(animation.firstFrame + animation.currentFrame).to.equal(45.5);
        expect(animation.isPaused).to.equal(true);
        component.unmount();
      });

      it('uses composition frames inside a reversed segments range', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} isPaused segments={[90, 10]} />
        );
        const animation = component.instance().anim;

        /* `adjustSegment()` makes `firstFrame` the smaller bound (10). */
        component.instance().goToAndStop(50, true);
        expect(animation.firstFrame + animation.currentFrame).to.equal(50);
        component.unmount();
      });

      it('follows the range when a segments value changes', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} isPaused segments={[10, 90]} />
        );
        const animation = component.instance().anim;

        component.setProps({ segments: [40, 60] });
        component.instance().goToAndStop(55, true);

        expect(animation.firstFrame).to.equal(40);
        expect(animation.firstFrame + animation.currentFrame).to.equal(55);
        component.unmount();
      });

      it('keeps a time in seconds relative to the range start', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} isPaused segments={[10, 90]} />
        );
        const animation = component.instance().anim;

        /* Seconds are a position along the active range, so they are already
           range-relative and must not be shifted by `firstFrame`. */
        component.instance().goToAndStop(1);
        expect(animation.currentFrame).to.be.closeTo(animation.frameModifier, 0.0001);
        component.unmount();
      });

      it('leaves a marker name for lottie-web to resolve', () => {
        const component = mount(
          <ReactLottie options={defaultOptions} isPaused segments={[10, 90]} />
        );
        const animation = component.instance().anim;
        const stop = sinon.stub(animation, 'goToAndStop');
        const play = sinon.stub(animation, 'goToAndPlay');

        component.instance().goToAndStop('marker-name', true);
        expect(stop.calledOnceWith('marker-name', true)).to.equal(true);

        component.instance().goToAndPlay('marker-name', true);
        expect(play.calledOnceWith('marker-name', true)).to.equal(true);

        stop.restore();
        play.restore();
        component.unmount();
      });

      it('delegates goToAndStop and goToAndPlay to lottie-web', () => {
        const component = mount(<ReactLottie options={defaultOptions} />);
        const animation = component.instance().anim;
        const stop = sinon.stub(animation, 'goToAndStop');
        const play = sinon.stub(animation, 'goToAndPlay');

        component.instance().goToAndStop(12, true);
        expect(stop.calledOnceWith(12, true)).to.equal(true);

        component.instance().goToAndPlay(1.5);
        expect(play.calledOnceWith(1.5, undefined)).to.equal(true);

        stop.restore();
        play.restore();
        component.unmount();
      });
    });
  });
});
