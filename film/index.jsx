import React from 'react';
import { registerRoot, Composition } from 'remotion';
import { Intro } from './Intro.jsx';
import { Loop } from './Loop.jsx';
import { LOOPS, LOOP } from './draw.js';
registerRoot(() => <>
  <Composition id="Intro" component={Intro} durationInFrames={1200} fps={60} width={1920} height={1080} />
  <Composition id="IntroTall" component={Intro} durationInFrames={1200} fps={60} width={1080} height={1920} />
  {Object.keys(LOOPS).map((id) => <Composition key={id} id={`loop-${id}`} component={Loop} defaultProps={{ id }} durationInFrames={LOOP * 30} fps={30} width={1200} height={750} />)}
</>);
