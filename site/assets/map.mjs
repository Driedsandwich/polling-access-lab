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

  return [
    `<rect width="${width}" height="${height}" fill="#eef6fa"/>`,
    `<path d="${paths}" fill="#d8e9ed" fill-rule="evenodd" stroke="#91b2bf" stroke-width="0.75"/>`,
    showStops ? stops.map(p => circle(p, 1.6, 'fill="#8296a9" opacity=".68"')).join('') : '',
    others.map(p => circle(placePoint(p), 2.6, 'fill="#286d82" stroke="#fff" stroke-width="0.65"')).join(''),
    selected ? circle(placePoint(selected), 7, 'fill="#fff" stroke="#10596e" stroke-width="2"') +
      circle(placePoint(selected), 3.3, 'fill="#10596e"') : '',
    closed ? (() => {
      const [x, y] = point(placePoint(closed));
      return `<path d="M${x-5},${y-5}l10,10m0,-10l-10,10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M${x-5},${y-5}l10,10m0,-10l-10,10" fill="none" stroke="#243d4b" stroke-width="2.8" stroke-linecap="round"/>`;
    })() : '',
    `<path d="M21 34v-11m-4 4l4-4 4 4" fill="none" stroke="#345766" stroke-width="1.3"/><text x="21" y="19" text-anchor="middle" fill="#345766" font-size="11">N</text>`,
    `<path d="M${scaleX},${scaleY - 3}v3h${scaleLength}v-3" fill="none" stroke="#345766" stroke-width="1.35"/><text x="${width - 17}" y="${scaleY - 5}" text-anchor="end" fill="#345766" font-size="10">5 km</text>`
  ].join('');
}
