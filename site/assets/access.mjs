export function metadata(data, ...evidenceIds) {
  return {
    dataVersion: data.dataVersion,
    sources: data.sources,
    assumptions: data.assumptions,
    evidenceIds
  };
}

export function pollingPlaces(data) {
  return { ...metadata(data, 'polling:all'), pollingPlaces: data.places };
}

export function districtAccess(data) {
  const districts = data.districts.map(({ id, estimatedPopulation, unmatchedAreaRows, current }) => ({
    id, pollingPlaceId: id, estimatedPopulation, unmatchedAreaRows, current, evidenceId: `district:${id}`
  }));
  const city = Object.fromEntries(data.assumptions.modes.map(mode => [mode,
    Object.fromEntries(data.assumptions.thresholdsMinutes.map(limit => {
      const total = districts.reduce((sum, row) => {
        const value = row.current[mode].thresholds[limit];
        return {
          over: sum.over + (value.over ?? 0),
          estimated: sum.estimated + value.estimated,
          uncalculated: sum.uncalculated + value.uncalculated
        };
      }, { over: 0, estimated: 0, uncalculated: 0 });
      return [limit, { ...total, over: total.estimated ? total.over : null }];
    }))
  ]));
  return { ...metadata(data, 'districts:current'), districts, city, counts: data.counts };
}

function districtById(data, id) {
  const district = data.districts.find(row => row.id === id);
  if (!district) throw new RangeError('対象の投票区IDを指定してください');
  return district;
}

export function closureOptions(data, id) {
  const district = districtById(data, id);
  return {
    ...metadata(data, `district:${id}`, `closure:${id}`),
    closedId: id,
    candidates: district.candidates.map(candidate => ({
      ...candidate,
      changes: Object.fromEntries(data.assumptions.modes.map(mode => {
        const current = district.current[mode];
        const changed = candidate.changed[mode];
        const difference = (a, b) => a === null || b === null ? null : b - a;
        const median = difference(current.distribution.medianMinutes, changed.distribution.medianMinutes);
        return [mode, {
          medianMinutesDelta: median === null ? null : Number(median.toFixed(2)),
          thresholds: Object.fromEntries(data.assumptions.thresholdsMinutes.map(limit => [
            limit, {
              overDelta: difference(current.thresholds[limit].over, changed.thresholds[limit].over),
              uncalculatedDelta: changed.thresholds[limit].uncalculated - current.thresholds[limit].uncalculated
            }
          ]))
        }];
      })),
      evidenceId: `closure:${id}:${candidate.destinationId}`
    }))
  };
}

export function assumptionsInfo(data) {
  return { ...metadata(data, 'methods:v1'), feed: data.feed, counts: data.counts };
}

export function apiIndex(data) {
  return {
    ...metadata(data, 'api:index'),
    files: {
      index: './index.json',
      pollingPlaces: './polling-places.json',
      districts: './districts.json',
      closure: './closure/{districtId}.json',
      assumptions: './assumptions.json',
      openapi: '../../openapi.json'
    },
    districtIds: data.places.map(p => p.id)
  };
}

function validateOptions(data, mode, thresholdMinutes) {
  if (!data.assumptions.modes.includes(mode)) throw new RangeError('移動手段が対象外です');
  if (!data.assumptions.thresholdsMinutes.includes(thresholdMinutes)) throw new RangeError('15・20・30 分から選択してください');
}

function districtResult(district, mode, limit) {
  const current = district.current[mode];
  return { ...current.thresholds[limit], distribution: current.distribution };
}

export function selectDistrict(baseline, id, limit, mode) {
  validateOptions(baseline, mode, limit);
  const district = districtById(baseline, id);
  return {
    ...metadata(baseline, district.evidenceId, `polling:${id}`),
    districtId: id, mode, thresholdMinutes: limit,
    estimatedPopulation: district.estimatedPopulation, unmatchedAreaRows: district.unmatchedAreaRows,
    current: districtResult(district, mode, limit)
  };
}

export function selectComparison(baseline, closure, destinationId, limit, mode) {
  validateOptions(baseline, mode, limit);
  const cityCurrent = baseline.city[mode][limit];
  if (closure === null) {
    return {
      ...metadata(baseline, 'districts:current'), thresholdMinutes: limit, mode,
      city: { current: cityCurrent, changed: cityCurrent },
      newOver: 0, closedId: null, destinationId: null
    };
  }
  if (closure.dataVersion.sha256Prefix !== baseline.dataVersion.sha256Prefix) {
    throw new Error('データの版が一致しません。ページを読み直してください。');
  }
  const district = districtById(baseline, closure.closedId);
  const candidate = closure.candidates.find(option => option.destinationId === destinationId);
  if (!candidate) throw new RangeError('近い順の代替候補から選択してください');
  const current = districtResult(district, mode, limit);
  const projection = candidate.changed[mode];
  const changed = { ...projection.thresholds[limit], distribution: projection.distribution };
  const transition = candidate.transitions[mode][limit];
  const cityEstimated = cityCurrent.estimated - current.estimated + changed.estimated;
  return {
    ...metadata(baseline, district.evidenceId, candidate.evidenceId, `polling:${destinationId}`),
    mode, thresholdMinutes: limit, closedId: district.id, destinationId,
    newOver: transition.newOver,
    city: {
      current: cityCurrent,
      changed: {
        over: cityEstimated ? (cityCurrent.over ?? 0) - (current.over ?? 0) + (changed.over ?? 0) : null,
        uncalculated: cityCurrent.uncalculated - current.uncalculated + changed.uncalculated,
        estimated: cityEstimated
      }
    },
    district: {
      estimatedPopulation: district.estimatedPopulation,
      unmatchedAreaRows: district.unmatchedAreaRows,
      current, changed, transition,
      changes: {
        medianMinutesDelta: candidate.changes[mode].medianMinutesDelta,
        ...candidate.changes[mode].thresholds[limit]
      }
    }
  };
}
