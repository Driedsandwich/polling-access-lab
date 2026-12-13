import { assumptions } from './conditions.mjs';
import { distanceKm } from './geo.mjs';

const seconds = value => {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 3600 + minutes * 60;
};
const start = seconds(assumptions.departureFrom);
const end = seconds(assumptions.returnBy);
const visit = assumptions.visitMinutes * 60;

export function walkingSeconds(a, b) {
  return Math.round(distanceKm(a, b) * assumptions.walkingDetourFactor / assumptions.walkingSpeedKmh * 3600);
}

export function stopCandidates(endpoint, stops) {
  return stops.filter(stop => stop.land === endpoint.land).flatMap(stop => {
    const walk_min = walkingSeconds(endpoint.point, stop.point) / 60;
    return walk_min <= assumptions.maxWalkToStopMinutes ? [{ stop_id: stop.id, walk_min }] : [];
  });
}

export function accessTimes(origin, destination, search) {
  if (!origin.point) return { walk: null, bus_walk: null };
  const walkSeconds = origin.land === destination.land ? walkingSeconds(origin.point, destination.point) : Infinity;
  const walking = start + walkSeconds * 2 + visit <= end ? walkSeconds / 60 : null;
  if (!origin.stops.length || !destination.stops.length) return { walk: walking, bus_walk: walking };

  const departures = search(origin.stops, destination.stops);
  if (!departures.length && !Number.isFinite(walkSeconds)) return { walk: walking, bus_walk: walking };

  const returns = search(destination.stops, origin.stops);
  let latestReturn = end - walkSeconds;
  for (const journey of returns) {
    if (journey.arrive_at.sec <= end) latestReturn = Math.max(latestReturn, journey.leave_at.sec);
  }
  let shortest = start + walkSeconds + visit <= latestReturn ? walkSeconds / 60 : Infinity;
  for (const journey of departures) {
    if (journey.arrive_at.sec + visit <= latestReturn) shortest = Math.min(shortest, journey.total_min);
  }
  return { walk: walking, bus_walk: Number.isFinite(shortest) ? shortest : null };
}

export function weightedQuantile(values, quantile) {
  const sorted = values.filter(({weight}) => weight > 0).sort((a, b) => a.minutes - b.minutes);
  const population = sorted.reduce((total, row) => total + row.weight, 0);
  let cumulative = 0;
  for (const { minutes, weight } of sorted) {
    cumulative += weight;
    if (cumulative >= population * quantile) return Number(minutes.toFixed(2));
  }
  return null;
}

export function summarize(rows, mode) {
  const values = rows.flatMap(row => row[mode] === null ? [] : [{ minutes: row[mode], weight: row.population }]);
  const known = values.reduce((total, row) => total + row.weight, 0);
  return {
    distribution: {
      minMinutes: weightedQuantile(values, 0),
      medianMinutes: weightedQuantile(values, 0.5),
      p90Minutes: weightedQuantile(values, 0.9),
      maxMinutes: weightedQuantile(values, 1)
    },
    thresholds: Object.fromEntries(assumptions.thresholdsMinutes.map(limit => [limit, {
      over: known ? values.reduce((total, row) => total + (row.minutes > limit ? row.weight : 0), 0) : null,
      estimated: known,
      uncalculated: rows.reduce((total, row) => total + row.population, 0) - known
    }]))
  };
}

export function transitions(before, after, mode) {
  return Object.fromEntries(assumptions.thresholdsMinutes.map(limit => {
    const result = { newOver: 0, relieved: 0, newlyUncalculated: 0, newlyCalculated: 0, comparable: 0 };
    before.forEach((row, index) => {
      const a = row[mode], b = after[index][mode];
      if (a === null && b === null) return;
      if (a === null) { result.newlyCalculated += row.population; return; }
      if (b === null) { result.newlyUncalculated += row.population; return; }
      result.comparable += row.population;
      if (a <= limit && b > limit) result.newOver += row.population;
      if (a > limit && b <= limit) result.relieved += row.population;
    });
    return [limit, {
      ...result,
      newOver: result.comparable ? result.newOver : null,
      relieved: result.comparable ? result.relieved : null
    }];
  }));
}
