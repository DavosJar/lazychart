import type { ClassRelationType } from '../types';

export interface MarkerPath {
  d: string;
  fill: string;
  stroke: string;
}

/**
 * Returns the marker path data for a class diagram relation
 */
export function getClassMarkerPath(type: ClassRelationType): MarkerPath | null {
  switch (type) {
    case 'association':
    case 'dependency':
      return {
        d: 'M -10 -5 L 0 0 L -10 5',
        fill: 'none',
        stroke: 'black',
      };
    case 'inheritance':
    case 'implementation':
      return {
        d: 'M -12 -7 L 0 0 L -12 7 Z',
        fill: 'white',
        stroke: 'black',
      };
    case 'composition':
      return {
        d: 'M -16 0 L -8 -5 L 0 0 L -8 5 Z',
        fill: 'black',
        stroke: 'black',
      };
    case 'aggregation':
      return {
        d: 'M -16 0 L -8 -5 L 0 0 L -8 5 Z',
        fill: 'white',
        stroke: 'black',
      };
    default:
      return null;
  }
}
