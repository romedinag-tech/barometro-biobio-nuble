/* Portal Barómetro Biobío–Ñuble · esqueleto v1.
   Datos: data/estructura.json (arquitectura), data/vinculos.json y data/comunas.geojson (hechos por motor/construye_datos.py).
   Sólo agregados; los pares con menos de 5 personas no vienen en los datos. */
const V = 46;
const $ = s => document.querySelector(s);
const fmt = n => n == null ? 's/d' : n.toLocaleString('es-CL');
const pct = n => n == null ? 's/d' : n.toLocaleString('es-CL', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %';
const REG = {'08': 'Biobío', '16': 'Ñuble'};
const ESTADO = {base: 'medido', pendiente: 'en proceso', hub: 'pedido al hub', nueva: 'falta fuente', no: 'descartado'};
const VISTA = {kpi: 'cifra', mapa: 'mapa', flujos: 'flujos', serie: 'serie', matriz: 'matriz', ranking: 'ranking', tabla: 'tabla'};
const cssv = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
/* celular: los gráficos se dibujan con un ancho de diseño menor para que el texto quede legible al escalar */
const MOVIL = () => innerWidth < 640;
const ANCHO = w => MOVIL() ? Math.min(w, 380) : w;
let E, VIN, GEO, IND, NOM = {}, CEN = {};
/* {clave} → cifra calculada desde los datos (construye_indicadores.py → _cifras). Nunca cifras escritas a mano. */
const T = s => s == null ? '' : String(s).replace(/\{([A-Za-z0-9_]+)\}/g, (m, k) => (IND._cifras && IND._cifras[k]) || m);

async function carga(f) { const r = await fetch(`data/${f}?v=${V}`); if (!r.ok) throw new Error(f); return r.json(); }

(async function init() {
  [E, VIN, GEO, IND] = await Promise.all([carga('estructura.json'), carga('vinculos.json'), carga('comunas.geojson'), carga('indicadores.json')]);
  GEO.features.forEach(f => { NOM[f.properties.cut] = f.properties.nombre; CEN[f.properties.cut] = [f.properties.lat, f.properties.lon]; });
  $('#ver').textContent = `datos al ${VIN.generado}`;
  // Navegación desde la arquitectura
  $('#navbtns').innerHTML = E.modulos.map(m => `<button class="vbtn" data-v="${m.id}" title="Ir a ${m.titulo}"><span class="nico" aria-hidden="true">${ICO_CAP[m.id] || ''}</span>${m.nombre}</button>`).join('');
  $('#navbtns').onclick = e => { const b = e.target.closest('[data-v]'); if (b) nav(b.dataset.v); };
  $('#pcards').innerHTML = E.modulos.filter(m => m.id !== 'metodo').map(m => `<a class="pcard" href="#${m.id}" role="link"><span class="pico" aria-hidden="true">${ICO_CAP[m.id] || ''}</span><b>${m.nombre}</b><small>${T(m.titulo)}</small><span class="ver">Ver capítulo →</span></a>`).join('');
  portadaFacts();
  portadaFotos();
  $('#tema').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark';
    localStorage.setItem('bbn-tema', d.dataset.theme); nav(location.hash.slice(1) || 'portada'); };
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
  $('#facts').innerHTML = E.relato.portada.map(x => `<div class="fact"><b>${T(x.cifra)}</b><small>${T(x.texto)}</small></div>`).join('');
}

function nav(v) {
  document.querySelectorAll('.view').forEach(x => x.classList.remove('on'));
  document.querySelectorAll('#navbtns .vbtn').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  history.replaceState(null, '', v === 'portada' ? location.pathname : '#' + v);
  const act = document.querySelector('#navbtns .vbtn.on'); if (act) act.scrollIntoView({inline: 'center', block: 'nearest'});
  fondoCapitulo(v);
  if (v === 'portada') { $('#portada').classList.add('on'); return; }
  if (v === 'panorama') { $('#v-panorama').classList.add('on'); panorama(); }
  else if (v === 'metodo') { $('#v-metodo').classList.add('on'); metodo(); }
  else if (E.modulos.some(m => m.id === v)) { $('#v-modulo').classList.add('on'); capitulo(v); }
  else { nav('portada'); return; }
  window.scrollTo(0, 0);
}

function cabeza(id) {
  const m = E.modulos.find(x => x.id === id), num = m.capitulo;   // número del capítulo en el documento (ESTRUCTURA.md)
  return `<div class="vhead">${num ? `<div class="capnum">Capítulo ${num}</div>` : ''}<h2>${T(m.titulo || m.nombre)}</h2><p class="pregunta">${m.pregunta}</p></div>`;
}
const capRot = id => { const m = E.modulos.find(x => x.id === id);
  return m.capitulo ? `Capítulo ${m.capitulo} · ${m.nombre}` : m.nombre; };

function fichas(id, filtro = () => true) {
  const m = E.modulos.find(x => x.id === id);
  return `<div class="grid g4">${m.indicadores.filter(filtro).map(i => `
    <div class="icard"><div class="top"><div><span class="id">${i.id}</span><br><b>${i.nombre}</b></div>
      <span class="badge ${i.estado}">${ESTADO[i.estado]}</span></div>
      ${i.nota ? `<p>${T(i.nota)}</p>` : ''}${i.fuente ? `<p>Fuente: ${i.fuente}</p>` : ''}
      <div class="tags"><span class="tag">${VISTA[i.vista]}</span>${i.antes_despues ? '<span class="tag">antes / después de 2018</span>' : ''}</div>
    </div>`).join('')}</div>`;
}

/* ---------- Resumen: la tesis y las conclusiones, en el orden del relato ---------- */
function panorama() {
  const R = E.relato;
  $('#panorama').innerHTML = cabeza('panorama') + `
    <div class="grid g2 tesis">
      <div class="card"><div class="lab">Hipótesis de partida</div><p>${T(R.hipotesis)}</p></div>
      <div class="card resp"><div class="lab">Lo que dicen los datos</div><p>${T(R.respuesta)}</p></div>
    </div>
    ${R.actos.map((a, i) => `<h3 class="acto"><span>${['I', 'II', 'III', 'IV'][i]}</span>${a.titulo}</h3>
      <div class="grid g3">${a.conclusiones.map(c => `<div class="concl" onclick="nav('${c.ir}')">
        <div class="cifra">${T(c.cifra)}</div><b>${T(c.titular)}</b><p>${T(c.texto)}</p>
        <span class="ir">${capRot(c.ir)} →</span></div>`).join('')}</div>`).join('')}
    <h3 class="acto"><span>?</span>Lo que todavía no sabemos</h3>
    <div class="card"><ul class="pend">${R.pendientes.map(p => `<li>${T(p)}</li>`).join('')}</ul>
      <div class="figfoot">Cada cifra de esta página se calcula desde los datos publicados; el método y las fuentes de cada indicador están en Método.</div></div>`;
}

/* P1: las cuatro relaciones, Ñuble → Biobío */
function p1HTML() {
  return `<div class="grid g4">${['trabajo', 'escolar', 'universidad', 'migracion'].map(id => {
    const r = rel(id), c = ultimo(r), g = r.cortes[c].regiones;
    return `<div class="kpi r16"><div class="lab">${conIco(r.nombre)} · ${c} · Ñuble → Biobío</div><div class="val">${pct(g['16'].pct)}</div>
      <div class="sub">${fmt(g['16'].hacia_otra)} personas · al revés ${pct(g['08'].pct)}</div></div>`; }).join('')}</div>`;
}
/* P1BAR: las relaciones en una vara común */
function p1barHTML() {
  const filas = VIN.relaciones.flatMap(r => Object.keys(r.cortes).sort().map(c => ({r, c, g: r.cortes[c].regiones})));
  // escala logarítmica (revisión geovisual M7): la universidad (37 %) ya no aplasta a trabajo y escuela (0,6–1,9 %)
  const W = ANCHO(640), row = 34, lab = MOVIL() ? 118 : 190, H = filas.length * row + 44, L0 = -1, L1 = 2;
  const sx = v => lab + (W - lab - 70) * (Math.log10(Math.max(v, 0.1)) - L0) / (L1 - L0);
  const c08 = cssv('--r08'), c16 = cssv('--r16'), ink = cssv('--ink'), mute = cssv('--mute');
  return `<div class="card"><h3>Cuánto de cada región se vincula con la otra</h3>
    <p class="help"><span style="color:var(--r16)">■</span> Ñuble hacia el Biobío · <span style="color:var(--r08)">■</span> Biobío hacia Ñuble.
    Cada relación tiene su universo (ver Método): no se suman entre sí. Escala logarítmica: cada marca es diez veces la anterior.</p>
    <svg class="graf" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Vínculo entre regiones por relación">
    ${[0.1, 1, 10, 100].map(t => `<line x1="${sx(t)}" x2="${sx(t)}" y1="12" y2="${H - 22}" stroke="${cssv('--line')}"/><text x="${sx(t)}" y="${H - 8}" text-anchor="middle" fill="${mute}" font-size="10.5" font-family="IBM Plex Mono">${t.toLocaleString('es-CL')} %</text>`).join('')}
    ${filas.map((f, i) => { const y = 20 + i * row; return `
      <text x="0" y="${y + 13}" fill="${ink}" font-size="13">${f.r.nombre} <tspan fill="${mute}">${f.c}</tspan></text>
      <rect x="${lab}" y="${y}" width="${sx(f.g['16'].pct) - lab}" height="11" rx="3" fill="${c16}"/>
      <text x="${sx(f.g['16'].pct) + 5}" y="${y + 10}" fill="${ink}" font-size="11.5" font-family="IBM Plex Mono">${pct(f.g['16'].pct)}</text>
      <rect x="${lab}" y="${y + 13}" width="${Math.max(1, sx(f.g['08'].pct) - lab)}" height="11" rx="3" fill="${c08}"/>
      <text x="${sx(f.g['08'].pct) + 5}" y="${y + 23}" fill="${ink}" font-size="11.5" font-family="IBM Plex Mono">${pct(f.g['08'].pct)}</text>`; }).join('')}
    </svg><div class="figfoot">Trabajo: Censo 2024. Escuela: Mineduc 2017 y 2025. Universidad: admisión 2026. Migración: Censos 2017 (2012→2017) y 2024 (2019→2024).</div></div>`;
}
/* REL:<relación>: tarjetas de una relación en su último corte */
function relHTML(id) {
  const r = rel(id), c = ultimo(r), d = r.cortes[c].regiones;
  return `<div class="card"><h3>${conIco(r.nombre)} · ${c}</h3><p class="help">${r.definicion}</p>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${['16', '08'].map(x => `<div class="kpi r${x}">
      <div class="lab">${REG[x]} → ${REG[x === '16' ? '08' : '16']}</div><div class="val">${pct(d[x].pct)}</div>
      <div class="sub">${fmt(d[x].hacia_otra)} de ${fmt(d[x].universo)}</div></div>`).join('')}
      <div class="kpi"><div class="lab">Asimetría</div><div class="val">${(d['16'].pct / d['08'].pct).toLocaleString('es-CL', {maximumFractionDigits: 1})}×</div>
      <div class="sub">cuántas veces más depende Ñuble</div></div></div>
    <div class="figfoot">Fuente: ${r.fuente}.</div></div>`;
}

/* P2: las relaciones medidas igual antes y después (escuela y migración), dumbbell por sentido */
function antesDespues() {
  const filas = [];
  ['escolar', 'migracion'].forEach(id => { const r = rel(id), c = Object.keys(r.cortes).sort();
    ['16', '08'].forEach(s => filas.push({lab: `${r.nombre} · ${REG[s]} → ${REG[s === '16' ? '08' : '16']}`, s,
      a: r.cortes[c[0]].regiones[s].pct, d: r.cortes[c[c.length - 1]].regiones[s].pct, ca: c[0], cd: c[c.length - 1]})); });
  const max = Math.max(...filas.map(f => Math.max(f.a, f.d))) * 1.1, W = ANCHO(620), lab = MOVIL() ? 150 : 210, row = 40;
  const sx = v => lab + (W - lab - (MOVIL() ? 112 : 80)) * v / max, ink = cssv('--ink'), mute = cssv('--mute');
  const svg = `<svg class="graf" viewBox="0 0 ${W} ${filas.length * row + 26}" width="100%" role="img" aria-label="Antes y después">
    ${filas.map((f, i) => { const y = 24 + i * row, col = cssv('--r' + f.s); return `
      <text x="0" y="${y + 4}" fill="${ink}" font-size="12.5">${f.lab}</text>
      <line x1="${sx(f.a)}" x2="${sx(f.d)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="3" opacity=".5"/>
      <circle cx="${sx(f.a)}" cy="${y}" r="5" fill="${cssv('--card')}" stroke="${col}" stroke-width="2"><title>${f.ca}: ${pct(f.a)}</title></circle>
      <circle cx="${sx(f.d)}" cy="${y}" r="5.5" fill="${col}"><title>${f.cd}: ${pct(f.d)}</title></circle>
      <text x="${Math.max(sx(f.a), sx(f.d)) + 9}" y="${y + 4}" fill="${mute}" font-size="11" font-family="IBM Plex Mono">${pct(f.a)} → ${pct(f.d)}</text>`; }).join('')}
  </svg>`;
  return `<div class="card"><h3>Vínculo con la otra región, antes y después</h3>
    <p class="help">○ antes (escuela 2017; migración 2012–2017) · ● después (escuela 2025; migración 2019–2024).</p>${svg}
    <div class="figfoot">Mineduc; INE, censos 2017 y 2024. Mismas definiciones que Vínculos.</div></div>`;
}

/* ---------- Vistas de datos genéricas (data/indicadores.json, hecho por motor/construye_indicadores.py) ---------- */
/* colores: regiones y totales fijos; cualquier otra serie (productos, medidas) toma un color de una paleta estable por clave */
const PAL_EXTRA = ['#e0a33a', '#5fb98a', '#9b7fd6', '#d9663f', '#3ea3c4', '#c4588f', '#8a9a3a'];
const COL = k => ({'08': cssv('--r08'), '16': cssv('--r16'), BB: cssv('--acc'), CL: cssv('--mute')})[k]
  || PAL_EXTRA[[...String(k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % PAL_EXTRA.length];
function f(v, t) {
  if (v == null || Number.isNaN(v)) return 's/d';
  const o = d => ({minimumFractionDigits: d, maximumFractionDigits: d});
  switch (t) {
    case 'pct': return v.toLocaleString('es-CL', o(1)) + ' %';
    case 'pct_signo': return (v > 0 ? '+' : '') + v.toLocaleString('es-CL', o(1)) + ' %';
    case 'num_signo': return (v > 0 ? '+' : '') + Math.round(v).toLocaleString('es-CL');
    case 'dec1': return v.toLocaleString('es-CL', o(1));
    case 'dec2': return v.toLocaleString('es-CL', o(2));
    default: return Math.round(v).toLocaleString('es-CL');
  }
}

/* Íconos de lectura rápida: por palabra clave del rótulo (rubros CIIU, actividades del Banco Central, relaciones e
   indicadores). El primero que calza gana, así que lo específico va antes que lo general. */
const ICONOS = [
  [/agric|agropecuar|silvic|ganad|viñ|cosecha/i, '🌾'], [/pesca|acuicult/i, '🐟'], [/miner|cantera/i, '⛏️'],
  [/industria|manufact|celulosa/i, '🏭'], [/electric|gas, vapor|generaci[oó]n el/i, '⚡'], [/agua|desecho|evacuaci/i, '💧'],
  [/permiso|construcci|edificaci|superficie autorizada/i, '🏗️'], [/comercio|supermerc|ventas/i, '🛒'],
  [/transporte|almacenam|peaje|vehic|autopista/i, '🚚'], [/alojamiento|restaurant|hotel|turis|pernocta|EMAT/i, '🛏️'],
  [/informaci[oó]n y comunic|telecom/i, '📡'], [/financ|seguros|banc/i, '🏦'], [/inmobiliar|vivienda|hogares|hogar /i, '🏠'],
  [/profesional|cient[ií]fic|t[eé]cnic/i, '🔬'], [/administrativ|de apoyo/i, '📋'], [/administraci[oó]n p[uú]blica|defensa|gobierno regional|GORE/i, '🏛️'],
  [/universidad|educaci[oó]n superior|PAES|admisi[oó]n|matricul/i, '🎓'], [/enseñanza|escuela|escolar|colegio/i, '🏫'],
  [/salud|hospital|atenci[oó]n de la salud|egreso/i, '🏥'], [/art[ií]stic|entretenim|recreativ/i, '🎭'],
  [/servicios personales|otras actividades de servicio/i, '🧑‍🤝‍🧑'], [/migraci|residencia|saldo migrat/i, '🧳'],
  [/trabajo|ocupad|ocupaci[oó]n|empleo|desocupa|trabajadores/i, '💼'], [/empresa/i, '🏢'],
  [/export/i, '🚢'], [/consumo/i, '🛍️'], [/inversi[oó]n|FBCF|FNDR|aprobado|presupuest|ejecut|devengad|contrafactual|\$/i, '💰'],
  [/PIB|producto|crecimiento|diversific|especializ/i, '📈'], [/poblaci[oó]n|habitantes|censo/i, '👥'],
];
const ICO_CAP = {panorama: '📋', territorio: '👥', economia: '🏭', vinculos: '🔗', coberturas: '🎓', inversion: '💰', metodo: '🧭'};
const ico = s => { const t = String(s || ''); const m = ICONOS.find(([r]) => r.test(t)); return m ? m[1] : ''; };
const conIco = s => { const i = ico(s); return i ? `<span class="ico" aria-hidden="true">${i}</span>${s}` : s; };
let PEND = [];
function vistasModulo(modId, soloIds) {
  const m = E.modulos.find(x => x.id === modId);
  const ids = m.indicadores.map(i => i.id).filter(id => IND[id] && (!soloIds || soloIds.includes(id)) && id !== 'P3');
  if (!ids.length) return '';
  return `<div class="grid g2" style="margin-bottom:8px">${ids.flatMap(id => IND[id].map((v, k) => vistaHTML(id, v, k))).join('')}</div>`;
}
function vistaHTML(id, v, k) {
  const ficha = E.modulos.flatMap(m => m.indicadores).find(i => i.id === id);
  const tit = v.titulo || ficha.nombre, dom = `v_${id}_${k}`;
  let cuerpo = '';
  if (v.tipo === 'serie') cuerpo = serieSVG(v);
  else if (v.tipo === 'ranking') cuerpo = rankingHTML(v);
  else if (v.tipo === 'kpi') cuerpo = kpiHTML(v);
  else if (v.tipo === 'barras_comunas') cuerpo = barrasComunasHTML(v, dom);
  else if (v.tipo === 'ic') cuerpo = icSVG(v);
  else if (v.tipo === 'bump') cuerpo = `<div class="desliza">${bumpSVG(v)}</div>`;
  else if (v.tipo === 'carrera') cuerpo = carreraHTML(v, dom);
  else if (v.tipo === 'mapa') { const cs = Object.keys(v.cortes);
    cuerpo = `${cs.length > 1 ? `<div class="seg" data-mapa="${dom}" style="margin-bottom:8px">${cs.map((c, i) => `<button data-k="${c}" class="${i === cs.length - 1 ? 'on' : ''}">${c}</button>`).join('')}</div>` : ''}
      <div id="${dom}" class="map" style="height:420px"></div>`;
    PEND.push({dom, v, corte: cs[cs.length - 1]}); }
  return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px"><h3>${conIco(tit)}</h3><span class="mono" style="color:var(--mute);font-size:11px">${id}</span></div>
    <p class="help">${v.unidad ? 'Unidad: ' + v.unidad : ''}</p>${cuerpo}
    <div class="figfoot">${v.fuente || ''}${v.nota ? '. ' + T(v.nota) : ''}</div></div>`;
}
/* Barras por comuna (I3.2): las 54 comunas en X —Biobío y luego Ñuble, cada una en orden alfabético— con dos barras,
   antes y después de 2018. Rótulos verticales. Se cambia entre promedio anual (millones de $ 2025) y por habitante. */
const BC_MET = {};
function barrasComunasSVG(v, met) {
  const C = v.comunas, P = v.periodos, k = met === 'hab' ? 1 : 0, n = C.length;
  const L = 64, R = 12, T = 30, B = 118, paso = 19, W = L + R + n * paso, H = 430;
  const vals = C.flatMap(c => P.map(p => (c[p] || [0, 0])[k])), max = Math.max(...vals) || 1;
  const e10 = 10 ** Math.floor(Math.log10(max / 4));   // escala ajustada: el menor tope entre 4, 5 o 6 marcas redondas
  const [st, nt] = [1, 2, 2.5, 5, 10].flatMap(q => [4, 5, 6].map(m => [q * e10, m])).filter(([q, m]) => q * m >= max).sort((x, y) => x[0] * x[1] - y[0] * y[1])[0], y1 = st * nt;
  const sy = y => T + (H - T - B) * (1 - y / y1), ink = cssv('--ink'), mute = cssv('--mute'), line = cssv('--line');
  const colP = ['#9aa5b1', null], colD = reg => cssv(reg === '08' ? '--r08' : '--r16'), bw = 7.5;
  const fmtV = x => k ? Math.round(x).toLocaleString('es-CL') + ' $/hab' : x.toLocaleString('es-CL', {maximumFractionDigits: 0}) + ' millones $';
  const i16 = C.findIndex(c => c.reg === '16'), xS = L + i16 * paso;
  let g = `<rect x="${L}" y="${T - 22}" width="${i16 * paso}" height="${H - T - B + 22}" fill="${cssv('--r08')}" opacity=".07"/>
    <rect x="${xS}" y="${T - 22}" width="${(n - i16) * paso}" height="${H - T - B + 22}" fill="${cssv('--r16')}" opacity=".07"/>
    <text x="${L + 6}" y="${T - 8}" fill="${cssv('--r08')}" font-size="12.5" font-weight="600">Región del Biobío (${i16} comunas)</text>
    <text x="${xS + 6}" y="${T - 8}" fill="${cssv('--r16')}" font-size="12.5" font-weight="600">Región de Ñuble (${n - i16} comunas)</text>`;
  [...Array(nt + 1).keys()].forEach(j => { const y = j * st; g += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}" stroke="${line}"/>
    <text x="${L - 6}" y="${sy(y) + 4}" text-anchor="end" fill="${mute}" font-size="10.5" font-family="IBM Plex Mono">${Math.round(y).toLocaleString('es-CL')}</text>`; });
  C.forEach((c, i) => { const x0 = L + i * paso + (paso - 2 * bw) / 2;
    P.forEach((p, j) => { const val = (c[p] || [0, 0])[k], y = sy(val);
      g += `<rect x="${x0 + j * bw}" y="${y}" width="${bw - 1}" height="${Math.max(0, sy(0) - y)}" fill="${j ? colD(c.reg) : colP[0]}"><title>${c.nombre} · ${p}: ${fmtV(val)}</title></rect>`; });
    const xl = L + i * paso + paso / 2 + 4;
    g += `<text transform="translate(${xl},${sy(0) + 8}) rotate(-90)" text-anchor="end" fill="${ink}" font-size="11">${c.nombre}</text>`; });
  g += `<line x1="${xS}" x2="${xS}" y1="${T - 22}" y2="${H - 6}" stroke="${mute}" stroke-dasharray="4 3"/>`;
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${v.titulo}" style="max-width:none">${g}</svg>
    <div class="help" style="margin-top:4px"><span style="color:${colP[0]}">■</span> ${P[0]} (CORE Biobío para ambas regiones) · <span style="color:${cssv('--r08')}">■</span><span style="color:${cssv('--r16')}">■</span> ${P[1]} (cada CORE, en el color de su región)</div>`;
}
function barrasComunasHTML(v, dom) {
  BC_MET[dom] = BC_MET[dom] || 'hab';
  setTimeout(() => { const seg = document.querySelector(`[data-bc="${dom}"]`); if (!seg) return;
    seg.onclick = e => { const b = e.target.closest('button'); if (!b) return; BC_MET[dom] = b.dataset.k;
      seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      document.getElementById(dom).innerHTML = barrasComunasSVG(v, BC_MET[dom]); }; }, 0);
  return `<div class="seg" data-bc="${dom}" style="margin-bottom:8px"><button data-k="hab" class="${BC_MET[dom] === 'hab' ? 'on' : ''}">Pesos por habitante al año</button><button data-k="mill" class="${BC_MET[dom] === 'mill' ? 'on' : ''}">Millones de $ por año</button></div>
    <div id="${dom}" class="desliza">${barrasComunasSVG(v, BC_MET[dom])}</div>${MOVIL() ? '<p class="help">Deslice el gráfico hacia el lado para ver todas las comunas.</p>' : ''}`;
}
/* Puntos con intervalo de 95 % y referencia (revisión geovisual M6): cada fila, su estimación y su incertidumbre */
function icSVG(v) {
  const W = ANCHO(640), LAB = MOVIL() ? 150 : 270, R = 48, row = 30, T = 26, H = T + v.items.length * row + 26, NC = MOVIL() ? 22 : 42;
  const hi = Math.max(v.ref || 0, ...v.items.map(x => x[3] ?? x[1])) * 1.08, sx = x => LAB + (W - LAB - R) * x / hi;
  const ink = cssv('--ink'), mute = cssv('--mute'), line = cssv('--line');
  const COLK = {LIM: cssv('--acc'), PROV: '#9aa5b1', ANTES: '#9aa5b1', DESP: cssv('--acc')};
  const e10 = 10 ** Math.floor(Math.log10(hi / 4)), st = [1, 2, 2.5, 5].map(q => q * e10).find(q => hi / q <= 6) || hi / 4;
  let g = '';
  for (let t = 0; t <= hi + 1e-9; t += st) g += `<line x1="${sx(t)}" x2="${sx(t)}" y1="${T - 6}" y2="${H - 22}" stroke="${line}"/><text x="${sx(t)}" y="${H - 8}" text-anchor="middle" fill="${mute}" font-size="10.5" font-family="IBM Plex Mono">${f(t, 'dec1')}</text>`;
  if (v.ref != null) { const der = sx(v.ref) > W - 110;   // el rótulo de la referencia no se sale del gráfico
    g += `<line x1="${sx(v.ref)}" x2="${sx(v.ref)}" y1="${T - 14}" y2="${H - 22}" stroke="${ink}" stroke-dasharray="4 3"/><text x="${sx(v.ref) + (der ? -4 : 4)}" y="${T - 6}" text-anchor="${der ? 'end' : 'start'}" fill="${ink}" font-size="10.5">${f(v.ref, 'dec1')} = sin efecto</text>`; }
  v.items.forEach(([n, val, lo, hiI, k], i) => { const y = T + i * row + row / 2, c = COLK[k] || COL(k);
    const tip = `${n}: ${f(val, v.fmt)}${lo != null ? ` (IC 95 %: ${f(lo, v.fmt)} – ${f(hiI, v.fmt)})` : ''}`;
    g += `<text x="0" y="${y + 4}" fill="${ink}" font-size="12">${partir(n, NC)[0]}${partir(n, NC).length > 1 ? '…' : ''}<title>${n}</title></text>`;
    if (lo != null) g += `<line x1="${sx(lo)}" x2="${sx(hiI)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="2.5" opacity=".75"><title>${tip}</title></line>
      <line x1="${sx(lo)}" x2="${sx(lo)}" y1="${y - 5}" y2="${y + 5}" stroke="${c}" stroke-width="2"/><line x1="${sx(hiI)}" x2="${sx(hiI)}" y1="${y - 5}" y2="${y + 5}" stroke="${c}" stroke-width="2"/>`;
    g += `<circle cx="${sx(val)}" cy="${y}" r="5.5" fill="${c}" stroke="${cssv('--card') || '#000'}" stroke-width="1"><title>${tip}</title></circle>
      <text x="${W - 4}" y="${y + 4}" text-anchor="end" fill="${ink}" font-size="11.5" font-family="IBM Plex Mono">${f(val, v.fmt)}</text>`; });
  const ley = v.leyenda ? `<div class="help" style="margin-top:4px">${Object.entries(v.leyenda).map(([k, t]) => `<span style="color:${COLK[k] || COL(k)}">●</span> ${t}`).join(' · ')} · línea: intervalo de 95 %</div>` : '';
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${v.titulo}">${g}</svg>${ley}`;
}
/* Cronología de puestos (bump chart): cada rubro es una línea que sube o baja de puesto año a año */
const PAL_BUMP = ['#e8c468', '#6cb6ea', '#ff8a6a', '#7ad151', '#c39bea', '#22a884', '#f28e2b', '#ff9da7', '#9c755f', '#bab0ac',
  '#59a14f', '#edc948', '#76b7b2', '#e15759'];
function bumpSVG(v) {
  const A = v.anios, top = v.top || 12, LAB = 190, RAB = 250, W = 1100, T = 30, row = 30, H = T + top * row + 18;
  const sx = i => LAB + (W - LAB - RAB) * i / (A.length - 1), sy = k => T + (k - 0.5) * row;
  const ink = cssv('--ink'), mute = cssv('--mute'), line = cssv('--line');
  // color estable: por orden del primer año
  const orden = [...v.series].sort((a, b) => (a.puesto[0] ?? 99) - (b.puesto[0] ?? 99));
  const colDe = new Map(orden.map((s_, i) => [s_.nombre, PAL_BUMP[i % PAL_BUMP.length]]));
  let g = A.map((a, i) => (i % (MOVIL() ? 4 : 2) === 0 || i === A.length - 1) ? `<text x="${sx(i)}" y="${T - 12}" text-anchor="middle" fill="${mute}" font-size="11">${a}</text>` : '').join('');
  for (let k = 1; k <= top; k++) g += `<line x1="${LAB - 8}" x2="${W - RAB + 8}" y1="${sy(k)}" y2="${sy(k)}" stroke="${line}" stroke-dasharray="2 4"/>`;
  g += v.series.map(s_ => { const c = colDe.get(s_.nombre), segs = []; let cur = [];
    s_.puesto.forEach((k, i) => { if (k != null && k <= top) cur.push([sx(i), sy(k), i]); else if (cur.length) { segs.push(cur); cur = []; } });
    if (cur.length) segs.push(cur);
    const pts = segs.flat(), i0 = s_.puesto.findIndex(k => k != null && k <= top), iN = A.length - 1, kN = s_.puesto[iN];
    const tip = i => `${s_.nombre} · ${A[i]}: puesto ${s_.puesto[i]} (${f(s_.pct[i], 'dec1')} %)`;
    return `<g class="bs" data-s="${s_.nombre}">
      ${segs.map(sg => `<polyline points="${sg.map(p => p[0] + ',' + p[1]).join(' ')}" fill="none" stroke="${c}" stroke-width="3.2" stroke-linejoin="round"/>`).join('')}
      ${pts.map(([x, y, i]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${c}" stroke="${cssv('--card') || '#000'}" stroke-width="1"><title>${tip(i)}</title></circle>`).join('')}
      ${i0 === 0 ? `<text x="${LAB - 14}" y="${sy(s_.puesto[0]) + 4}" text-anchor="end" fill="${c}" font-size="11.5" font-weight="600">${s_.nombre} ${s_.puesto[0]}</text>` : ''}
      ${kN != null && kN <= top ? `<text x="${W - RAB + 14}" y="${sy(kN) + 4}" fill="${c}" font-size="11.5" font-weight="600">${kN} ${ico(s_.nombre)} ${s_.nombre} <tspan fill="${mute}" font-weight="400">${f(s_.pct[iN], 'dec1')} %</tspan></text>` : ''}
    </g>`; }).join('');
  return `<svg class="graf bump" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${v.titulo}" style="max-width:none">${g}</svg>`;
}
document.addEventListener('click', ev => { const g = ev.target.closest && ev.target.closest('svg.bump g.bs'); if (!g) return;
  ev.stopPropagation(); const svg = g.closest('svg'); const ya = g.classList.contains('fijo');
  svg.querySelectorAll('g.bs').forEach(x => x.classList.remove('fijo')); svg.classList.toggle('confijo', !ya); if (!ya) g.classList.add('fijo'); }, true);
/* Carrera de barras (pedido de Rodrigo, 2026-12-09): los rubros ordenados de mayor a menor en cada año; al mover la
   barra de años o pulsar «Reproducir» las filas se intercambian de lugar con una transición. */
const CAR = {};
const COLOR_RUBRO = {'Agricultura y silvicultura': '#e8c468', 'Comercio': '#6cb6ea', 'Industria': '#ff8a6a', 'Construcción': '#7ad151',
  'Enseñanza': '#c39bea', 'Servicios administrativos': '#22a884', 'Transporte': '#b07aa1', 'Salud': '#ff9da7', 'Otros servicios': '#f28e2b',
  'Administración pública': '#bab0ac', 'Alojamiento y comidas': '#59a14f', 'Profesionales y técnicas': '#edc948', 'Inmobiliarias': '#76b7b2',
  'Finanzas y seguros': '#e15759', 'Información y comunic.': '#4e79a7', 'Electricidad y gas': '#f1ce63', 'Agua y desechos': '#86bcb6',
  'Minería': '#9c755f', 'Artes y recreación': '#d37295', 'Hogares empleadores': '#a0cbe8', 'Org. extraterritoriales': '#8cd17d'};
function carreraHTML(v, dom) {
  const A = v.anios, top = v.top || 12, RH = MOVIL() ? 46 : 32;   // en celular, nombre arriba y barra abajo
  // mismo aspecto que el ranking: barra en el color de la región; sólo se mueven las filas
  const colR = cssv(v.clave === '08' ? '--r08' : '--r16'), col = new Map(v.series.map(s_ => [s_.nombre, colR]));
  const max = Math.max(...v.series.flatMap(s_ => s_.pct.filter(x => x != null)));
  CAR[dom] = {v, i: A.length - 1, play: null, max, RH, top};
  setTimeout(() => carreraPinta(dom), 0);
  return `<div class="carrera" id="car_${dom}" style="height:${top * RH + 6}px">${v.series.map((s_, j) => `
      <div class="cfila" data-j="${j}" style="--c:${col.get(s_.nombre)}">
        <span class="cpos"></span><span class="cdel"></span><span class="cnom">${ico(s_.nombre)} ${s_.nombre}</span>
        <span class="cbar">${v.ref != null ? `<em class="cref" style="left:${100 * v.ref / max}%"></em>` : ''}<i></i><b class="cval"></b></span></div>`).join('')}
      <div class="canio"></div></div>
    <div class="ctrls cctrl"><button class="seg-x cplay" data-dom="${dom}">▶ Reproducir</button>
      <input type="range" class="cslider" data-dom="${dom}" min="0" max="${A.length - 1}" value="${A.length - 1}">
      <span class="mono cyear">${A[A.length - 1]}</span></div>`;
}
function carreraPinta(dom) {
  const C = CAR[dom], el = document.getElementById('car_' + dom); if (!el) return;
  const {v, i, max, RH, top} = C, A = v.anios;
  const rk = v.series.map((s_, j) => [j, s_.pct[i] ?? -1]).sort((a, b) => b[1] - a[1]);
  const pos = new Map(rk.map(([j], k) => [j, k]));
  const ant = i > 0 ? new Map(v.series.map((s_, j) => [j, s_.pct[i - 1] ?? -1]).sort((a, b) => b[1] - a[1]).map(([j], k) => [j, k])) : null;
  el.querySelectorAll('.cfila').forEach(r_ => { const j = +r_.dataset.j, k = pos.get(j), s_ = v.series[j], val = s_.pct[i];
    r_.style.transform = `translateY(${k * RH}px)`; r_.style.opacity = k < top ? 1 : 0;
    r_.querySelector('.cpos').textContent = k + 1;
    const dl = r_.querySelector('.cdel'), dk = ant ? ant.get(j) - k : 0;   // puestos que sube (+) o baja (−) respecto del año anterior
    dl.textContent = !ant ? '' : dk > 0 ? `▲${dk}` : dk < 0 ? `▼${-dk}` : '='; dl.className = 'cdel ' + (dk > 0 ? 'sube' : dk < 0 ? 'baja' : '');
    r_.querySelector('.cbar i').style.width = `${val ? 100 * val / max : 0}%`;
    const fv = val != null ? f(val, v.fmt || 'dec1') + (v.suf ?? ' %') : 's/d';
    r_.querySelector('.cval').textContent = fv;
    r_.title = `${s_.nombre} · ${A[i]}: puesto ${k + 1}, ${fv}`; });
  el.querySelector('.canio').textContent = A[i];
  const box = el.parentElement; box.querySelector(`.cslider[data-dom="${dom}"]`).value = i;
  box.querySelector('.cyear').textContent = A[i];
}
/* sincronía: sólo entre las carreras del mismo paso (p. ej. Ñuble y Biobío del empleo), y por AÑO, no por posición */
const carrerasVivas = (ref) => { const paso = ref && document.getElementById('car_' + ref)?.closest('.paso');
  return Object.keys(CAR).filter(d => { const el = document.getElementById('car_' + d); return el && (!paso || paso.contains(el)); }); };
const aIndice = (d, anio) => { const A = CAR[d].v.anios, k = A.indexOf(anio); return k >= 0 ? k : anio < A[0] ? 0 : A.length - 1; };
document.addEventListener('input', ev => { const sl = ev.target.closest && ev.target.closest('.cslider'); if (!sl) return;
  const anio = CAR[sl.dataset.dom].v.anios[+sl.value];
  carrerasVivas(sl.dataset.dom).forEach(d => { CAR[d].i = aIndice(d, anio); carreraPinta(d); }); });
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.cplay'); if (!b) return;
  // reproduce todas las carreras de la página a la vez (Ñuble y Biobío avanzan juntas)
  const doms = carrerasVivas(b.dataset.dom), C0 = CAR[b.dataset.dom], btns = () => doms.map(d => document.querySelector(`.cplay[data-dom="${d}"]`)).filter(Boolean);
  if (C0.play) { clearInterval(C0.play); doms.forEach(d => CAR[d].play = null); btns().forEach(x => x.textContent = '▶ Reproducir'); return; }
  if (C0.i >= C0.v.anios.length - 1) doms.forEach(d => CAR[d].i = 0);
  doms.forEach(carreraPinta); btns().forEach(x => x.textContent = '❚❚ Pausa');
  const t = setInterval(() => { const vivas = doms.filter(d => document.getElementById('car_' + d)); if (!vivas.length) { clearInterval(t); return; }
    vivas.forEach(d => { CAR[d].i = Math.min(CAR[d].i + 1, CAR[d].v.anios.length - 1); carreraPinta(d); });
    if (vivas.every(d => CAR[d].i >= CAR[d].v.anios.length - 1)) { clearInterval(t); vivas.forEach(d => CAR[d].play = null); btns().forEach(x => x.textContent = '▶ Reproducir'); } }, 1200);
  doms.forEach(d => CAR[d].play = t); });
