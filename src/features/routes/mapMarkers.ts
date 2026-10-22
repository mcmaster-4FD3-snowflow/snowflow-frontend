export const mapMarkerImages: Record<'currentJob' | 'job' | 'finishedJob' | 'depot', number> = {
  currentJob: require('@/assets/images/markers/job-current.png'),
  job: require('@/assets/images/markers/job.png'),
  finishedJob: require('@/assets/images/markers/job-finished.png'),
  depot: require('@/assets/images/markers/depot.png'),
};

export const mapMarkerVectorImages: typeof mapMarkerImages = {
  currentJob: require('@/assets/images/markers/job-current.svg'),
  job: require('@/assets/images/markers/job.svg'),
  finishedJob: require('@/assets/images/markers/job-finished.svg'),
  depot: require('@/assets/images/markers/depot.svg'),
};

export const mapMarkerSize = { width: 40, height: 52 };
export const mapMarkerAnchor = { x: 0.5, y: 50 / 52 };
