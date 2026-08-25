import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

const fullCanvas = {
  width: '100%',
  height: '100%',
  position: 'absolute' as const,
  inset: 0,
};

const dust = [
  [10, 17, 1.4, 0.22, 0.02], [18, 31, 1.1, 0.16, 0.31],
  [24, 43, 1.6, 0.18, 0.58], [32, 24, 1.0, 0.14, 0.77],
  [38, 52, 1.3, 0.16, 0.12], [45, 35, 1.0, 0.13, 0.45],
  [49, 61, 1.5, 0.15, 0.69], [28, 68, 1.0, 0.13, 0.89],
] as const;

/** A 25-second closed curve: frame 0 and the final frame have identical state. */
const loop = (frame: number, fps: number, phase = 0) =>
  Math.sin(((frame / fps) / 25) * Math.PI * 2 + phase);

export const StartBackgroundPrototype = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const breath = loop(frame, fps);
  const breeze = loop(frame, fps, 0.7);
  const drift = loop(frame, fps, 1.6);
  const beamOpacity = interpolate(breath, [-1, 1], [0.075, 0.13]);
  const shadowOpacity = interpolate(drift, [-1, 1], [0.028, 0.068]);

  return (
    <AbsoluteFill style={{backgroundColor: '#5d3516', overflow: 'hidden'}}>
      <Img src={staticFile('assets/ui/background/bg.png')} style={{...fullCanvas, objectFit: 'cover'}} />

      {/* Layer 01 — deliberately confined to the left-side room, away from future UI. */}
      <div
        style={{
          position: 'absolute', left: '-7%', top: '8%', width: '63%', height: '83%',
          opacity: beamOpacity, pointerEvents: 'none',
          background: 'linear-gradient(118deg, rgba(255,247,203,0) 7%, rgba(255,241,178,0.1) 21%, rgba(255,233,159,0.55) 41%, rgba(255,241,190,0.09) 64%, rgba(255,247,212,0) 83%)',
          clipPath: 'polygon(0 7%, 42% 0, 100% 100%, 28% 100%)',
          filter: 'blur(2.5px)',
          mixBlendMode: 'screen',
        }}
      />

      {/* Layer 02 — sparse motes live inside the same light-path mask only. */}
      <div style={{position: 'absolute', left: '-7%', top: '8%', width: '63%', height: '83%', clipPath: 'polygon(0 7%, 42% 0, 100% 100%, 28% 100%)', pointerEvents: 'none'}}>
        {dust.map(([x, y, size, opacity, phase], index) => {
          const individual = loop(frame, fps, phase * Math.PI * 2);
          return <div key={index} style={{
            position: 'absolute', left: `${x + individual * 1.25}%`, top: `${y + individual * 0.7}%`,
            width: size, height: size, borderRadius: '50%', background: '#fff5ca',
            opacity: opacity + individual * 0.025, filter: 'blur(0.18px)',
          }} />;
        })}
      </div>

      {/* Layer 03 — faint, directionally aligned leaf-shadow variation on wood only. */}
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none'}}>
        <div style={{
          position: 'absolute', left: '37%', top: '42%', width: '59%', height: '48%',
          translate: `${breeze * 4}px ${breath * 2}px`, rotate: '-27deg', opacity: shadowOpacity,
          backgroundImage: 'radial-gradient(ellipse 13px 5px at 12% 18%, #3b1a08 0 44%, transparent 48%), radial-gradient(ellipse 19px 6px at 31% 27%, #3b1a08 0 38%, transparent 43%), radial-gradient(ellipse 16px 5px at 49% 53%, #3b1a08 0 42%, transparent 47%), radial-gradient(ellipse 23px 7px at 73% 32%, #3b1a08 0 35%, transparent 41%), radial-gradient(ellipse 15px 5px at 85% 68%, #3b1a08 0 40%, transparent 46%)',
          backgroundSize: '132px 108px, 174px 126px, 148px 122px, 210px 150px, 165px 130px',
          filter: 'blur(2.2px)', mixBlendMode: 'multiply',
          clipPath: 'polygon(0 12%, 100% 0, 100% 100%, 18% 100%, 0 72%)',
        }} />
      </div>
    </AbsoluteFill>
  );
};
