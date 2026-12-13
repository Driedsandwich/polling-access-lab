export const escapeXml = value => String(value).replace(/[<>&"']/g, character =>
  ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[character]);

const leaderWidth = 1.3;

function leaderPath(from, [x, y], markers) {
  const dx = x - from.x;
  const dy = y - from.y;
  const length = Math.hypot(dx, dy);
  const ux = dx / length;
  const uy = dy / length;
  const gaps = [];
  for (const marker of markers) {
    if (marker === from) continue;
    const mx = marker.x - from.x;
    const my = marker.y - from.y;
    const along = mx * ux + my * uy;
    const across = mx * uy - my * ux;
    const clearance = marker.radius + leaderWidth / 2 + 0.1;
    if (Math.abs(across) >= clearance) continue;
    const half = Math.sqrt(clearance ** 2 - across ** 2);
    if (along + half > 0 && along - half < length) {
      gaps.push([Math.max(0, along - half), Math.min(length, along + half)]);
    }
  }
  // Leave a gap wherever the stroke would touch another polling-place marker.
  const at = distance => [from.x + ux * distance, from.y + uy * distance]
    .map(value => value.toFixed(2)).join(',');
  let start = 0;
  let path = '';
  for (const [begin, end] of gaps.sort((a, b) => a[0] - b[0])) {
    if (begin > start) path += `M${at(start)}L${at(begin)}`;
    start = Math.max(start, end);
  }
  if (start < length) path += `M${at(start)}L${at(length)}`;
  return path;
}

export function mapMarkup({ boundary, stops }, places, {
  focusId = null, closedId = null, showStops = false, width = 400, height = 270
} = {}) {
  const points = boundary.flat(2);
  const west = Math.min(...points.map(([x]) => x));
  const east = Math.max(...points.map(([x]) => x));
  const south = Math.min(...points.map(([, y]) => y));
  const north = Math.max(...points.map(([, y]) => y));
  const cos = Math.cos((north + south) * Math.PI / 360);
  const plotPadding = showStops ? 28 : 58;
  const scale = Math.min((width - 28) / ((east - west) * cos), (height - plotPadding) / (north - south));
  const centerX = (west + east) / 2;
  const centerY = (south + north) / 2;
  const point = ([x, y]) => [
    Number((width / 2 + (x - centerX) * cos * scale).toFixed(2)),
    Number((height / 2 - (y - centerY) * scale).toFixed(2))
  ];

  const paths = boundary.map(polygon => polygon.map(ring =>
    'M' + ring.map(p => point(p).join(',')).join('L') + 'Z').join('')).join('');
  const circle = (coords, radius, paint) => {
    const [x, y] = point(coords);
    return `<circle cx="${x}" cy="${y}" r="${radius}" ${paint}/>`;
  };
  const markers = places.map(({ id, longitude, latitude }) => {
    const [x, y] = point([longitude, latitude]);
    const closed = id === closedId;
    const focused = id === focusId;
    return { id, x, y, radius: closed || focused ? 3.7 : 2.9,
      ink: closed ? '#243d4b' : focused ? '#10596e' : '#286d82',
      symbol: closed ? '×' : focused ? '○' : '' };
  });
  for (const marker of markers) {
    const nearest = Math.min(...markers.filter(other => other !== marker)
      .map(other => Math.hypot(marker.x - other.x, marker.y - other.y)));
    if (nearest > 0) marker.radius = Math.min(marker.radius, nearest * 0.45);
  }
  const mark = ({ id, x, y, ink, radius }) => {
    const stroke = Math.min(0.8, radius / 3);
    return `<circle data-place="${id}" cx="${x}" cy="${y}" r="${radius - stroke / 2}" fill="${ink}" stroke="#fff" stroke-width="${stroke}"/>`;
  };
  const scaleLength = (scale * 5 / 111.195).toFixed(2);
  const scaleX = width - 17 - Number(scaleLength);
  const scaleY = height - 15;

  // The northern marker leads up and the southern marker leads down.
  const annotations = markers.filter(marker => marker.symbol).sort((a, b) => a.y - b.y);
  const callouts = annotations.map((marker, index) => {
    const { id, symbol, ink } = marker;
    const center = width / 2;
    const boxY = index === 0 ? 3 : height - 25;
    const anchor = [center, index === 0 ? boxY + 22 : boxY];
    const leader = leaderPath(marker, anchor, markers);
    return `<path data-leader="${id}" d="${leader}" stroke="${ink}" stroke-width="${leaderWidth}" fill="none"/>` +
      `<rect data-label="${id}" x="${center - 26}" y="${boxY}" width="52" height="22" rx="4" fill="#fff" stroke="${ink}" stroke-width="1.4"/>` +
      `<text x="${center}" y="${boxY + 16}" text-anchor="middle" fill="${ink}" font-size="14" font-weight="700">${symbol} ${id}区</text>`;
  }).join('');

  return [
    `<rect width="${width}" height="${height}" fill="#eef6fa"/>`,
    `<path d="${paths}" fill="#d8e9ed" fill-rule="evenodd" stroke="#627d87" stroke-width="1.15"/>`,
    showStops ? stops.map(p => circle(p, 1.6, 'fill="#4b606c"')).join('') : '',
    callouts,
    markers.filter(marker => !marker.symbol).map(mark).join(''),
    annotations.map(mark).join(''),
    `<path d="M17 ${height - 12}v-12m-4 4l4-4 4 4" fill="none" stroke="#345766" stroke-width="1.5"/><text x="17" y="${height - 27}" text-anchor="middle" fill="#345766" font-size="14">北</text>`,
    `<path d="M${scaleX},${scaleY - 3}v3h${scaleLength}v-3" fill="none" stroke="#345766" stroke-width="1.5"/><text x="${width - 17}" y="${scaleY - 5}" text-anchor="end" fill="#345766" font-size="14">5 km</text>`
  ].join('');
}
