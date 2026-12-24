import React, { useLayoutEffect, useRef, useState } from 'react';
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/be-vietnam-pro/500.css';
import { draw } from './draw.js';
export const useFonts = () => { const [ok, set] = useState(false), [h] = useState(() => delayRender('fonts')); React.useEffect(() => { Promise.all(['700 50px "Archivo Variable"', '900 50px "Archivo Variable"', '500 30px "Be Vietnam Pro"'].map((f) => document.fonts.load(f))).then(() => { set(true); continueRender(h); }); }, [h]); return ok; };
export function Loop({ id }) {
  const f = useCurrentFrame(), { fps, width, height } = useVideoConfig(), ref = useRef(null), ok = useFonts();
  useLayoutEffect(() => { if (ok) draw(ref.current.getContext('2d'), id, width, height, f / fps); });
  return <canvas ref={ref} width={width} height={height} />;
}
