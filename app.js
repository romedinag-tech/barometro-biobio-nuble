/* Portal Barómetro Biobío–Ñuble · esqueleto v1.
   Datos: data/estructura.json (arquitectura), data/vinculos.json y data/comunas.geojson (hechos por motor/construye_datos.py).
   Sólo agregados; los pares con menos de 5 personas no vienen en los datos. */
const V = 2;
const $ = s => document.querySelector(s);
const fmt = n => n == null ? 's/d' : n.toLocaleString('es-CL');
const pct = n => n == null ? 's/d' : n.toLocaleString('es-CL', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %';
const REG = {'08': 'Biobío', '16': 'Ñuble'};
const ESTADO = {base: 'medido', hub: 'en el hub', nueva: 'falta fuente', no: 'sin dato'};
const VISTA = {kpi: 'cifra', mapa: 'mapa', flujos: 'flujos', serie: 'serie', matriz: 'matriz', ranking: 'ranking', tabla: 'tabla'};
const cssv = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
let E, VIN, GEO, NOM = {}, CEN = {};

async function carga(f) { const r = await fetch(`data/${f}?v=${V}`); if (!r.ok) throw new Error(f); return r.json(); }

(async function init() {
  [E, VIN, GEO] = await Promise.all([carga('estructura.json'), carga('vinculos.json'), carga('comunas.geojson')]);
  GEO.features.forEach(f => { NOM[f.properties.cut] = f.properties.nombre; CEN[f.properties.cut] = [f.properties.lat, f.properties.lon]; });
  $('#ver').textContent = `datos al ${VIN.generado}`;
  // Navegación desde la arquitectura
  $('#navbtns').innerHTML = E.modulos.map(m => `<button class="vbtn" data-v="${m.id}">${m.nombre.replace(' y crecimiento urbano', '').replace(' (FNDR)', '')}</button>`).join('');
  $('#navbtns').onclick = e => { const b = e.target.closest('[data-v]'); if (b) nav(b.dataset.v); };
  $('#pcards').innerHTML = E.modulos.map(m => `<div class="pcard" onclick="nav('${m.id}')"><b>${m.nombre}</b><small>${m.pregunta}</small></div>`).join('');
  portadaFacts();
  portadaFotos();
  $('#tema').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark';
    localStorage.setItem('bbn-tema', d.dataset.theme); if (MAPA) { base(); dibujaMapa(); } panorama(); };
  nav(location.hash.slice(1) || 'portada');
  window.addEventListener('hashchange', () => nav(location.hash.slice(1) || 'portada'));
})();

function rel(id) { return VIN.relaciones.find(r => r.id === id); }
function ultimo(r) { const c = Object.keys(r.cortes).sort(); return c[c.length - 1]; }