function kpiHTML(v) {
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">${v.tarjetas.map(t => `
    <div class="kpi ${t.clave === '08' || t.clave === '16' ? 'r' + t.clave : ''}"><div class="lab">${conIco(t.lab)}</div>
    <div class="val">${f(t.val, t.fmt)}</div><div class="sub">${t.sub || ''}</div></div>`).join('')}</div>`;
}
/* Ranking en SVG (antes tabla): así se amplía y se descarga como los demás gráficos.
   Etiquetas largas en dos líneas; negativos rayados en gris; la fila Biobío + Ñuble resaltada. */
let RK = 0;
function partir(s, n) {   // corta un rótulo en líneas de hasta n caracteres, por palabras
  const out = []; let cur = '';
  String(s).split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  if (cur) out.push(cur); return out;
}
function rankingHTML(v) {
  const max = Math.max(...v.items.map(x => Math.abs(x[1]))) || 1, W = ANCHO(640), LAB = MOVIL() ? 190 : 300, VAL = MOVIL() ? 54 : 66, B0 = LAB + VAL + 8, BW = W - B0 - 6, NC = MOVIL() ? 24 : 44;
  const ink = cssv('--ink'), mute = cssv('--mute'), acc = cssv('--acc'), pid = 'rk' + (++RK);
  let y = 6;
  const filas = v.items.map(([n, val, k]) => { const ls = partir(n, ico(n) ? NC - 3 : NC).slice(0, 3), h = Math.max(24, ls.length * 15 + 9), y0 = y; y += h;
    const w = Math.max(1.5, BW * Math.abs(val) / max), cy = y0 + h / 2, neg = val < 0;
    return `${k === 'BB' ? `<rect x="0" y="${y0}" width="${W}" height="${h}" fill="${acc}" opacity=".09" rx="4"/>` : ''}
      <line x1="0" x2="${W}" y1="${y0 + h}" y2="${y0 + h}" stroke="${cssv('--line')}"/>
      ${ico(n) ? `<text x="4" y="${cy + 5}" font-size="14">${ico(n)}</text>` : ''}
      <text x="${ico(n) ? 26 : 4}" y="${cy - (ls.length - 1) * 7.5 + 4.5}" fill="${ink}" font-size="12.5">${ls.map((l, i) => `<tspan x="${ico(n) ? 26 : 4}" dy="${i ? 15 : 0}">${l}</tspan>`).join('')}</text>
      <text x="${LAB + VAL}" y="${cy + 4.5}" text-anchor="end" fill="${ink}" font-size="12" font-family="IBM Plex Mono">${f(val, v.fmt)}</text>
      <rect x="${B0}" y="${cy - 6}" width="${w}" height="12" rx="3" fill="${neg ? `url(#${pid})` : COL(k)}" ${neg ? `stroke="${mute}"` : ''}><title>${n}: ${f(val, v.fmt)}</title></rect>`; }).join('');
  return `<svg class="graf" viewBox="0 0 ${W} ${y + 4}" width="100%" role="img" aria-label="${v.titulo || 'ranking'}">
    <defs><pattern id="${pid}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="${mute}"/></pattern></defs>${filas}</svg>
    ${v.items.some(x => x[1] < 0) ? '<p class="help" style="margin-top:4px">Barras rayadas en gris: valores negativos.</p>' : ''}`;
}
function serieSVG(v) {
  const FIJO = ['08', '16', 'BB', 'CL']; let kx = 0;           // claves sin color propio: paleta en orden, sin repetir dentro del gráfico
  const CS = Object.fromEntries(v.series.map(s => [s.clave, FIJO.includes(s.clave) ? COL(s.clave) : PAL_EXTRA[kx++ % PAL_EXTRA.length]]));
  const colS = s => s.colorDe ? COL(s.colorDe) : CS[s.clave];
  const W = ANCHO(620), H = MOVIL() ? 230 : 250, L = MOVIL() ? 46 : 56, R = 12, T = 12, B = 28;
  const pts = v.series.flatMap(s => s.puntos), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), ymin = Math.min(...ys), ymax = Math.max(...ys);
  // marcas redondas; el cero sólo se fuerza si los datos lo rozan (tasas e índices altos no se aplastan); % tope 100
  const sinCero = ymin > 0 && ymin > 0.45 * ymax, rango = (sinCero ? ymax - ymin : ymax - Math.min(0, ymin)) || 1;
  const e10 = 10 ** Math.floor(Math.log10(rango / 4)), st = [1, 2, 2.5, 5, 10].map(q => q * e10).find(q => rango / q <= 5);
  let y0 = sinCero ? Math.floor(ymin / st) * st : Math.min(0, Math.floor(ymin / st) * st), y1 = Math.ceil(ymax / st) * st;
  if (y1 === ymax) y1 += st;
  if (/%/.test(v.unidad || '') && !/signo/.test(v.fmt || '') && ymax <= 100) y1 = Math.min(y1, 100);
  const sx = x => L + (W - L - R) * (x - x0) / Math.max(1, x1 - x0), sy = y => T + (H - T - B) * (1 - (y - y0) / (y1 - y0 || 1));
  const mute = cssv('--mute'), line = cssv('--line');
  const ticks = []; for (let t = y0; t <= y1 + st / 1e6; t += st) ticks.push(t);
  const paso = (x1 - x0) / (MOVIL() ? 5 : 1) > 12 ? 3 * (MOVIL() ? 2 : 1) : x1 - x0 > 6 ? (MOVIL() ? 3 : 2) : 1, anios = [];
  for (let x = x0; x <= x1; x += paso) anios.push(x);
  const tf = st < 0.1 ? 'dec2' : st < 1 ? 'dec1' : 'num';   // los decimales del eje los dicta el paso, no el dato
  const corte = v.corte && v.corte >= x0 && v.corte < x1 ? `<line x1="${sx(v.corte + .5)}" x2="${sx(v.corte + .5)}" y1="${T}" y2="${H - B}" stroke="${mute}" stroke-dasharray="4 4"/>
    <text x="${sx(v.corte + .5) + 4}" y="${T + 10}" fill="${mute}" font-size="10.5">Ñuble región (sep. 2018)</text>` : '';
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${v.titulo}">
    ${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${sy(t)}" y2="${sy(t)}" stroke="${Math.abs(t) < st / 1e6 && y0 < 0 ? mute : line}" stroke-width="${Math.abs(t) < st / 1e6 && y0 < 0 ? 1.5 : 1}"/><text x="${L - 6}" y="${sy(t) + 4}" text-anchor="end" fill="${mute}" font-size="10.5" font-family="IBM Plex Mono">${f(t, tf)}</text>`).join('')}
    ${anios.map(x => `<text x="${sx(x)}" y="${H - 8}" text-anchor="middle" fill="${mute}" font-size="10.5">${x}</text>`).join('')}
    ${corte}
    ${v.series.map(s => `<polyline fill="none" stroke="${colS(s)}" stroke-width="${s.guion ? 1.6 : 2.4}" ${s.guion ? 'stroke-dasharray="5 4"' : ''} points="${s.puntos.map(p => sx(p[0]) + ',' + sy(p[1])).join(' ')}"/>
      ${s.puntos.map(p => `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="3" fill="${colS(s)}"><title>${s.nombre} ${p[0]}: ${f(p[1], v.fmt)}</title></circle>`).join('')}`).join('')}
  </svg><div class="help" style="margin-top:4px">${v.series.map(s => { const u = s.puntos[s.puntos.length - 1];
    return `<span style="color:${colS(s)}">${s.guion ? '╌' : '●'}</span> ${s.nombre} (${f(u[1], v.fmt)} en ${u[0]})`; }).join(' · ')}</div>`;
}
const MAPAS = {};
/* Paletas (revisión geovisual del 2026-12-09): azul y rojo sólo para las regiones; secuencial viridis y divergente
   PRGn con neutro gris (el blanco desaparece sobre el mapa); ambas aptas para daltonismo y sin colores de región. */
const VIRIDIS = ['#414487', '#2a788e', '#22a884', '#7ad151', '#fde725'];
const PRGN = ['#762a83', '#af8dc3', '#8a8f96', '#7fbf7b', '#1b7837'];
const sig2 = x => { if (!x) return 0; const e = 10 ** (Math.floor(Math.log10(Math.abs(x))) - 1); return Math.round(x / e) * e; };
let GEOB = null;
const encuadre = m => { GEOB = GEOB || L.geoJSON(GEO).getBounds();
  m.fitBounds(GEOB, {padding: [8, 8]});                       // el contenedor puede no tener su tamaño final al crear el mapa:
  setTimeout(() => { m.invalidateSize(); m.fitBounds(GEOB, {padding: [8, 8]}); }, 120); };   // se reencuadra tras el diseño
const fondoOscuro = () => document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('confoto');
const capaFondo = m => L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${fondoOscuro() ? 'Dark' : 'Light'}_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
  {maxZoom: 16, attribution: 'Base: Esri · Comunas: INE'}).addTo(m);
/* minimapa SVG de las comunas, coloreado por categoría (sin Leaflet): proyección equirectangular con cos(lat) */
let MINIP = null;
function miniMapa(d, cat, camb) {
  if (!MINIP) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const k = Math.cos(-37 * Math.PI / 180);
    const anillos = ft => ft.geometry.type === 'Polygon' ? [ft.geometry.coordinates] : ft.geometry.coordinates;
    GEO.features.forEach(ft => anillos(ft).forEach(pol => pol[0].forEach(([lo, la]) => { x0 = Math.min(x0, lo * k); x1 = Math.max(x1, lo * k); y0 = Math.min(y0, la); y1 = Math.max(y1, la); })));
    const W = 150, H = Math.round(W * (y1 - y0) / (x1 - x0));
    MINIP = {W, H, path: ft => anillos(ft).map(pol => { const r_ = pol[0], paso = Math.max(1, Math.floor(r_.length / 60));
      return 'M' + r_.filter((_, i) => i % paso === 0).map(([lo, la]) => `${((lo * k - x0) / (x1 - x0) * W).toFixed(1)},${((y1 - la) / (y1 - y0) * H).toFixed(1)}`).join('L') + 'Z'; }).join('')};
  }
  return `<svg viewBox="0 0 ${MINIP.W} ${MINIP.H}" width="100%">${GEO.features.map(ft => { const c = ft.properties.cut, ch = camb.has(c);
    return `<path d="${MINIP.path(ft)}" fill="${cat(d[c]).color}" stroke="${ch ? '#fff' : 'rgba(255,255,255,.35)'}" stroke-width="${ch ? 1.6 : .4}"/>`; }).join('')}</svg>`;
}
function montarVistas() {
  PEND.forEach(({dom, v, corte}) => {
    const el = document.getElementById(dom); if (!el) return;
    MAPAS[dom] && MAPAS[dom].remove();
    const m = L.map(el, {zoomControl: true, scrollWheelZoom: false});
    encuadre(m); capaFondo(m);
    MAPAS[dom] = m; let capa, ley, rotulos;
    const pinta = c => {
      const d = v.cortes[c];
      capa && m.removeLayer(capa); ley && m.removeControl(ley); rotulos && m.removeLayer(rotulos);
      if (v.categorias) {  // mapa categórico: el valor es la clave de una categoría (comunidades)
        const cat = x => v.categorias[x] || {nombre: 'sin dato', color: 'transparent'};
        const camb = new Set(v.cambian || []);
        capa = L.geoJSON(GEO, {style: ft => { const ch = camb.has(ft.properties.cut);
            return {color: ch ? '#ffffff' : 'rgba(255,255,255,.55)', weight: ch ? 3 : .6, dashArray: ch ? '5 4' : null,
              fillColor: cat(d[ft.properties.cut]).color, fillOpacity: .85}; },
          onEachFeature: (ft, l) => l.bindTooltip(`<b>${ft.properties.nombre}</b><br>${cat(d[ft.properties.cut]).nombre}${camb.has(ft.properties.cut) ? '<br><i>cambia de comunidad según el flujo</i>' : ''}`, {sticky: true})}).addTo(m);
        // rótulo de cada comunidad en el centro de sus comunas
        const grupos = {};
        Object.entries(d).forEach(([cut, k]) => { if (CEN[cut]) (grupos[k] = grupos[k] || []).push(CEN[cut]); });
        rotulos = L.layerGroup(Object.entries(grupos).map(([k, pts]) => L.marker(
          [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length],
          {icon: L.divIcon({className: 'rotulo-com', html: `<span>${cat(k).nombre.replace(/^Comunidad de /, '')}</span>`}), interactive: false}))).addTo(m);
        ley = L.control({position: 'bottomright'});
        ley.onAdd = () => { const div = L.DomUtil.create('div', 'legend'), usadas = new Set(Object.values(d));
          div.innerHTML = Object.keys(v.categorias).filter(k => usadas.has(k)).map(k => `<i style="background:${cat(k).color}"></i>${cat(k).nombre}`).join('<br>')
            + (camb.size ? `<br><i style="background:transparent;border:2px dashed #fff"></i>cambia según el flujo` : '');
          return div; };
        ley.addTo(m);
        // minimapas: un mapa chico por flujo, para ver de un vistazo qué cambia (revisión geovisual A3)
        if (!el.parentElement.querySelector('.minis')) {
          el.insertAdjacentHTML('afterend', `<div class="minis">${Object.keys(v.cortes).map(k => `<button class="mini" data-k="${k}">${miniMapa(v.cortes[k], cat, camb)}<span>${k}</span></button>`).join('')}</div>`);
          el.parentElement.querySelector('.minis').onclick = e => { const b = e.target.closest('.mini'); if (!b) return;
            const sg = document.querySelector(`[data-mapa="${dom}"]`);
            if (sg) sg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === b.dataset.k)); pinta(b.dataset.k); };
        }
        el.parentElement.querySelectorAll('.mini').forEach(b => b.classList.toggle('on', b.dataset.k === c));
        return;
      }
      const propios = Object.values(d).filter(x => x != null);   // escala_comun: mismos tramos en todos los períodos
      const vals = (v.escala_comun ? Object.values(v.cortes).flatMap(o => Object.values(o)).filter(x => x != null) : [...propios]).sort((a, b) => a - b);
      const div_ = v.divergente || /signo/.test(v.fmt || '') && vals[0] < 0 && vals[vals.length - 1] > 0;
      let cortes, rampa;
      if (div_) { const mx = Math.max(...vals.map(Math.abs)); cortes = [-mx / 2, -mx / 10, mx / 10, mx / 2].map(sig2); rampa = PRGN; }
      else { cortes = [.2, .4, .6, .8].map(q => sig2(vals[Math.floor(q * (vals.length - 1))])); rampa = VIRIDIS; }
      const clase = x => cortes.filter(t => x >= t).length, col = x => x == null ? 'transparent' : rampa[clase(x)];
      capa = L.geoJSON(GEO, {style: ft => ({color: 'rgba(255,255,255,.55)', weight: .6,
          fillColor: col(d[ft.properties.cut]), fillOpacity: .85}),
        onEachFeature: (ft, l) => l.bindTooltip(`<b>${ft.properties.nombre}</b><br>${f(d[ft.properties.cut], v.fmt)} ${v.unidad || ''}`, {sticky: true})}).addTo(m);
      ley = L.control({position: 'bottomright'});
      ley.onAdd = () => { const div = L.DomUtil.create('div', 'legend');
        const lims = [vals[0], ...cortes, vals[vals.length - 1]], n = rampa.map((_, i) => propios.filter(x => clase(x) === i).length);
        div.innerHTML = `<b>${v.unidad || ''}</b><br>` + rampa.map((r, i) => n[i] ? `<i style="background:${r}"></i>${f(i ? lims[i] : vals[0], v.fmt)} a ${f(i < 4 ? lims[i + 1] : vals[vals.length - 1], v.fmt)} <span style="opacity:.7">(${n[i]})</span>` : '').filter(Boolean).join('<br>');
        return div; };
      ley.addTo(m);
    };
    pinta(corte);
    const seg = document.querySelector(`[data-mapa="${dom}"]`);
    if (seg) seg.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); pinta(b.dataset.k); };
  });
  PEND = [];
}

/* ---------- Explorador de flujos (paso FLUJOS): se redibuja sólo a sí mismo ---------- */
let MAPA, CAPA, LINEAS, BASE, LEYG, SEL = {rel: 'trabajo', corte: null, sentido: '16', foco: null, top: '20', alcance: 'entre'};

function flujosHTML() { return '<div id="flujos"></div>'; }
/* Explorador de flujos (rehecho el 2026-12-09, pedido de Rodrigo): líneas de deseo curvas, grosor según el vínculo,
   selector de los N pares mayores, alcance «entre regiones» o «todos los destinos», y clic en una comuna para ver hacia
   y desde qué comunas se vincula, con su ranking al lado. */
function flujos() {
  const el = $('#flujos'); if (!el) return;
  const r = rel(SEL.rel); SEL.corte = SEL.corte && r.cortes[SEL.corte] ? SEL.corte : ultimo(r);
  const seg = (id, k, ops) => `<div class="seg" id="${id}">${ops.map(([v, t]) => `<button data-k="${v}" class="${String(SEL[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  el.innerHTML = `
    <div class="ctrls">
      ${seg('sRel', 'rel', VIN.relaciones.map(x => [x.id, x.nombre]))}
      ${seg('sCorte', 'corte', Object.keys(r.cortes).sort().map(c => [c, c]))}
      ${seg('sSent', 'sentido', [['16', 'Desde Ñuble'], ['08', 'Desde el Biobío']])}
    </div>
    <div class="ctrls" style="margin-top:8px">
      <span class="help" style="margin:0 6px 0 0">Mostrar</span>${seg('sTop', 'top', [['10', '10 mayores'], ['20', '20'], ['50', '50'], ['todos', 'Todos']])}<span class="help" id="sTopPct" style="margin:0 0 0 8px"></span>
      <span class="help" style="margin:0 6px 0 12px">Alcance</span>${seg('sAlc', 'alcance', [['entre', 'Entre regiones'], ['todos', 'Todos los destinos']])}
      ${SEL.foco ? `<button class="seg-x" id="sFoco">Quitar ${NOM[SEL.foco]} ✕</button>` : ''}
    </div>
    <div class="grid g4" id="vkpi" style="margin:14px 0"></div>
    <div class="grid g2">
      <div class="card"><h3 id="mtit"></h3><p class="help">Color de la comuna: % de su universo que se vincula con la otra región. Líneas curvas: cada par con 5 o más personas, del origen al destino (punto); el grosor es proporcional a las personas. Clic en una comuna para ver hacia y desde dónde se vincula.</p>
        <div id="map" class="map"></div><div class="figfoot" id="mfoot"></div></div>
      <div class="card"><h3 id="ttit"></h3><p class="help" id="tdef"></p><div id="tabla"></div></div>
    </div>`;
  const clic = (id, k) => { const b0 = $(id); if (b0) b0.onclick = e => { const b = e.target.closest('button'); if (!b) return; SEL[k] = b.dataset.k; if (k === 'rel') SEL.corte = null; if (k === 'rel' || k === 'corte') SEL.foco = null; flujos(); }; };
  clic('#sRel', 'rel'); clic('#sCorte', 'corte'); clic('#sSent', 'sentido'); clic('#sTop', 'top'); clic('#sAlc', 'alcance');
  if ($('#sFoco')) $('#sFoco').onclick = () => { SEL.foco = null; flujos(); };
  MAPA && MAPA.remove(); MAPA = L.map('map', {zoomControl: true, attributionControl: true}); encuadre(MAPA);
  base(); dibujaMapa();
}

function base() {
  BASE && MAPA.removeLayer(BASE);
  const dark = document.documentElement.dataset.theme === 'dark' || document.documentElement.classList.contains('confoto');
  BASE = L.tileLayer(`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${dark ? 'Dark' : 'Light'}_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    {maxZoom: 16, attribution: 'Base: Esri · Comunas: INE'}).addTo(MAPA);
}

const RAMPA = VIRIDIS;
const cortes = [1, 5, 15, 40];
const colorDe = v => v == null ? 'transparent' : RAMPA[cortes.filter(c => v >= c).length];
/* curva cuadrática de a a b, combada a la derecha del sentido de viaje: la ida y la vuelta no se pisan */
function curva(a, b, k = 0.18, n = 24) {
  const [y1, x1] = a, [y2, x2] = b, dx = x2 - x1, dy = y2 - y1, cx = (x1 + x2) / 2 + dy * k, cy = (y1 + y2) / 2 - dx * k, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t;
    pts.push([u * u * y1 + 2 * u * t * cy + t * t * y2, u * u * x1 + 2 * u * t * cx + t * t * x2]); }
  return pts;
}

function dibujaMapa() {
  const r = rel(SEL.rel), d = r.cortes[SEL.corte], s = SEL.sentido, otra = s === '16' ? '08' : '16';
  CAPA && MAPA.removeLayer(CAPA); LINEAS && MAPA.removeLayer(LINEAS); LEYG && MAPA.removeControl(LEYG);
  CAPA = L.geoJSON(GEO, {
    style: f => { const reg = f.properties.region, c = d.comunas[f.properties.cut], foc = f.properties.cut === SEL.foco;
      return {color: foc ? '#ffffff' : cssv(reg === '08' ? '--r08' : '--r16'), weight: foc ? 3.5 : 0.8,
        fillColor: reg === s || SEL.foco ? colorDe(c && c.pct) : cssv('--line'), fillOpacity: reg === s || SEL.foco ? 0.62 : 0.3}; },
    onEachFeature: (f, l) => { const c = d.comunas[f.properties.cut];
      l.bindTooltip(`<b>${f.properties.nombre}</b><br>${c ? `${pct(c.pct)} se vincula con la otra región · ${fmt(c.hacia_otra)} de ${fmt(c.universo)}` : 's/d'}<br><i>clic: ver sus vínculos</i>`, {sticky: true});
      l.on('click', () => { SEL.foco = SEL.foco === f.properties.cut ? null : f.properties.cut; flujos(); }); }
  }).addTo(MAPA);
  const base_ = SEL.alcance === 'todos' && d.pares_todos ? d.pares_todos : d.pares;
  let pares = SEL.foco ? base_.filter(p => p[0] === SEL.foco || p[1] === SEL.foco) : base_.filter(p => p[0].slice(0, 2) === s);
  pares = pares.filter(p => CEN[p[0]] && CEN[p[1]]).sort((a, b) => b[2] - a[2]);
  const totPers = pares.reduce((a, p) => a + p[2], 0);
  if (SEL.top !== 'todos') pares = pares.slice(0, +SEL.top);
  const mx = Math.max(1, ...pares.map(p => p[2]));
  /* grosor por clases fijas, iguales para todos los cortes y relaciones (5–19, 20–49, 50–99, 100–249, 250+) */
  const CLASES = [[5, 1.2], [20, 2.5], [50, 4.5], [100, 7], [250, 10]];
  const grosor = n => CLASES.filter(([c]) => n >= c).pop()?.[1] ?? 1;
  if ($('#sTopPct')) $('#sTopPct').textContent = SEL.top === 'todos' ? '' : `= ${pct(100 * pares.reduce((a, p) => a + p[2], 0) / (totPers || 1))} de las personas de estos pares`;
  const cruza = p => p[0].slice(0, 2) !== p[1].slice(0, 2);
  const colorPar = p => SEL.foco ? (p[0] === SEL.foco ? '#ffb14e' : '#6cd4ff') : (cruza(p) ? cssv(s === '16' ? '--r16' : '--r08') : '#b9c4d0');
  LINEAS = L.layerGroup();
  [...pares].reverse().forEach(p => {   // los mayores al final: quedan encima
    const pts = curva(CEN[p[0]], CEN[p[1]]), w = grosor(p[2]), col = colorPar(p);
    L.polyline(pts, {color: '#0b1118', weight: w + 2, opacity: .35, interactive: false}).addTo(LINEAS);
    L.polyline(pts, {color: col, weight: w, opacity: .35 + .055 * w, lineCap: 'round'})
      .bindTooltip(`${NOM[p[0]]} → ${NOM[p[1]]}: <b>${fmt(p[2])}</b> personas`, {sticky: true}).addTo(LINEAS);
    L.circleMarker(CEN[p[1]], {radius: Math.max(2.5, w / 2), color: '#0b1118', weight: 1, fillColor: col, fillOpacity: 1, interactive: false}).addTo(LINEAS);
  });
  LINEAS.addTo(MAPA);
  LEYG = L.control({position: 'bottomright'});
  LEYG.onAdd = () => { const div = L.DomUtil.create('div', 'legend');
    const nom = ['5–19', '20–49', '50–99', '100–249', '250 o más'];
    div.innerHTML = `<b>Personas por par</b><br>` + CLASES.map(([c, w], i) => `<span style="display:inline-block;width:34px;height:${Math.max(1.5, w)}px;background:#c9d2dc;vertical-align:middle;margin-right:6px;border-radius:2px"></span>${nom[i]}`).join('<br>')
      + (SEL.foco ? `<br><span style="color:#ffb14e">━</span> sale de ${NOM[SEL.foco]}<br><span style="color:#6cd4ff">━</span> llega a ${NOM[SEL.foco]}`
        : SEL.alcance === 'todos' ? `<br><span style="color:${cssv(s === '16' ? '--r16' : '--r08')}">━</span> cruza el límite<br><span style="color:#b9c4d0">━</span> dentro de la región` : '');
    return div; };
  LEYG.addTo(MAPA);
  const tot = (SEL.alcance === 'todos' && d.pares_todos ? d.pares_todos : d.pares);
  $('#mtit').textContent = SEL.foco ? `${r.nombre} ${SEL.corte} · vínculos de ${NOM[SEL.foco]}` : `${r.nombre} ${SEL.corte} · desde ${REG[s]}${SEL.alcance === 'entre' ? ' hacia ' + REG[otra] : ''}`;
  $('#mfoot').textContent = `Fuente: ${r.fuente}. Se muestran ${SEL.top === 'todos' ? 'todos los' : 'los ' + SEL.top + ' mayores'} pares (${pares.length}). Pares entre regiones con menos de 5 personas no publicados: ${fmt(d.suprimidos.pares)} (suman ${fmt(d.suprimidos.personas)} personas, incluidas en los totales).`;
  $('#tdef').textContent = r.definicion;
  $('#vkpi').innerHTML = ['16', '08'].map(x => { const q = d.regiones[x];
    return `<div class="kpi r${x}"><div class="lab">${REG[x]} → ${REG[x === '16' ? '08' : '16']}</div><div class="val">${pct(q.pct)}</div><div class="sub">${fmt(q.hacia_otra)} de ${fmt(q.universo)}</div></div>`; }).join('')
    + `<div class="kpi"><div class="lab">Asimetría (Ñuble ÷ Biobío, en %)</div><div class="val">${(d.regiones['16'].pct / d.regiones['08'].pct).toLocaleString('es-CL', {maximumFractionDigits: 1})}×</div><div class="sub">cuántas veces más depende Ñuble</div></div>`
    + (SEL.rel === 'migracion' ? `<div class="kpi"><div class="lab">Saldo neto para Ñuble</div><div class="val">${fmt(d.regiones['08'].hacia_otra - d.regiones['16'].hacia_otra)}</div><div class="sub">llegan desde el Biobío menos salen hacia él</div></div>`
      : `<div class="kpi"><div class="lab">Diferencia en personas</div><div class="val">${fmt(d.regiones['16'].hacia_otra - d.regiones['08'].hacia_otra)}</div><div class="sub">de Ñuble al Biobío menos del Biobío a Ñuble</div></div>`);
  // tabla: con foco, sus destinos y orígenes con % de su universo; sin foco, los pares mostrados
  let filas;
  if (SEL.foco) {
    const u = (d.comunas[SEL.foco] || {}).universo;
    const sal = tot.filter(p => p[0] === SEL.foco), lle = tot.filter(p => p[1] === SEL.foco);
    $('#ttit').textContent = `${NOM[SEL.foco]}: hacia dónde y desde dónde`;
    const tabla = (lista, tit, col, campo) => `<tr><th colspan="4" style="color:${col}">${tit}</th></tr>` + lista.slice(0, 10).map(p => `
      <tr><td colspan="2">${NOM[p[campo]] || p[campo]}</td><td class="n">${fmt(p[2])}</td><td class="n">${campo === 1 && u ? pct(100 * p[2] / u) : ''}</td></tr>`).join('');
    filas = `<table class="t"><tr><th colspan="2">Comuna</th><th class="n">Personas</th><th class="n">% de su universo</th></tr>${tabla(sal, 'Sale hacia', '#ffb14e', 1)}${tabla(lle, 'Llega desde', '#6cd4ff', 0)}</table>`;
  } else {
    $('#ttit').textContent = 'Pares que se muestran en el mapa';
    const m2 = Math.max(1, ...pares.map(p => p[2]));
    filas = `<table class="t"><tr><th>Origen</th><th>Destino</th><th class="n">Personas</th><th></th></tr>${pares.slice(0, 20).map(p => `
      <tr><td>${NOM[p[0]] || p[0]}</td><td>${NOM[p[1]] || p[1]}</td><td class="n">${fmt(p[2])}</td>
      <td style="width:30%"><span class="bar" style="width:${100 * p[2] / m2}%;background:${colorPar(p)}"></span></td></tr>`).join('')}</table>`;
  }
  $('#tabla').innerHTML = filas;
}

/* ---------- CORECOM: lo aprobado por los CORE, comuna por comuna y año a año (data: IND._core_anual) ---------- */
let CC = {anio: 2019, met: 'hab', foco: '16101', play: null}, CCMAP = null, CCCAPA = null;
function coreComHTML() { return '<div id="corecom"></div>'; }
const ccD = () => IND._core_anual;
const ccPob = (cut, a) => { const p = ccD().pob[cut]; return p ? (a <= 2018 ? p[0] : p[1]) : null; };
const ccMonto = (cut, a) => (ccD().com[cut] || {})[a] || 0;                       // millones de $ 2025
const ccVal = (cut, a) => CC.met === 'hab' ? ccMonto(cut, a) * 1e6 / ccPob(cut, a) : ccMonto(cut, a);
const ccFmt = v => CC.met === 'hab' ? Math.round(v).toLocaleString('es-CL') + ' $/hab' : v.toLocaleString('es-CL', {maximumFractionDigits: 0}) + ' millones $';
const ccNom = cut => (GEO.features.find(f => f.properties.cut === cut) || {properties: {nombre: cut}}).properties.nombre;
const ccReg = cut => cut.slice(0, 2);
function ccCortes() {   // cortes fijos para todos los años comparables (2014–2022), por quintiles de los valores positivos
  const d = ccD(), vals = [];
  for (const cut in d.pob) for (const a of d.anios) if (a < d.parcial_desde) { const v = ccVal(cut, a); if (v > 0) vals.push(v); }
  vals.sort((x, y) => x - y);
  return [.2, .4, .6, .8].map(q => vals[Math.floor(q * (vals.length - 1))]);
}
const CCRAMPA = VIRIDIS;
function ccTerr(reg, a, todo) {   // suma comunal de las comunas de una región; todo=true: lo aprobado por su CORE en todos los ámbitos
  const d = ccD();
  if (todo) { const g = reg === '16' && a <= 2018 ? null : d.gore[reg] && d.gore[reg][a]; if (!g) return null;
    const pob = Object.keys(d.pob).filter(c => reg === '08' && a <= 2018 ? true : ccReg(c) === reg).reduce((s, c) => s + ccPob(c, a), 0);
    return CC.met === 'hab' ? g[0] * 1e6 / pob : g[0]; }
  const cs = Object.keys(d.pob).filter(c => ccReg(c) === reg);
  const m = cs.reduce((s, c) => s + ccMonto(c, a), 0), pob = cs.reduce((s, c) => s + ccPob(c, a), 0);
  return CC.met === 'hab' ? m * 1e6 / pob : m;
}
function ccGrafico(series, alto = 210) {   // series: [{nombre, color, puntos:[[a,v]], tipo:'barra'|'linea', guion}]
  const d = ccD(), W = ANCHO(560), H = alto, L = 62, R = 10, T = 14, B = 24, a0 = d.anios[0], a1 = d.anios[d.anios.length - 1];
  const ys = series.flatMap(s => s.puntos.map(p => p[1])).filter(v => v != null), ym = Math.max(1, ...ys);
  const e10 = 10 ** Math.floor(Math.log10(ym / 4)), paso = [1, 2, 2.5, 5, 10].map(k => k * e10).find(s => s * 4 >= ym), y1 = paso * 4;
  const sx = a => L + (W - L - R) * (a - a0 + .5) / (a1 - a0 + 1), sy = v => T + (H - T - B) * (1 - v / y1), bw = (W - L - R) / (a1 - a0 + 1) * .7;
  const mute = cssv('--mute'), line = cssv('--line');
  const ticks = [0, 1, 2, 3, 4].map(k => k * paso);
  const nb = series.filter(s => s.tipo === 'barra').length || 1; let ib = 0;
  return `<svg class="graf" viewBox="0 0 ${W} ${H}" width="100%">
    <rect x="${sx(d.parcial_desde) - (W - L - R) / (a1 - a0 + 1) / 2}" y="${T}" width="${W - R - sx(d.parcial_desde) + (W - L - R) / (a1 - a0 + 1) / 2}" height="${H - T - B}" fill="${mute}" opacity=".09"/>
    <text x="${W - R - 4}" y="${T + 10}" text-anchor="end" fill="${mute}" font-size="10">cobertura baja</text>
    ${ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${sy(t)}" y2="${sy(t)}" stroke="${line}"/><text x="${L - 6}" y="${sy(t) + 4}" text-anchor="end" fill="${mute}" font-size="10" font-family="IBM Plex Mono">${Math.round(t).toLocaleString('es-CL')}</text>`).join('')}
    ${d.anios.filter(a => (a - a0) % 2 === 0).map(a => `<text x="${sx(a)}" y="${H - 7}" text-anchor="middle" fill="${mute}" font-size="10">${a}</text>`).join('')}
    <line x1="${sx(2018) + (W - L - R) / (a1 - a0 + 1) / 2}" x2="${sx(2018) + (W - L - R) / (a1 - a0 + 1) / 2}" y1="${T}" y2="${H - B}" stroke="${mute}" stroke-dasharray="4 4"/>
    <rect x="${sx(CC.anio) - bw / 2 - 3}" y="${T}" width="${bw + 6}" height="${H - T - B}" fill="none" stroke="${cssv('--acc')}" stroke-width="1.5" rx="3"/>
    ${series.map(s => { if (s.tipo === 'barra') { const w = bw / nb, off = -bw / 2 + w * ib++;
        return s.puntos.map(([a, v]) => v == null ? '' : `<rect x="${sx(a) + off}" y="${sy(v)}" width="${w - 1}" height="${Math.max(0, sy(0) - sy(v))}" fill="${s.color}" opacity="${a >= d.parcial_desde ? .35 : .9}"><title>${s.nombre} ${a}: ${ccFmt(v)}</title></rect>`).join(''); }
      const pts = s.puntos.filter(p => p[1] != null);
      return `<polyline fill="none" stroke="${s.color}" stroke-width="2.2" ${s.guion ? 'stroke-dasharray="5 4"' : ''} points="${pts.map(p => sx(p[0]) + ',' + sy(p[1])).join(' ')}"/>
        ${pts.map(p => `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="2.6" fill="${s.color}"><title>${s.nombre} ${p[0]}: ${ccFmt(p[1])}</title></circle>`).join('')}`; }).join('')}
  </svg><div class="help">${series.map(s => `<span style="color:${s.color}">${s.tipo === 'barra' ? '■' : s.guion ? '╌' : '●'}</span> ${s.nombre}`).join(' · ')}</div>`;
}
function coreCom() {
  const el = $('#corecom'); if (!el || !IND._core_anual) return;
  const d = ccD();
  el.innerHTML = `<div class="card">
    <div class="ctrls" style="align-items:center;flex-wrap:wrap;gap:10px">
      <div class="seg" id="ccMet"><button data-k="hab" class="${CC.met === 'hab' ? 'on' : ''}">Por habitante</button><button data-k="monto" class="${CC.met === 'monto' ? 'on' : ''}">Monto total</button></div>
      <button id="ccPlay" class="seg-btn" style="padding:5px 12px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer">${CC.play ? '❚❚ Pausa' : '▶ Recorrer'}</button>
      <input id="ccAnio" type="range" min="${d.anios[0]}" max="${d.anios[d.anios.length - 1]}" step="1" value="${CC.anio}" style="flex:1;min-width:200px;accent-color:var(--acc)">
      <span class="mono" style="font-size:26px;font-weight:600;min-width:64px">${CC.anio}</span>
    </div>
    <div id="ccAviso" class="help" style="margin:4px 0 10px"></div>
    <div class="grid g2">
      <div><div id="ccMap" class="map" style="height:540px"></div></div>
      <div><h3 id="ccTit1" style="margin:0 0 4px"></h3><div id="ccG1"></div>
        <h3 style="margin:16px 0 4px">Cada región completa</h3><div id="ccG2"></div></div>
    </div>
    <div class="figfoot">Actas y certificados de los CORE Biobío y Ñuble (OCR); IPC INE; censos 2017 y 2024. Pesos de 2025. Por comuna, sólo acuerdos de ámbito comunal (todos traen comuna); lo regional, provincial y multicomunal no se reparte. 2014–2018: el CORE Biobío decidía también para las comunas de Ñuble. Por habitante: censo 2017 hasta 2018 y 2024 desde 2019. Desde 2023 la extracción de las actas está incompleta: se completará con las solicitudes de transparencia de diciembre de 2026. Un proyecto grande cambia el color de una comuna chica.</div></div>`;
  $('#ccMet').onclick = e => { const b = e.target.closest('button'); if (!b) return; CC.met = b.dataset.k; coreCom(); };
  $('#ccAnio').oninput = e => { CC.anio = +e.target.value; ccPinta(); };
  $('#ccPlay').onclick = () => { if (CC.play) { clearInterval(CC.play); CC.play = null; coreCom(); return; }
    if (CC.anio >= d.anios[d.anios.length - 1]) CC.anio = d.anios[0];
    CC.play = setInterval(() => { if (!document.getElementById('ccAnio')) { clearInterval(CC.play); CC.play = null; return; }
      CC.anio++; if (CC.anio > d.anios[d.anios.length - 1]) { clearInterval(CC.play); CC.play = null; CC.anio = d.anios[d.anios.length - 1]; coreCom(); return; }
      $('#ccAnio').value = CC.anio; ccPinta(); }, 1100);
    $('#ccPlay').textContent = '❚❚ Pausa'; };
  CCMAP && CCMAP.remove(); CCCAPA = null;
  CCMAP = L.map('ccMap', {zoomControl: true, scrollWheelZoom: false}); encuadre(CCMAP); capaFondo(CCMAP);
  const ct = ccCortes(), ley = L.control({position: 'bottomright'});
  ley.onAdd = () => { const div = L.DomUtil.create('div', 'legend');
    div.innerHTML = `<b>${CC.met === 'hab' ? '$ de 2025 por hab.' : 'millones de $ de 2025'}</b><br><i style="background:#4a4f57"></i>sin proyecto comunal<br>` +
      CCRAMPA.map((r, i) => `<i style="background:${r}"></i>${i === 0 ? 'hasta ' + Math.round(ct[0]).toLocaleString('es-CL') : i === 4 ? 'más de ' + Math.round(ct[3]).toLocaleString('es-CL') : Math.round(ct[i - 1]).toLocaleString('es-CL') + ' – ' + Math.round(ct[i]).toLocaleString('es-CL')}`).join('<br>');
    return div; };
  ley.addTo(CCMAP); CC.ct = ct;
  ccPinta();
}
function ccPinta() {
  const d = ccD(), a = CC.anio, ct = CC.ct;
  const col = v => v > 0 ? CCRAMPA[ct.filter(t => v >= t).length] : '#4a4f57';
  document.querySelector('#corecom .mono').textContent = a;
  const cob = g => { const x = d.gore[g] && d.gore[g][a]; return x && x[0] ? Math.round(100 * x[1] / x[0]) : null; };
  const avisoCob = ['08', '16'].filter(g => !(g === '16' && a <= 2018)).map(g => `CORE ${g === '08' ? 'Biobío' : 'Ñuble'}: ${cob(g) ?? '—'} % de lo aprobado es comunal`).join(' · ');
  $('#ccAviso').innerHTML = (a >= d.parcial_desde ? '<b style="color:var(--acc)">⚠ Cobertura baja: la extracción de las actas desde 2023 está incompleta; los colores claros no significan que la comuna no recibió.</b> ' : '')
    + (a <= 2018 ? 'Antes de la separación: el CORE Biobío decide para ambas regiones. ' : '') + avisoCob + '. Clic en una comuna para ver su serie.';
  CCCAPA && CCMAP.removeLayer(CCCAPA);
  CCCAPA = L.geoJSON(GEO, {style: ft => { const c = ft.properties.cut, foc = c === CC.foco;
      return {color: foc ? cssv('--ink') : cssv(ccReg(c) === '08' ? '--r08' : '--r16'), weight: foc ? 2.6 : .7,
        fillColor: col(ccVal(c, a)), fillOpacity: a >= d.parcial_desde ? .45 : .85}; },
    onEachFeature: (ft, l) => { const c = ft.properties.cut;
      l.bindTooltip(`<b>${ft.properties.nombre}</b> · ${a}<br>${ccFmt(ccVal(c, a))}${CC.met === 'hab' ? '<br>' + ccMonto(c, a).toLocaleString('es-CL', {maximumFractionDigits: 0}) + ' millones $ de 2025' : ''}`, {sticky: true});
      l.on('click', () => { CC.foco = c; ccPinta(); }); }}).addTo(CCMAP);
  const c = CC.foco, rg = ccReg(c), u = CC.met === 'hab' ? '$ de 2025 por habitante' : 'millones de $ de 2025';
  $('#ccTit1').textContent = `${ccNom(c)} (${rg === '08' ? 'Biobío' : 'Ñuble'})`;
  const sc = [{nombre: `${ccNom(c)}, aprobado comunal`, color: cssv(rg === '08' ? '--r08' : '--r16'), tipo: 'barra', puntos: d.anios.map(x => [x, ccVal(c, x)])}];
  if (CC.met === 'hab') sc.push({nombre: `Promedio de las comunas de ${rg === '08' ? 'Biobío' : 'Ñuble'}`, color: cssv('--mute'), tipo: 'linea', puntos: d.anios.map(x => [x, ccTerr(rg, x)])});
  $('#ccG1').innerHTML = `<p class="help" style="margin:0">${u}</p>` + ccGrafico(sc);
  $('#ccG2').innerHTML = `<p class="help" style="margin:0">${u}. Línea llena: lo comunal de sus comunas; segmentada: todo lo aprobado por su CORE (antes de 2019, el del Biobío para ambas).</p>` + ccGrafico([
    {nombre: 'Biobío, comunal', color: cssv('--r08'), tipo: 'linea', puntos: d.anios.map(x => [x, ccTerr('08', x)])},
    {nombre: 'Ñuble, comunal', color: cssv('--r16'), tipo: 'linea', puntos: d.anios.map(x => [x, ccTerr('16', x)])},
    {nombre: 'CORE Biobío, todo', color: cssv('--r08'), tipo: 'linea', guion: true, puntos: d.anios.map(x => [x, ccTerr('08', x, true)])},
    {nombre: 'CORE Ñuble, todo', color: cssv('--r16'), tipo: 'linea', guion: true, puntos: d.anios.map(x => [x, ccTerr('16', x, true)])}], 230);
}

/* ---------- Capítulo: mensaje, pasos del relato en orden y, al final, el resto de los datos ---------- */
const ESPECIAL = {P1: p1HTML, P1BAR: p1barHTML, P2: () => antesDespues(), FLUJOS: flujosHTML, CORECOM: coreComHTML};
function vistaRelato(tok) {
  if (ESPECIAL[tok]) return {html: ESPECIAL[tok](), ancho: tok === 'P1' || tok === 'FLUJOS' || tok === 'CORECOM'};
  if (tok.startsWith('REL:')) return {html: relHTML(tok.slice(4))};
  const [id, k] = tok.split('.');
  const v = IND[id] && IND[id][+k];
  if (!v) return {html: `<div class="card">Vista ${tok} sin datos</div>`};
  return {html: vistaHTML(id, v, +k), ancho: !!v.ancho};
}
function capitulo(id) {
  const m = E.modulos.find(x => x.id === id), pasos = m.pasos || [];
  const usadas = new Set(pasos.flatMap(p => p.vistas));
  const resto = m.indicadores.filter(i => IND[i.id] && i.id !== 'P3')
    .flatMap(i => IND[i.id].map((v, k) => ({id: i.id, v, k}))).filter(x => !usadas.has(`${x.id}.${x.k}`));
  $('#modulo').innerHTML = cabeza(id) + (m.mensaje ? `<div class="mensaje">${T(m.mensaje)}</div>` : '') +
    pasos.map((p, i) => { const vs = p.vistas.map(vistaRelato), an = vs.filter(x => x.ancho), ot = vs.filter(x => !x.ancho);
      return `<section class="paso"><div class="phead"><span class="pnum">${i + 1}</span><h3>${T(p.idea)}</h3></div>
        ${p.texto ? `<p class="ptexto">${T(p.texto)}</p>` : ''}
        ${an.map(x => x.html).join('')}
        ${ot.length ? `<div class="grid ${ot.length > 1 ? 'g2' : ''}" style="margin-top:12px">${ot.map(x => x.html).join('')}</div>` : ''}</section>`; }).join('') +
    (resto.length ? `<details class="mas"><summary>Más datos del capítulo (${resto.length} ${resto.length === 1 ? 'vista' : 'vistas'})</summary>
      <div class="grid g2" style="margin-top:12px">${resto.map(x => vistaHTML(x.id, x.v, x.k)).join('')}</div></details>` : '');
  flujos();
  coreCom();
  montarVistas();
  const det = document.querySelector('#modulo details.mas');
  if (det) det.addEventListener('toggle', () => { if (det.open) Object.values(MAPAS).forEach(mp => mp.invalidateSize()); });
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

/* ---------- Fotos de fondo por capítulo (Wikimedia Commons; crédito y licencia obligatorios) ---------- */
const FOTOS_EXTRA = {
  caracol: {src: 'img/biobio_concepcion_caracol.jpg', lugar: 'Concepción desde el cerro Caracol', autor: 'Cris.tbl', lic: 'CC BY 4.0', licUrl: 'https://creativecommons.org/licenses/by/4.0/', pag: 'https://commons.wikimedia.org/wiki/File:Vista_de_Concepci%C3%B3n.jpg'},
  chacabuco: {src: 'img/biobio_puente_chacabuco.jpg', lugar: 'Puente Chacabuco y río Biobío', autor: 'LuisCG11', lic: 'CC BY-SA 4.0', licUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', pag: 'https://commons.wikimedia.org/wiki/File:Puente_Chacabuco_y_R%C3%ADo_Biob%C3%ADo_-_Wikipaseo_fotogr%C3%A1fico_Concepci%C3%B3n_2019_-_(231).jpg'},
  nevados: {src: 'img/nuble_nevados_chillan.jpg', lugar: 'Nevados de Chillán', autor: 'Dropus', lic: 'CC BY-SA 4.0', licUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', pag: 'https://commons.wikimedia.org/wiki/File:Chillan_10.jpg'},
};
const FOTO_DE = {panorama: FOTOS[2], territorio: FOTOS_EXTRA.caracol, economia: FOTOS[3], vinculos: FOTOS[0],
  coberturas: FOTOS[1], inversion: FOTOS_EXTRA.chacabuco, metodo: FOTOS_EXTRA.nevados};
function fondoCapitulo(v) {
  const f = FOTO_DE[v], el = $('#fondo-cap'), cr = $('#fotocred-cap');
  document.body.classList.toggle('confoto', !!f); document.documentElement.classList.toggle('confoto', !!f);
  if (!f) return;
  el.style.backgroundImage = `url('${f.src}')`;
  cr.innerHTML = `Fondo: ${f.lugar} · foto: <a href="${f.pag}" target="_blank" rel="noopener">${f.autor}</a>, <a href="${f.licUrl}" target="_blank" rel="noopener">${f.lic}</a>, vía Wikimedia Commons (con velo)`;
}

/* ---------- Gráficos interactivos (piezas de la skill grafico-interactivo, sobre el motor propio del portal):
   valor al pasar el mouse, clic para ampliar y descarga PNG (3×) o SVG con título, leyenda y fuente ---------- */
const NSV = 'http://www.w3.org/2000/svg';
function tipDom() { let t = $('#gtip'); if (!t) { t = document.createElement('div'); t.id = 'gtip'; document.body.appendChild(t); } return t; }
document.addEventListener('mouseover', ev => {
  const el = ev.target.closest && ev.target.closest('svg.graf *');
  if (!el) return;
  const tt = el.querySelector(':scope > title');               // el <title> nativo pasa a data-tip (sin la demora del navegador)
  if (tt) { el.dataset.tip = tt.textContent; tt.remove(); }
});
document.addEventListener('mousemove', ev => {
  const el = ev.target.closest && ev.target.closest('svg.graf [data-tip]'), t = tipDom();
  if (!el) { t.style.display = 'none'; return; }
  t.textContent = el.dataset.tip; t.style.display = 'block';
  const x = Math.min(ev.clientX + 14, innerWidth - t.offsetWidth - 8), y = Math.max(8, ev.clientY - t.offsetHeight - 12);
  t.style.left = x + 'px'; t.style.top = y + 'px';
});
function tituloDe(svg) {   // el h3 más cercano antes del gráfico, dentro de su tarjeta
  let n = svg;
  while (n && !n.classList?.contains('card')) {
    let s = n.previousElementSibling;
    while (s) { if (s.matches('h3')) return s.textContent.trim(); const h = [...s.querySelectorAll('h3')].pop(); if (h) return h.textContent.trim(); s = s.previousElementSibling; }
    n = n.parentElement;
  }
  const h = n && n.querySelector('h3'); return h ? h.textContent.trim() : 'Gráfico';
}
function resuelveColor(c) { const m = /var\((--[\w-]+)\)/.exec(c || ''); return m ? cssv(m[1]) : c; }
function leyendaDe(svg) {   // ítems de color (●, ■, ╌) de los .help vecinos del gráfico
  const cont = svg.parentElement, out = [], textos = [];
  cont.querySelectorAll(':scope > .help, :scope > p.help').forEach(h => {
    if (!h.querySelector('span[style*="color"]')) { const t = h.textContent.trim(); if (t && !/^Unidad:/.test(t)) textos.push(t); return; }
    h.innerHTML.split(/ · /).forEach(trozo => { const d = document.createElement('div'); d.innerHTML = trozo;
      const sp = d.querySelector('span[style*="color"]'), col = sp ? resuelveColor(sp.style.color) : cssv('--ink');
      const glifo = sp ? sp.textContent.trim() : ''; if (sp) sp.remove();
      const txt = d.textContent.replace(/\s+/g, ' ').trim(); if (txt) out.push({col, glifo, txt}); });
  });
  return {items: out, textos};
}
function unidadDe(svg) { const c = svg.closest('.card'); const h = c && [...c.querySelectorAll('p.help')].find(p => /^Unidad:/.test(p.textContent.trim()));
  return h ? h.textContent.trim() : (svg.parentElement.querySelector(':scope > p.help')?.textContent.trim() || ''); }
const escX = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* compone un SVG autónomo: título, unidad, el gráfico, la leyenda y la fuente, sobre el fondo de la tarjeta */
function svgCompuesto(svg) {
  const vb = (svg.getAttribute('viewBox') || '0 0 640 300').split(/\s+/).map(Number), W = Math.max(vb[2], 560), P = 18;
  const ink = cssv('--ink'), mute = cssv('--mute'), cpl = Math.floor((W - 2 * P) / 6.4);
  const fondo = document.documentElement.classList.contains('confoto') ? '#151c26' : (cssv('--card') || '#fff');   // sobre foto, el gráfico se dibujó en claro: se baja con fondo oscuro
  const card = svg.closest('.card'), tit = tituloDe(svg), uni = unidadDe(svg), ley = leyendaDe(svg);
  const fuente = (card && card.querySelector('.figfoot')) ? card.querySelector('.figfoot').textContent.replace(/\s+/g, ' ').trim() : '';
  let y = P + 18, partes = [`<text x="${P}" y="${y}" font-size="16" font-weight="600" fill="${ink}">${escX(tit)}</text>`];
  if (uni) { y += 18; partes.push(`<text x="${P}" y="${y}" font-size="11.5" fill="${mute}">${escX(uni)}</text>`); }
  y += 10;
  const c = svg.cloneNode(true); c.removeAttribute('class'); c.setAttribute('x', P); c.setAttribute('y', y);
  c.setAttribute('width', vb[2]); c.setAttribute('height', vb[3]); c.removeAttribute('style');
  c.querySelectorAll('[data-tip]').forEach(n => { const t = document.createElementNS(NSV, 'title'); t.textContent = n.dataset.tip; n.appendChild(t); n.removeAttribute('data-tip'); });
  partes.push(new XMLSerializer().serializeToString(c)); y += vb[3] + 14;
  if (ley.items.length) { let x = P; y += 4;
    ley.items.forEach(it => { const t = `${it.glifo ? it.glifo + ' ' : ''}${it.txt}`, w = t.length * 6.3 + 18;
      if (x + w > W - P && x > P) { x = P; y += 17; }
      partes.push(`<text x="${x}" y="${y}" font-size="11.5" fill="${ink}"><tspan fill="${it.col}">${escX(it.glifo || '●')}</tspan> ${escX(it.txt)}</text>`); x += w; });
    y += 18; }
  ley.textos.forEach(t => partir(t, cpl).forEach(l => { partes.push(`<text x="${P}" y="${y}" font-size="11" fill="${mute}">${escX(l)}</text>`); y += 15; }));
  if (fuente) { y += 2; partir('Fuente: ' + fuente, cpl).forEach(l => { partes.push(`<text x="${P}" y="${y}" font-size="10.5" fill="${mute}">${escX(l)}</text>`); y += 14; }); }
  partes.push(`<text x="${P}" y="${y + 6}" font-size="10" fill="${mute}">Barómetro Biobío–Ñuble · CREASUR, Universidad de Concepción</text>`);
  const H = y + 18;
  return {texto: `<svg xmlns="${NSV}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Inter, 'Segoe UI', Helvetica, Arial, sans-serif">`
    + `<rect width="${W}" height="${H}" fill="${fondo}"/>${partes.join('')}</svg>`, W, H, tit};
}
let LUPA = null;
function lupaDom() {
  let L = $('#lupa'); if (L) return L;
  L = document.createElement('div'); L.id = 'lupa'; L.hidden = true; L.setAttribute('role', 'dialog'); L.setAttribute('aria-modal', 'true');
  L.innerHTML = `<div class="lcaja"><div class="lcab"><b id="ltit"></b><span class="lbtns">
    <button type="button" data-acc="png">Descargar PNG</button><button type="button" data-acc="svg">Descargar SVG</button>
    <button type="button" data-acc="cerrar" aria-label="Cerrar">Cerrar ✕</button></span></div><div id="lcuerpo"></div></div>`;
  L.addEventListener('click', ev => { const b = ev.target.closest('[data-acc]');
    if (b) { const a = b.dataset.acc; if (a === 'png') bajaPNG(); else if (a === 'svg') bajaSVG(); else cierraLupa(); }
    else if (ev.target === L) cierraLupa(); });
  document.body.appendChild(L); return L;
}
function abreLupa(svg) {
  const comp = svgCompuesto(svg), L = lupaDom();
  LUPA = comp; $('#ltit').textContent = comp.tit;
  $('#lcuerpo').innerHTML = comp.texto;
  L.hidden = false; document.body.style.overflow = 'hidden';
}
function cierraLupa() { const L = $('#lupa'); if (L) L.hidden = true; document.body.style.overflow = ''; }
const nomArchivo = () => (LUPA.tit || 'grafico').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 70);
function baja(blob, ext) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nomArchivo() + '.' + ext; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function bajaSVG() { if (LUPA) baja(new Blob([LUPA.texto], {type: 'image/svg+xml;charset=utf-8'}), 'svg'); }
function bajaPNG() { if (!LUPA) return;
  const K = 3, cv = document.createElement('canvas'); cv.width = LUPA.W * K; cv.height = LUPA.H * K;
  const cx = cv.getContext('2d'), img = new Image();
  img.onload = () => { cx.drawImage(img, 0, 0, cv.width, cv.height); cv.toBlob(b => baja(b, 'png')); };
  img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(LUPA.texto)));
}
document.addEventListener('click', ev => {
  const svg = ev.target.closest && ev.target.closest('svg.graf');
  if (!svg || svg.closest('#lupa') || ev.target.closest('button')) return;
  abreLupa(svg);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') cierraLupa(); });

/* al girar el teléfono o cruzar el umbral de 640 px, se redibuja la vista con el ancho de diseño que corresponde */
let ERA_MOVIL = MOVIL();
window.addEventListener('resize', () => { if (MOVIL() !== ERA_MOVIL) { ERA_MOVIL = MOVIL(); nav(location.hash.slice(1) || 'portada'); } });
