type MapMarkerKind = 'currentJob' | 'selectedJob' | 'otherJob' | 'depot';

export const mapMarkerImages: Record<MapMarkerKind, number> = {
  currentJob: require('@/assets/images/markers/job-current.png'),
  selectedJob: require('@/assets/images/markers/job-selected.png'),
  otherJob: require('@/assets/images/markers/job-other.png'),
  depot: require('@/assets/images/markers/depot.png'),
};

export const mapMarkerVectorImages: typeof mapMarkerImages = {
  currentJob: require('@/assets/images/markers/job-current.svg'),
  selectedJob: require('@/assets/images/markers/job-selected.svg'),
  otherJob: require('@/assets/images/markers/job-other.svg'),
  depot: require('@/assets/images/markers/depot.svg'),
};

export const mapMarkerSize = { width: 40, height: 52 };
export const mapMarkerAnchor = { x: 0.5, y: 50 / 52 };
