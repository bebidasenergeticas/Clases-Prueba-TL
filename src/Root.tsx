import React from 'react';
import {Composition} from 'remotion';
import {Aventura} from './Aventura';
export const Root: React.FC = () => (
  <Composition id="Aventura" component={Aventura} durationInFrames={600} fps={30} width={3840} height={2160} />
);
