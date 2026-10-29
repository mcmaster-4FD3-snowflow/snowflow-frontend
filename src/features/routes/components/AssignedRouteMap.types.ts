import type { Coordinate } from '../routeMap';
import type { ActiveRouteStop } from '../types';

export type AssignedRouteMapProps = {
  coordinates: Coordinate[];
  depot: Coordinate;
  stops: ActiveRouteStop[];
  currentStopId: string | null;
  selectedStopId?: string;
  routeThroughSequence?: number;
};
