export const uiTokens = {
  duration: { menu: '220ms', press: '180ms' },
  panel: {
    canvasWidth: 'min(clamp(630px, 52.5vw, 900px), 128dvh, 94vw)',
    canvasRatio: '3 / 2', contentInsetInline: '28%', contentTop: '29%', contentBottom: '13%',
  },
  button: { height: 'clamp(64px, 8vh, 76px)', shellWidth: '125%', gap: 'clamp(14px, 2vh, 24px)' },
  type: { panelTitle: 'clamp(28px, 2.7vw, 46px)', buttonLabel: 'clamp(18px, 1.45vw, 27px)' },
  color: { label: '#FFF1CF', overlay: 'rgb(24 15 10 / .48)', focus: '#FFE8BA' },
  radius: { control: '10px' },
  shadow: { button: '0 5px 12px rgb(52 34 24 / .28)' },
  spacing: { menuGap: 'clamp(8px, 1.7vh, 16px)' },
} as const;
