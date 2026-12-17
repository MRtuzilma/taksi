/* Xarita (MapLibre): uz.pmtiles vektor xaritasi — yo'llar, chegaralar, internetsiz ham ishlaydi */
(function (g) {
  'use strict';
  const ML = () => g.maplibregl;
  const W = (...p) => ['interpolate', ['linear'], ['zoom'], ...p.flat()];
  function style(pm, tiles) {
    const src = {}, L = [{ id: 'bg', type: 'background', paint: { 'background-color': '#EEF3E4' } }];
    if (pm) {
      src.u = { type: 'vector', url: 'pmtiles://' + location.origin + '/xarita/uz.pmtiles', attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' };
      const R = (id, type, sl, paint, o = {}) => L.push({ id, type, source: 'u', 'source-layer': sl, paint, ...o });
      R('lu1', 'fill', 'landuse', { 'fill-color': ['match', ['get', 'kind'], ['park', 'wood', 'forest', 'stadium'], '#CFE1BE', 'residential', '#E4E9D6', 'industrial', '#E7E3DA', 'cemetery', '#D8E2CB', '#EAEEDD'] });
      R('wt', 'fill', 'water', { 'fill-color': '#BEDDEB' });
      R('ww', 'line', 'waterway', { 'line-color': '#A8D1E3', 'line-width': W([8, 0.6], [14, 3]) }, { minzoom: 8 });
      const rd = (id, kinds, col, st, minz) => R(id, 'line', 'roads', { 'line-color': col, 'line-width': W(...st) }, { filter: ['in', ['get', 'kind'], ['literal', kinds]], minzoom: minz, layout: { 'line-cap': 'round', 'line-join': 'round' } });
      const minor = ['residential', 'unclassified', 'living_street', 'service'];
      R('rail', 'line', 'roads', { 'line-color': '#B5B9AE', 'line-width': 1.2, 'line-dasharray': [3, 3] }, { filter: ['==', ['get', 'kind'], 'rail'], minzoom: 8 });
      rd('c3', minor, '#D3D8C5', [[12, 1.8], [15, 4.5], [17, 10]], 12);
      rd('c2', ['tertiary', 'secondary'], '#E0C79A', [[8, 1.4], [12, 4], [15, 7.5], [17, 14]], 8);
      rd('c1', ['trunk', 'primary', 'motorway'], '#D9A25A', [[5, 1.6], [10, 4.5], [14, 9], [17, 17]], 5);
      rd('f3', minor, '#fff', [[12, 0.8], [15, 3], [17, 7.5]], 12);
      rd('f2', ['tertiary', 'secondary'], '#FFE7B8', [[8, 0.8], [12, 2.6], [15, 5.5], [17, 11.5]], 8);
      rd('f1', ['trunk', 'primary', 'motorway'], '#FFB45C', [[5, 1], [10, 3], [14, 7], [17, 14]], 5);
      R('b6', 'line', 'boundary', { 'line-color': '#9DB88C', 'line-width': 1.4, 'line-dasharray': [4, 3] }, { filter: ['==', ['get', 'admin_level'], 6] });
      R('b4', 'line', 'boundary', { 'line-color': '#6F9360', 'line-width': 2.2, 'line-dasharray': [5, 3] }, { filter: ['==', ['get', 'admin_level'], 4] });
      R('b2', 'line', 'boundary', { 'line-color': '#5E7F53', 'line-width': 2.8 }, { filter: ['==', ['get', 'admin_level'], 2] });
    } else {
      if (tiles) { src.r = { type: 'raster', tiles: [tiles], tileSize: 256, maxzoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }; L.push({ id: 'r', type: 'raster', source: 'r' }); }
      const C = ['#DCE9CF', '#CFE1BE', '#E6EFD8', '#D5E5C6'], d = g.UDATA?.shapes || {};
      src.t = { type: 'geojson', data: { type: 'FeatureCollection', features: Object.entries(d).map(([n, r], i) => ({ type: 'Feature', properties: { c: C[i % 4] }, geometry: { type: 'Polygon', coordinates: [r] } })) } };
      L.push({ id: 'tf', type: 'fill', source: 't', paint: { 'fill-color': ['get', 'c'], 'fill-opacity': tiles ? 0.35 : 1 } }, { id: 'tl', type: 'line', source: 't', paint: { 'line-color': '#fff', 'line-width': 2.5 } });
    }
    src.rt = { type: 'geojson', data: { type: 'FeatureCollection', features: [] } };
    L.push({ id: 'rw', type: 'line', source: 'rt', paint: { 'line-color': '#fff', 'line-width': 10, 'line-opacity': 0.92 }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
      { id: 'rl', type: 'line', source: 'rt', paint: { 'line-color': '#D96A00', 'line-width': 5.5 }, layout: { 'line-cap': 'round', 'line-join': 'round' } },
      { id: 'rd', type: 'line', source: 'rt', paint: { 'line-color': '#D96A00', 'line-width': 5.5, 'line-dasharray': [0.4, 2] }, layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'none' } });
    return { version: 8, sources: src, layers: L };
  }
  let proto = false;
  class UMap {
    constructor(tiles) { this.el = document.createElement('div'); this.el.className = 'lf'; this.k = {}; this.tiles = tiles; this.pm = tiles === 'pmtiles'; this.lab = {}; }
    start() {
      const M = ML(); if (!M) return; if (!UMap.w) { M.setWorkerUrl('/vendor/maplibre-gl-csp-worker.js'); UMap.w = 1; }
      if (this.pm && !proto) { const p = new g.pmtiles.Protocol(); M.addProtocol('pmtiles', p.tile); proto = true; }
      const m = (this.m = new M.Map({ container: this.el, style: style(this.pm, this.pm ? null : this.tiles), center: [60.5, 41.6], zoom: 9, minZoom: 4, maxZoom: 17.5, maxBounds: [[54, 36], [75, 46.5]], attributionControl: { compact: true }, fadeDuration: 0, dragRotate: false, pitchWithRotate: false, touchPitch: false }));
      m.touchZoomRotate.disableRotation();
      m.on('load', () => { this.ready = true; this.setLine(); this.names(); }); m.on('moveend', () => this.names());
      m.on('dragstart', (e) => { if (e.originalEvent) this.held = Date.now(); }); m.on('zoomstart', (e) => { if (e.originalEvent) this.held = Date.now(); });
    }
    /* joy nomlari: shrift fayli kerak bo'lmasligi uchun oddiy HTML yozuvlar */
    names() {
      const m = this.m; if (!m || !this.ready) return; const z = m.getZoom(), seen = new Set(), M = ML();
      const add = (id, ll, txt, cls) => { seen.add(id); if (this.lab[id]) return; const e = document.createElement('div'); e.className = 'tn ' + cls; e.textContent = txt; this.lab[id] = new M.Marker({ element: e, anchor: 'center' }).setLngLat(ll).addTo(m); };
      if (z < 11) Object.entries(g.UDATA?.shapes || {}).forEach(([n, r]) => { if (n === 'Hazorasp' && z > 9) return; let x = 0, y = 0; r.forEach((p) => { x += p[0]; y += p[1]; }); add('d' + n, [x / r.length, y / r.length], n.replace(/[<>&]/g, ''), 'dn'); });
      if (this.pm && z >= 8) {
        const ok = z < 10 ? ['city', 'town'] : z < 12 ? ['city', 'town', 'village'] : ['city', 'town', 'village', 'suburb', 'hamlet']; let c = 0;
        for (const f of m.querySourceFeatures('u', { sourceLayer: 'place' })) {
          const p = f.properties; if (!p.name || !ok.includes(p.kind) || c > 70) continue; const id = 'p' + p.name + p.kind; if (seen.has(id)) continue; add(id, f.geometry.coordinates, String(p.name).replace(/[<>&]/g, ''), p.kind === 'city' || p.kind === 'town' ? 'pc' : 'pv'); c++;
        }
      }
      for (const id in this.lab) if (!seen.has(id)) { this.lab[id].remove(); delete this.lab[id]; }
    }
    icon(h, s, c = '') { const e = document.createElement('div'); e.className = 'mk ' + c; e.innerHTML = h; e.style.width = s[0] + 'px'; e.style.height = s[1] + 'px'; e.h = h; e.c = c; return e; }
    put(k, loc, h, s, c = '') {
      if (!loc) { this.k[k]?.remove(); delete this.k[k]; return; } const ll = [loc.lng, loc.lat], o = this.k[k];
      if (o) { o.setLngLat(ll); if (o.getElement().h !== h) { const e = o.getElement(); e.innerHTML = h; e.h = h; e.style.width = s[0] + 'px'; e.style.height = s[1] + 'px'; } return; }
      this.k[k] = new (ML().Marker)({ element: this.icon(h, s, c), anchor: c === 'pin' ? 'bottom' : 'center', offset: c === 'pin' ? [0, 4] : [0, 0] }).setLngLat(ll).addTo(this.m);
    }
    setLine() {
      const m = this.m; if (!m || !this.ready) return; const ln = this.ln || [];
      m.getSource('rt').setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ln.length > 1 ? ln.map(([a, b]) => [b, a]) : [] } });
      m.setLayoutProperty('rl', 'visibility', this.rough ? 'none' : 'visible'); m.setLayoutProperty('rd', 'visibility', this.rough ? 'visible' : 'none');
    }
    /* o = {car:{lat,lng,h,type}, pin, dest, line:[[lat,lng]], key} */
    show(o) {
      if (!this.m) this.start(); const m = this.m; if (!m) return; m.resize();
      this.put('pin', o.pin, '<svg width="44" height="52" viewBox="0 0 44 52"><path d="M22 49S40 31 40 19A18 18 0 0 0 4 19C4 31 22 49 22 49Z" fill="#FF9A2E" stroke="#fff" stroke-width="4"/><circle cx="22" cy="19" r="6.500" fill="#fff"/></svg>', [44, 52], 'pin');
      this.put('dest', o.dest, '<i></i>', [22, 22], 'dest');
      const dm = o.car?.type === 'damas'; this.put('car', o.car, `<div style="transform:rotate(${+(o.car?.h || 0)}deg)">${dm ? g.UArt.topv : g.UArt.top}</div>`, dm ? [30, 62] : [30, 54]);
      this.ln = o.line || []; this.rough = !!o.rough; this.setLine();
      const pts = [o.car, o.pin, o.fitDest && o.dest].filter(Boolean).map((p) => [p.lng, p.lat]);
      if (pts.length && (this.key !== o.key || Date.now() - (this.held || 0) > 15000)) {
        this.key = o.key; if (pts.length > 1) { const b = pts.reduce((a, p) => a.extend(p), new (ML().LngLatBounds)(pts[0], pts[0])); m.fitBounds(b, { padding: { top: o.top || 60, bottom: o.bottom || 50, left: 50, right: 50 }, maxZoom: 15, duration: 0 }); } else m.jumpTo({ center: pts[0], zoom: 13 });
      }
    }
  }
  g.UMap = UMap;
})(window);
