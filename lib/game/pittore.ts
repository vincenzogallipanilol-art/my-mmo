// ─────────────────────────────────────────────────────────────
// PITTORE — disegna il mondo con la scheda grafica: suolo inclinato, figure in piedi, vento, acqua e foschia
// ─────────────────────────────────────────────────────────────

import { CASELLE_RIQUADRO, RIQUADRO } from "./terreno";

const INCLINAZIONE = (32 * Math.PI) / 180;  // quanto la visuale è inclinata in avanti
const COS = Math.cos(INCLINAZIONE), SEN = Math.sin(INCLINAZIONE);
const LONTANANZA = 1.05;                    // distanza dell'occhio, in altezze di schermo: più è piccola più la prospettiva è forte
const ALTEZZA_EROE = 0.58;                  // punto dello schermo in cui stanno i piedi dell'eroe
const FOGLIO = 4096, FOGLIO_ALTO = 3072;    // misure dell'immagine che raccoglie tutte le figure
const RIQUADRI_IN_MEMORIA = 160;
const DATI = 8;                             // numeri per ogni vertice delle figure: x, y, profondità, u, v, opacità, fruscio, foschia

export type Posto = { x: number; y: number; w: number; h: number };
export type Pittore = ReturnType<typeof creaPittore>;

const VERTICI_SUOLO = `
attribute vec2 angolo; attribute float alto;
uniform vec2 origine, schermo;
uniform float zoom, occhio, sguardo;
varying vec2 v; varying float s, su;
void main() {
  vec2 d = origine + angolo * ${RIQUADRO}.0;
  float w = (occhio - d.y * ${SEN.toFixed(5)}) / occhio;
  su = alto; s = w; v = angolo * ${RIQUADRO}.0;
  vec2 p = vec2(d.x * zoom, d.y * ${COS.toFixed(5)} * zoom - (alto - sguardo) * zoom);
  gl_Position = vec4(p.x * 2.0 / schermo.x, -p.y * 2.0 / schermo.y + ${(1 - ALTEZZA_EROE * 2).toFixed(4)} * w, 0.0, w);
}`;

// I pixel d'acqua hanno la profondità nel canale alfa: lì si muovono onde e schiuma
const PIXEL_SUOLO = `
precision highp float;
uniform sampler2D foto; uniform vec2 mondo; uniform float zoom, tempo, sguardo; uniform vec3 velo;
varying vec2 v; varying float s, su;
void main() {
  vec2 passo = vec2(s, s * s * 1.18) / zoom, i = floor(v + 0.5);
  vec2 p = clamp(i + clamp((v - i) / passo, -0.5, 0.5), 0.5, ${RIQUADRO}.0 - 0.5);
  vec4 c = texture2D(foto, p / ${RIQUADRO}.0);
  if (c.a < 0.97) {
    vec2 m = (floor(v / 2.0) * 2.0 + mondo) * ${((Math.PI * 2) / 1120).toFixed(8)};
    float fondo = clamp((0.95 - c.a) * 2.0, 0.0, 1.0);
    float o = sin(m.x * 9.0 + tempo * 0.9 + sin(m.y * 14.0 + tempo * 0.5) * 1.7) + sin(m.y * 31.0 - tempo * 1.3 + sin(m.x * 17.0 - tempo * 0.4) * 2.1);
    if (o > 1.62) c.rgb += vec3(0.09, 0.12, 0.11);
    else if (o < -1.7) c.rgb -= vec3(0.03, 0.03, 0.02);
    float riva = fondo - 0.035 - 0.03 * sin(tempo * 1.1 + sin(m.x * 5.0) * 2.0 + sin(m.y * 4.0) * 2.0);
    if (riva > 0.0 && riva < 0.014) c.rgb = vec3(0.82, 0.93, 0.89);
  }
  // Chi sta in quota vede le valli sbiadire nella foschia
  float valle = clamp((sguardo - su - 170.0) / 900.0, 0.0, 0.5);
  gl_FragColor = vec4(mix(c.rgb, velo, max(valle, clamp((s - 1.12) * 0.75, 0.0, 0.42) + clamp((s - 1.72) * 1.1, 0.0, 0.5))), 1.0);
}`;

const VERTICI_FIGURE = `
attribute vec3 posto; attribute vec2 dove; attribute vec3 altro;
uniform vec2 schermo;
varying vec2 v; varying vec3 a; varying float s;
void main() {
  v = dove; a = altro; s = posto.z;
  gl_Position = vec4(posto.x * 2.0 / schermo.x - 1.0, 1.0 - posto.y * 2.0 / schermo.y, 0.0, 1.0);
}`;

