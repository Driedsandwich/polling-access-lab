export const escapeXml = value => String(value).replace(/[<>&"']/g, character =>
  ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[character]);

export function mapMarkup({ boundary, stops }, places, {
  focusId = null, closedId = null, showStops = false, width = 400, height = 270
} = {}) {
  const points = boundary.flat(2);
  const west = Math.min(...points.map(([x]) => x));
  const east = Math.max(...points.map(([x]) => x));
  const south = Math.min(...points.map(([, y]) => y));
  const north = Math.max(...points.map(([, y]) => y));
  const cos = Math.cos((north + south) * Math.PI / 360);
  const scale = Math.min((width - 28) / ((east - west) * cos), (height - 28) / (north - south));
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
  const placePoint = p => [p.longitude, p.latitude];
  const others = places.filter(p => p.id !== focusId && p.id !== closedId);
  const selected = places.find(p => p.id === focusId);
  const closed = places.find(p => p.id === closedId);
  const scaleLength = (scale * 5 / 111.195).toFixed(2);
  const scaleX = width - 17 - Number(scaleLength);
  const scaleY = height - 15;

  const annotations = [
    ...(selected ? [{ place: selected, symbol: '○', ink: '#10596e' }] : []),
    ...(closed ? [{ place: closed, symbol: '×', ink: '#243d4b' }] : [])
  ].sort((a, b) => a.place.longitude - b.place.longitude);
  const callouts = annotations.map(({ place, symbol, ink }, index) => {
    const [x, y] = point(placePoint(place));
    const left = annotations.length > 1 ? index === 0 : x > width / 2;
    const boxWidth = 52;
    const boxX = left ? 5 : width - boxWidth - 5;
    const boxY = Math.max(6, Math.min(y - 22, height - 42));
    const anchorX = left ? boxX + boxWidth : boxX;
    const anchorY = boxY + 11;
    const leader = `M${x},${y}L${anchorX},${anchorY}`;
    return [
      `<path d="${leader}" stroke="#fff" stroke-width="3.5" fill="none"/>`,
      `<path d="${leader}" stroke="${ink}" stroke-width="1.3" fill="none"/>`,
      `<circle cx="${x}" cy="${y}" r="2" fill="${ink}" stroke="#fff" stroke-width="0.8"/>`,
      `<rect x="${boxX}" y="${boxY}" width="${boxWidth}" height="22" rx="4" fill="#fff" stroke="${ink}" stroke-width="1.4"/>`,
      `<text x="${boxX + boxWidth / 2}" y="${boxY + 16}" text-anchor="middle" fill="${ink}" font-size="14" font-weight="700">${symbol} ${place.id}区</text>`
    ].join('');
  }).join('');

  return [
    `<rect width="${width}" height="${height}" fill="#eef6fa"/>`,
    `<path d="${paths}" fill="#d8e9ed" fill-rule="evenodd" stroke="#627d87" stroke-width="1.15"/>`,
    showStops ? stops.map(p => circle(p, 1.6, 'fill="#4b606c"')).join('') : '',
    others.map(p => circle(placePoint(p), 2.55, 'fill="#286d82" stroke="#fff" stroke-width="0.7"')).join(''),
    callouts,
    `<path d="M17 ${height - 12}v-12m-4 4l4-4 4 4" fill="none" stroke="#345766" stroke-width="1.5"/><text x="17" y="${height - 27}" text-anchor="middle" fill="#345766" font-size="14">北</text>`,
    `<path d="M${scaleX},${scaleY - 3}v3h${scaleLength}v-3" fill="none" stroke="#345766" stroke-width="1.5"/><text x="${width - 17}" y="${scaleY - 5}" text-anchor="end" fill="#345766" font-size="14">5 km</text>`
  ].join('');
}
