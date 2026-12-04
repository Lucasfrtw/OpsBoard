const EPSILON = 1e-9;

function percentile(values, fraction) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * fraction) - 1];
}

export function simulate({arrivalsPerHour, serviceMinutes, agents, hours}) {
  if (!Number.isInteger(arrivalsPerHour) || arrivalsPerHour < 1 || arrivalsPerHour > 40 ||
      !Number.isFinite(serviceMinutes) || serviceMinutes <= 0 || serviceMinutes > 45 ||
      !Number.isInteger(agents) || agents < 1 || agents > 8 ||
      !Number.isInteger(hours) || hours < 1 || hours > 24) {
    throw new RangeError('Invalid scenario');
  }

  const duration = hours * 60;
  const count = arrivalsPerHour * hours;
  const available = Array(agents).fill(0);
  const jobs = [];

  for (let i = 0; i < count; i++) {
    const arrival = i * 60 / arrivalsPerHour;
    const worker = available.indexOf(Math.min(...available));
    const start = Math.max(arrival, available[worker]);
    const finish = start + serviceMinutes;
    available[worker] = finish;
    jobs.push({arrival, start, finish});
  }

  const completed = jobs.filter(job => job.finish <= duration + EPSILON).length;
  const started = jobs.filter(job => job.start < duration - EPSILON);
  const waits = started.map(job => job.start - job.arrival);
  const averageWait = waits.length ? waits.reduce((sum, wait) => sum + wait, 0) / waits.length : 0;
  const busyMinutes = started.reduce((sum, job) => sum + Math.min(job.finish, duration) - job.start, 0);

  const timeline = Array.from({length: hours + 1}, (_, hour) => {
    const cutoff = hour * 60;
    const arrived = jobs.filter(job => job.arrival < cutoff - EPSILON);
    const finished = arrived.filter(job => job.finish <= cutoff + EPSILON).length;
    const queued = arrived.filter(job => job.start >= cutoff - EPSILON).length;
    const unfinished = arrived.length - finished;
    return {hour, arrivals: arrived.length, completed: finished, queued, inService: unfinished - queued, unfinished};
  });

  return {
    arrivals: count,
    completed,
    unfinished: count - completed,
    started: started.length,
    averageWait,
    p90Wait: percentile(waits, 0.9),
    utilization: Math.min(100, 100 * busyMinutes / (duration * agents)),
    offeredLoad: 100 * arrivalsPerHour * serviceMinutes / (60 * agents),
    timeline
  };
}

export function compare(input) {
  if (!Number.isFinite(input.saving) || input.saving < 0 || input.saving > 90) {
    throw new RangeError('Invalid savings');
  }
  const current = simulate(input);
  const proposed = simulate({
    ...input,
    serviceMinutes: input.serviceMinutes * (1 - input.saving / 100),
    agents: input.proposedAgents
  });
  return {current, proposed};
}