const PIXEL_FIGURE = `
precision highp float;
uniform sampler2D foto; uniform float tempo; uniform vec3 velo;
varying vec2 v; varying vec3 a; varying float s;
void main() {
  vec2 q = v;
  q.x += a.y * sin(tempo * 2.6 + floor(v.y / 3.0) * 0.55 + floor(v.x / 5.0) * 0.4);
  vec2 i = floor(q + 0.5);
  vec4 c = texture2D(foto, (i + clamp((q - i) * s, -0.5, 0.5)) / vec2(${FOGLIO}.0, ${FOGLIO_ALTO}.0));
  c.rgb = mix(c.rgb, velo * c.a, a.z);
  gl_FragColor = c * a.x;
}`;

// Compila i due programmi di una passata di disegno
function programma(gl: WebGLRenderingContext, vertici: string, pixel: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [tipo, testo] of [[gl.VERTEX_SHADER, vertici], [gl.FRAGMENT_SHADER, pixel]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, testo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error("Grafica:", gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  return p;
}

// Prepara la scheda grafica per un canvas; null se il dispositivo non la offre.
// "altoSuolo" dice quanto è alto il terreno in un punto: posizioni e altezza in pixel disegnati
export function creaPittore(canvas: HTMLCanvasElement, altoSuolo: (x: number, y: number) => number) {
  const contesto = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  if (!contesto) return null;
  const gl = contesto;
  const suolo = programma(gl, VERTICI_SUOLO, PIXEL_SUOLO), figure = programma(gl, VERTICI_FIGURE, PIXEL_FIGURE);
  const quadrato = gl.createBuffer(), punti = gl.createBuffer(), foglio = gl.createTexture();
  // Ogni riquadro è una rete di quadretti, uno per casella: così il suolo può salire e scendere
  const LATI = CASELLE_RIQUADRO + 1, rete = gl.createBuffer(), incroci: number[] = [], maglie: number[] = [];
  for (let j = 0; j < LATI; j++) for (let i = 0; i < LATI; i++) {
    incroci.push(i / CASELLE_RIQUADRO, j / CASELLE_RIQUADRO);
    const n = j * LATI + i;
    if (i < CASELLE_RIQUADRO && j < CASELLE_RIQUADRO) maglie.push(n, n + 1, n + LATI, n + LATI, n + 1, n + LATI + 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, quadrato);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(incroci), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rete);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(maglie), gl.STATIC_DRAW);

  // Imposta come viene letta l'immagine attiva
  const morbida = () => {
    for (const lato of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, lato, gl.CLAMP_TO_EDGE);
    for (const filtro of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filtro, gl.LINEAR);
  };
  gl.bindTexture(gl.TEXTURE_2D, foglio);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FOGLIO, FOGLIO_ALTO, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  morbida();

  // Legge gli indirizzi delle variabili dei programmi
  const u = (p: WebGLProgram, nomi: string[]) => Object.fromEntries(nomi.map((n) => [n, gl.getUniformLocation(p, n)]));
  const uSuolo = u(suolo, ["origine", "schermo", "zoom", "occhio", "mondo", "tempo", "velo", "sguardo"]), uFigure = u(figure, ["schermo", "tempo", "velo"]);
  const aAngolo = gl.getAttribLocation(suolo, "angolo"), aAlto = gl.getAttribLocation(suolo, "alto"), aPosto = gl.getAttribLocation(figure, "posto"), aDove = gl.getAttribLocation(figure, "dove"), aAltro = gl.getAttribLocation(figure, "altro");

  // ── Figure: tutte su un unico foglio, incastrate dove c'è il punto più alto libero ──
  let pieno = false, fissi: Uint16Array | null = null; // se è finito il posto, e quello occupato da ciò che non va mai tolto
  const COLONNA = 16, livelli = new Uint16Array(FOGLIO / COLONNA); // fin dove è occupata ogni colonna del foglio

  // Riserva sul foglio lo spazio per una figura
  function spazio(w: number, h: number): Posto {
    const n = Math.ceil((w + 6) / COLONNA);
    let migliore = 0, y = Infinity;
    for (let c = 0; c + n <= livelli.length; c++) {
      let q = 0;
      for (let i = 0; i < n && q < y; i++) q = Math.max(q, livelli[c + i]);
      if (q < y) { y = q; migliore = c; }
    }
    if (y + h + 6 > FOGLIO_ALTO) { pieno = true; return { x: 0, y: 0, w: 1, h: 1 }; }
    livelli.fill(y + h + 6, migliore, migliore + n);
    return { x: migliore * COLONNA + 3, y: y + 3, w, h };
  }

  // Segna come fisso tutto ciò che è già sul foglio: resterà al suo posto quando si libera il resto
  function fissa() { fissi = livelli.slice(); }

  // Se il foglio è finito toglie tutto tranne le figure fisse e avvisa che vanno ripreparate
  function libera(): boolean {
    if (!pieno || !fissi) return false;
    livelli.set(fissi);
    pieno = false;
    return true;
  }

  // Copia una figura (pixel o tela) nel suo posto sul foglio
  function copia(p: Posto, figura: Uint32Array | HTMLCanvasElement | HTMLImageElement) {
    gl.bindTexture(gl.TEXTURE_2D, foglio);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (figura instanceof Uint32Array) gl.texSubImage2D(gl.TEXTURE_2D, 0, p.x, p.y, p.w, p.h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(figura.buffer, figura.byteOffset, figura.byteLength));
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, p.x, p.y, gl.RGBA, gl.UNSIGNED_BYTE, figura);
  }

  // ── Suolo: un'immagine per riquadro, si riusano quelle dei riquadri più vecchi ──
  type Riquadro = { t: WebGLTexture; alto: WebGLBuffer }; // immagine e altezze agli incroci
  const riquadri = new Map<string, Riquadro>();

  // Carica un riquadro di suolo appena disegnato
  function caricaRiquadro(chiave: string, px: Uint32Array) {
    let t: Riquadro | null = null;
    if (riquadri.size >= RIQUADRI_IN_MEMORIA) { const vecchio = riquadri.keys().next().value!; t = riquadri.get(vecchio)!; riquadri.delete(vecchio); }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const nuovo = !t;
    t = t ?? { t: gl.createTexture()!, alto: gl.createBuffer()! };
    const [c, r] = chiave.split(",").map(Number), lato = RIQUADRO / CASELLE_RIQUADRO, altezze = new Float32Array(LATI * LATI);
    for (let j = 0; j < LATI; j++) for (let i = 0; i < LATI; i++) altezze[j * LATI + i] = altoSuolo(c * RIQUADRO + i * lato, r * RIQUADRO + j * lato);
    gl.bindBuffer(gl.ARRAY_BUFFER, t.alto);
    gl.bufferData(gl.ARRAY_BUFFER, altezze, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, t.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, RIQUADRO, RIQUADRO, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px.buffer));
    if (nuovo) morbida();
    riquadri.set(chiave, t);
  }

  // Butta i riquadri di suolo in un rettangolo, in pixel disegnati: verranno ridisegnati com'è il terreno adesso
  function scorda(x0: number, y0: number, x1: number, y1: number) {
    for (const [k, t] of [...riquadri]) {
      const [c, r] = k.split(",").map(Number);
      if ((c + 1) * RIQUADRO < x0 || c * RIQUADRO > x1 || (r + 1) * RIQUADRO < y0 || r * RIQUADRO > y1) continue;
      gl.deleteTexture(t.t);
      gl.deleteBuffer(t.alto);
      riquadri.delete(k);
    }
  }

  // ── Visuale ──
  let camX = 0, camY = 0, sguardo = 0, zoom = 1, W = 1, H = 1, occhio = 1, tempo = 0;
  let velo: number[] = [0.6, 0.7, 0.72];

  // Imposta la visuale del fotogramma: dove guarda, ingrandimento, ora e colore della foschia
  function inizia(x: number, y: number, ingrandimento: number, ora: number, foschia: number[]) {
    camX = x; camY = y; sguardo = altoSuolo(x, y); zoom = ingrandimento; W = canvas.width; H = canvas.height; occhio = (LONTANANZA * H) / zoom; tempo = ora; velo = foschia;
    gl.viewport(0, 0, W, H);
    gl.clearColor(velo[0] * 0.9, velo[1] * 0.9, velo[2] * 0.9, 1); // il suolo non ancora pronto sembra foschia
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  // Dice quale pezzo di mondo si vede: prima e ultima riga e metà larghezza, in pixel disegnati
  function vista(ingrandimento: number, w: number, h: number) {
    const P = (LONTANANZA * h) / ingrandimento, su = (ALTEZZA_EROE * h) / ingrandimento, giu = ((1 - ALTEZZA_EROE) * h) / ingrandimento;
    const alto = (su * P) / (COS * P - su * SEN), basso = (giu * P) / (COS * P + giu * SEN);
    return { alto, basso, lato: (w / 2 / ingrandimento) * ((P + alto * SEN) / P) };
  }

  // Disegna i riquadri di suolo già pronti tra quelli richiesti
  function disegnaSuolo(elenco: [number, number][]) {
    gl.useProgram(suolo);
    gl.disable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadrato);
    gl.enableVertexAttribArray(aAngolo);
    gl.vertexAttribPointer(aAngolo, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uSuolo.schermo, W, H); gl.uniform1f(uSuolo.zoom, zoom); gl.uniform1f(uSuolo.occhio, occhio); gl.uniform1f(uSuolo.tempo, tempo); gl.uniform1f(uSuolo.sguardo, sguardo); gl.uniform3fv(uSuolo.velo, velo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rete);
    gl.enableVertexAttribArray(aAlto);
    for (const [c, r] of elenco) {
      const k = c + "," + r, t = riquadri.get(k);
      if (!t) continue;
      riquadri.delete(k); riquadri.set(k, t); // appena usato: resta in memoria
      gl.bindTexture(gl.TEXTURE_2D, t.t);
      gl.bindBuffer(gl.ARRAY_BUFFER, t.alto);
      gl.vertexAttribPointer(aAlto, 1, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uSuolo.origine, c * RIQUADRO - camX, r * RIQUADRO - camY);
      gl.uniform2f(uSuolo.mondo, (c % 4) * RIQUADRO, (r % 4) * RIQUADRO);
      gl.drawElements(gl.TRIANGLES, maglie.length, gl.UNSIGNED_SHORT, 0);
    }
  }

  let vertici = new Float32Array(6 * DATI * 1024), n = 0;

  // Mette in coda una figura in piedi, appoggiata al suolo del suo punto: ax e ay sono il punto d'appoggio, vento sposta la cima, fruscio muove le foglie
  function figura(p: Posto, x: number, y: number, ax: number, ay: number, opacita = 1, vento = 0, fruscio = 0, specchio = false, alzata = 0) {
    const dy = y - camY, k = occhio / (occhio - dy * SEN), z = k * zoom, sx = (x - camX) * z + W / 2, sy = dy * COS * z + H * ALTEZZA_EROE - (alzata + altoSuolo(x, y) - sguardo) * z;
    const x0 = sx - (specchio ? p.w - ax : ax) * z, x1 = x0 + p.w * z, y0 = sy - ay * z, y1 = y0 + p.h * z;
    if (x1 + 20 * z < 0 || x0 - 20 * z > W || y1 < 0 || y0 > H) return;
    if (n + 6 * DATI > vertici.length) { const v = new Float32Array(vertici.length * 2); v.set(vertici); vertici = v; }
    const su = vento * z, giu = (-vento * z * (p.h - ay)) / Math.max(1, ay), u0 = specchio ? p.x + p.w : p.x, u1 = specchio ? p.x : p.x + p.w, foschia = Math.max(0, Math.min(0.42, (1 / k - 1.12) * 0.75)) + Math.max(0, Math.min(0.5, (1 / k - 1.72) * 1.1));
    // Scrive un vertice della figura
    const v = (vx: number, vy: number, vu: number, vv: number, fr: number) => {
      vertici[n++] = vx; vertici[n++] = vy; vertici[n++] = z; vertici[n++] = vu; vertici[n++] = vv; vertici[n++] = opacita; vertici[n++] = fr; vertici[n++] = foschia;
    };
    v(x0 + su, y0, u0, p.y, fruscio); v(x1 + su, y0, u1, p.y, fruscio); v(x0 + giu, y1, u0, p.y + p.h, 0);
    v(x0 + giu, y1, u0, p.y + p.h, 0); v(x1 + su, y0, u1, p.y, fruscio); v(x1 + giu, y1, u1, p.y + p.h, 0);
  }

  // Disegna in un colpo solo tutte le figure in coda
  function finisci() {
    gl.useProgram(figure);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, foglio);
    gl.bindBuffer(gl.ARRAY_BUFFER, punti);
    gl.bufferData(gl.ARRAY_BUFFER, vertici.subarray(0, n), gl.DYNAMIC_DRAW);
    const lungo = DATI * 4;
    gl.enableVertexAttribArray(aPosto); gl.vertexAttribPointer(aPosto, 3, gl.FLOAT, false, lungo, 0);
    gl.enableVertexAttribArray(aDove); gl.vertexAttribPointer(aDove, 2, gl.FLOAT, false, lungo, 12);
    gl.enableVertexAttribArray(aAltro); gl.vertexAttribPointer(aAltro, 3, gl.FLOAT, false, lungo, 20);
    gl.uniform2f(uFigure.schermo, W, H); gl.uniform1f(uFigure.tempo, tempo); gl.uniform3fv(uFigure.velo, velo);
    gl.drawArrays(gl.TRIANGLES, 0, n / DATI);
    n = 0;
  }

  // Dice se un riquadro di suolo è già pronto
  const pronto = (c: number, r: number) => riquadri.has(c + "," + r);

  return { spazio, fissa, libera, copia, caricaRiquadro, scorda, pronto, inizia, vista, disegnaSuolo, figura, finisci };
}