/* Fotos de portada (Wikimedia Commons). Crédito y licencia obligatorios; el degradado encima es una adaptación. */
const FOTOS = [
  {src: 'img/biobio_biotren.jpg', lugar: 'Biotrén sobre el río Biobío, Concepción', autor: 'Marca Chile (Contra fotografía)', lic: 'CC BY-SA 2.0', licUrl: 'https://creativecommons.org/licenses/by-sa/2.0/', pag: 'https://commons.wikimedia.org/wiki/File:Puente_ferroviario_B%C3%ADob%C3%ADo.jpg'},
  {src: 'img/nuble_catedral.jpg', lugar: 'Catedral de Chillán', autor: 'U.S. Geological Survey', lic: 'CC BY 2.0', licUrl: 'https://creativecommons.org/licenses/by/2.0/', pag: 'https://commons.wikimedia.org/wiki/File:Catedral_de_Chillan.jpg'},
  {src: 'img/biobio_gran_concepcion.jpg', lugar: 'Gran Concepción desde Talcahuano', autor: 'Ivotoledo45', lic: 'CC BY-SA 4.0', licUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', pag: 'https://commons.wikimedia.org/wiki/File:Gran_Concepcion_15.JPG'},
  {src: 'img/nuble_valle_itata.jpg', lugar: 'Viñas entre Trehuaco y Quirihue, valle del Itata', autor: 'Celinesteban', lic: 'CC BY-SA 3.0', licUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', pag: 'https://commons.wikimedia.org/wiki/File:Vi%C3%B1as_entre_Trehuaco_y_Quirihue..JPG'},
];
function portadaFotos() {
  const cont = $('#fondos');
  cont.innerHTML = FOTOS.map((f, i) => `<div class="${i ? '' : 'on'}" style="background-image:url('${f.src}')"></div>`).join('');
  const capas = cont.children;
  let k = 0;
  const cred = () => { const f = FOTOS[k];
    $('#fotocred').innerHTML = `${f.lugar} · foto: <a href="${f.pag}" target="_blank" rel="noopener">${f.autor}</a>, <a href="${f.licUrl}" target="_blank" rel="noopener">${f.lic}</a>, vía Wikimedia Commons (con degradado)`; };
  cred();
  setInterval(() => { if (!$('#portada').classList.contains('on')) return;
    capas[k].classList.remove('on'); k = (k + 1) % FOTOS.length; capas[k].classList.add('on'); cred(); }, 8000);
}

function portadaFacts() {
  const u = rel('universidad'), m = rel('migracion'), t = rel('trabajo');
  const f = [
    [pct(u.cortes['2026'].regiones['16'].pct), 'de los egresados de Ñuble admitidos en 2026 estudia en el Biobío'],
    [pct(m.cortes['2024'].regiones['16'].pct), 'de quienes dejaron una comuna de Ñuble (2019–2024) se fue al Biobío'],
    [pct(t.cortes['2024'].regiones['16'].pct), 'de los ocupados de Ñuble trabaja en el Biobío (Censo 2024)'],
  ];
  $('#facts').innerHTML = f.map(([b, s]) => `<div class="fact"><b>${b}</b><small>${s}</small></div>`).join('');
}

function nav(v) {
  document.querySelectorAll('.view').forEach(x => x.classList.remove('on'));
  document.querySelectorAll('#navbtns .vbtn').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  history.replaceState(null, '', v === 'portada' ? location.pathname : '#' + v);
  if (v === 'portada') { $('#portada').classList.add('on'); return; }
  if (v === 'panorama') { $('#v-panorama').classList.add('on'); panorama(); }
  else if (v === 'vinculos') { $('#v-vinculos').classList.add('on'); vinculos(); }
  else if (v === 'metodo') { $('#v-metodo').classList.add('on'); metodo(); }
  else { $('#v-modulo').classList.add('on'); modulo(v); }
  window.scrollTo(0, 0);
}

function cabeza(id) {
  const m = E.modulos.find(x => x.id === id);
  return `<div class="vhead"><h2>${m.nombre}</h2><p class="pregunta">${m.pregunta}</p></div>`;
}

function fichas(id, filtro = () => true) {
  const m = E.modulos.find(x => x.id === id);
  return `<div class="grid g4">${m.indicadores.filter(filtro).map(i => `
    <div class="icard"><div class="top"><div><span class="id">${i.id}</span><br><b>${i.nombre}</b></div>
      <span class="badge ${i.estado}">${ESTADO[i.estado]}</span></div>
      ${i.nota ? `<p>${i.nota}</p>` : ''}${i.fuente ? `<p>Fuente: ${i.fuente}</p>` : ''}
      <div class="tags"><span class="tag">${VISTA[i.vista]}</span>${i.antes_despues ? '<span class="tag">antes / después de 2018</span>' : ''}</div>
    </div>`).join('')}</div>`;
}

/* ---------- Panorama: las cuatro relaciones en una vara común ---------- */
function panorama() {
  if (!$('#v-panorama').classList.contains('on')) return;
  const filas = VIN.relaciones.flatMap(r => Object.keys(r.cortes).sort().map(c => ({r, c, g: r.cortes[c].regiones})));
  const max = Math.max(...filas.map(f => Math.max(f.g['16'].pct, f.g['08'].pct)));
  const W = 640, row = 34, lab = 190, H = filas.length * row + 30, sx = v => lab + (W - lab - 70) * v / max;
  const c08 = cssv('--r08'), c16 = cssv('--r16'), ink = cssv('--ink'), mute = cssv('--mute');
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Vínculo entre regiones por relación">
    ${filas.map((f, i) => { const y = 20 + i * row; return `
      <text x="0" y="${y + 13}" fill="${ink}" font-size="13">${f.r.nombre} <tspan fill="${mute}">${f.c}</tspan></text>
      <rect x="${lab}" y="${y}" width="${sx(f.g['16'].pct) - lab}" height="11" rx="3" fill="${c16}"/>
      <text x="${sx(f.g['16'].pct) + 5}" y="${y + 10}" fill="${ink}" font-size="11.5" font-family="IBM Plex Mono">${pct(f.g['16'].pct)}</text>
      <rect x="${lab}" y="${y + 13}" width="${Math.max(1, sx(f.g['08'].pct) - lab)}" height="11" rx="3" fill="${c08}"/>
      <text x="${sx(f.g['08'].pct) + 5}" y="${y + 23}" fill="${ink}" font-size="11.5" font-family="IBM Plex Mono">${pct(f.g['08'].pct)}</text>`; }).join('')}
  </svg>`;
  $('#panorama').innerHTML = cabeza('panorama') + `
    <div class="grid g4" style="margin-bottom:14px">${['trabajo', 'escolar', 'universidad', 'migracion'].map(id => {
      const r = rel(id), c = ultimo(r), g = r.cortes[c].regiones;
      return `<div class="kpi r16"><div class="lab">${r.nombre} · ${c} · Ñuble → Biobío</div><div class="val">${pct(g['16'].pct)}</div>
        <div class="sub">${fmt(g['16'].hacia_otra)} personas · al revés ${pct(g['08'].pct)}</div></div>`; }).join('')}</div>
    <div class="grid g2">
      <div class="card"><h3>Cuánto de cada región se vincula con la otra</h3>
        <p class="help"><span style="color:var(--r16)">■</span> Ñuble hacia el Biobío · <span style="color:var(--r08)">■</span> Biobío hacia Ñuble.
        Cada relación tiene su universo (ver Método): no se suman entre sí.</p>${svg}
        <div class="figfoot">Trabajo: Censo 2024. Escuela: Mineduc 2017 y 2025. Universidad: admisión 2026. Migración: Censos 2017 (2012→2017) y 2024 (2019→2024).</div></div>
      <div class="card"><h3>Lectura preliminar</h3>
        <p class="help">Para discutir con el equipo; no es todavía conclusión del estudio.</p>
        <ul style="margin:0;padding-left:18px;font-size:14px">
          <li>La vida diaria (trabajo y escuela) casi no cruza el límite: 1–2 % en ambos sentidos.</li>
          <li>La universidad sí: Ñuble depende de Concepción y la relación es asimétrica.</li>
          <li>La migración hacia el Biobío se mantiene en ~18 % de quienes dejan una comuna de Ñuble, pero el saldo neto
              se invirtió a favor de Ñuble entre 2012–2017 y 2019–2024.</li>
          <li>Lo que cae después de 2018 es la escuela de Ñuble en el Biobío (de 1,5 % a 1,1 %).</li>
        </ul></div>
    </div>
    <h3 style="margin:26px 0 10px">Indicadores del módulo</h3>${fichas('panorama')}`;
}

/* ---------- Vínculos: mapa de flujos por relación ---------- */
let MAPA, CAPA, LINEAS, BASE, SEL = {rel: 'universidad', corte: null, sentido: '16', foco: null};

function vinculos() {
  const r = rel(SEL.rel); SEL.corte = SEL.corte && r.cortes[SEL.corte] ? SEL.corte : ultimo(r);
  $('#vinculos').innerHTML = cabeza('vinculos') + `
    <div class="ctrls">
      <div class="seg" id="sRel">${VIN.relaciones.map(x => `<button data-k="${x.id}" class="${x.id === SEL.rel ? 'on' : ''}">${x.nombre}</button>`).join('')}</div>
      <div class="seg" id="sCorte">${Object.keys(r.cortes).sort().map(c => `<button data-k="${c}" class="${c === SEL.corte ? 'on' : ''}">${c}</button>`).join('')}</div>
      <div class="seg" id="sSent"><button data-k="16" class="${SEL.sentido === '16' ? 'on' : ''}">Ñuble → Biobío</button><button data-k="08" class="${SEL.sentido === '08' ? 'on' : ''}">Biobío → Ñuble</button></div>
    </div>
    <div class="grid g4" id="vkpi" style="margin-bottom:14px"></div>
    <div class="grid g2">
      <div class="card"><h3 id="mtit"></h3><p class="help">Color: % del universo de cada comuna que se vincula con la otra región. Líneas: pares con 5 o más personas. Clic en una comuna para ver sus destinos.</p>
        <div id="map" class="map"></div><div class="figfoot" id="mfoot"></div></div>
      <div class="card"><h3 id="ttit">Principales pares entre regiones</h3><p class="help" id="tdef"></p><div id="tabla"></div></div>
    </div>
    <h3 style="margin:26px 0 10px">Indicadores del módulo</h3>${fichas('vinculos')}`;
  const clic = (id, k) => $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; SEL[k] = b.dataset.k; if (k === 'rel') SEL.corte = null; SEL.foco = null; vinculos(); };
  clic('#sRel', 'rel'); clic('#sCorte', 'corte'); clic('#sSent', 'sentido');
  MAPA && MAPA.remove(); MAPA = L.map('map', {zoomControl: true, attributionControl: true}).setView([-37.0, -72.4], 8);
  base(); dibujaMapa();
}

function base() {
  BASE && MAPA.removeLayer(BASE);
  const dark = document.documentElement.dataset.theme === 'dark';
  BASE = L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${dark ? 'Dark' : 'Light'}_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    {maxZoom: 16, attribution: 'Base: Esri · Comunas: INE'}).addTo(MAPA);
}

const RAMPA = ['#fff5eb', '#fdd0a2', '#fd8d3c', '#d94801', '#7f2704'];
const cortes = [1, 5, 15, 40];
const colorDe = v => v == null ? 'transparent' : RAMPA[cortes.filter(c => v >= c).length];

function dibujaMapa() {
  const r = rel(SEL.rel), d = r.cortes[SEL.corte], s = SEL.sentido, otra = s === '16' ? '08' : '16';
  CAPA && MAPA.removeLayer(CAPA); LINEAS && MAPA.removeLayer(LINEAS);
  CAPA = L.geoJSON(GEO, {
    style: f => { const reg = f.properties.region, c = d.comunas[f.properties.cut];
      return {color: cssv(reg === '08' ? '--r08' : '--r16'), weight: f.properties.cut === SEL.foco ? 3 : 0.8,
        fillColor: reg === s ? colorDe(c && c.pct) : cssv('--line'), fillOpacity: reg === s ? 0.78 : 0.35}; },
    onEachFeature: (f, l) => { const c = d.comunas[f.properties.cut];
      l.bindTooltip(`<b>${f.properties.nombre}</b><br>${c ? `${pct(c.pct)} · ${fmt(c.hacia_otra)} de ${fmt(c.universo)}` : 's/d'}`, {sticky: true});
      l.on('click', () => { SEL.foco = SEL.foco === f.properties.cut ? null : f.properties.cut; dibujaMapa(); }); }
  }).addTo(MAPA);
  const pares = d.pares.filter(p => p[0].slice(0, 2) === s && (!SEL.foco || p[0] === SEL.foco || p[1] === SEL.foco));
  const mx = Math.max(1, ...pares.map(p => p[2]));
  LINEAS = L.layerGroup(pares.filter(p => CEN[p[0]] && CEN[p[1]]).map(p =>
    L.polyline([CEN[p[0]], CEN[p[1]]], {color: cssv(s === '16' ? '--r16' : '--r08'), weight: 1 + 9 * Math.sqrt(p[2] / mx), opacity: .65})
      .bindTooltip(`${NOM[p[0]]} → ${NOM[p[1]]}: <b>${fmt(p[2])}</b>`))).addTo(MAPA);
  const g = d.regiones[s];
  $('#mtit').textContent = `${r.nombre} ${SEL.corte} · ${REG[s]} → ${REG[otra]}${SEL.foco ? ' · ' + NOM[SEL.foco] : ''}`;
  $('#mfoot').textContent = `Fuente: ${r.fuente}. Pares con menos de 5 personas no publicados: ${fmt(d.suprimidos.pares)} (suman ${fmt(d.suprimidos.personas)} personas, incluidas en los totales).`;
  $('#tdef').textContent = r.definicion;
  $('#vkpi').innerHTML = ['16', '08'].map(x => { const q = d.regiones[x];
    return `<div class="kpi r${x}"><div class="lab">${REG[x]} → ${REG[x === '16' ? '08' : '16']}</div><div class="val">${pct(q.pct)}</div><div class="sub">${fmt(q.hacia_otra)} de ${fmt(q.universo)}</div></div>`; }).join('')
    + `<div class="kpi"><div class="lab">Asimetría (Ñuble ÷ Biobío, en %)</div><div class="val">${(d.regiones['16'].pct / d.regiones['08'].pct).toLocaleString('es-CL', {maximumFractionDigits: 1})}×</div><div class="sub">cuántas veces más depende Ñuble</div></div>`
    + (SEL.rel === 'migracion' ? `<div class="kpi"><div class="lab">Saldo neto para Ñuble</div><div class="val">${fmt(d.regiones['08'].hacia_otra - d.regiones['16'].hacia_otra)}</div><div class="sub">llegan desde el Biobío menos salen hacia él</div></div>`
      : `<div class="kpi"><div class="lab">Diferencia en personas</div><div class="val">${fmt(d.regiones['16'].hacia_otra - d.regiones['08'].hacia_otra)}</div><div class="sub">de Ñuble al Biobío menos del Biobío a Ñuble</div></div>`);
  const top = pares.slice(0, 18), m2 = Math.max(1, ...top.map(p => p[2]));
  $('#tabla').innerHTML = `<table class="t"><tr><th>Origen</th><th>Destino</th><th class="n">Personas</th><th></th></tr>${top.map(p => `
    <tr><td>${NOM[p[0]] || p[0]}</td><td>${NOM[p[1]] || p[1]}</td><td class="n">${fmt(p[2])}</td>
    <td style="width:30%"><span class="bar" style="width:${100 * p[2] / m2}%;background:var(--r${s})"></span></td></tr>`).join('')}</table>`;
}

/* ---------- Módulos en construcción: se muestra su arquitectura ---------- */
function modulo(id) {
  const m = E.modulos.find(x => x.id === id);
  const n = k => m.indicadores.filter(i => i.estado === k).length;
  $('#modulo').innerHTML = cabeza(id) + `
    <div class="card" style="margin-bottom:16px"><b>Módulo en construcción.</b>
      <span class="help"> ${m.indicadores.length} indicadores: ${n('base')} medidos, ${n('hub')} disponibles en el hub, ${n('nueva')} que requieren fuente nueva${n('no') ? `, ${n('no')} sin dato` : ''}.</span></div>
    ${fichas(id)}`;
}

/* ---------- Método ---------- */
function metodo() {
  $('#metodo').innerHTML = cabeza('metodo') + `
    <div class="card" style="margin-bottom:16px"><h3>Definición de cada relación</h3>
      <table class="t"><tr><th>Relación</th><th>Corte</th><th>Definición</th><th>Fuente</th></tr>
      ${VIN.relaciones.map(r => `<tr><td><b>${r.nombre}</b></td><td>${Object.keys(r.cortes).sort().join(', ')}</td><td>${r.definicion}</td><td>${r.fuente}</td></tr>`).join('')}</table>
      <div class="figfoot">Privacidad: sólo agregados por comuna. Los pares con menos de ${VIN.min_celda} personas no se publican; se cuentan en los totales. Los códigos de comuna anteriores a Ñuble (084xx) se recodifican a 16xxx.</div></div>
    <h3 style="margin:10px 0 10px">Estado de la arquitectura completa</h3>
    ${E.modulos.filter(m => m.id !== 'metodo').map(m => `<h4 style="margin:18px 0 8px">${m.nombre}</h4>${fichas(m.id)}`).join('')}`;
}
