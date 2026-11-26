/* Sintonia — catálogo inventado + músicas geradas ao vivo com Web Audio (sem arquivos de áudio) */

// número pseudoaleatório determinístico: a mesma música toca sempre igual, inclusive ao pular para o meio
function hash(a, b = 0, c = 0) { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

const ESTILOS = {
  lofi: { bpm: [72, 84], escala: [0, 3, 5, 7, 10], onda: 'triangle', pad: 'sine', bateria: 'leve', swing: 0.12, cores: ['#5b4b8a', '#f6a57c'] },
  eletro: { bpm: [118, 128], escala: [0, 2, 3, 5, 7, 8, 10], onda: 'sawtooth', pad: 'square', bateria: 'forte', swing: 0, cores: ['#0f9b8e', '#e8f55b'] },
  synth: { bpm: [96, 108], escala: [0, 2, 3, 5, 7, 9, 10], onda: 'square', pad: 'sawtooth', bateria: 'media', swing: 0, cores: ['#ff3e8a', '#3b1e6e'] },
  bossa: { bpm: [124, 136], escala: [0, 2, 4, 5, 7, 9, 11], onda: 'sine', pad: 'triangle', bateria: 'bossa', swing: 0.05, cores: ['#f2c14e', '#1f7a4d'] }
};
const PROGRESSOES = [[0, 5, 3, 4], [0, 3, 4, 3], [5, 3, 0, 4], [0, 4, 5, 3], [1, 4, 0, 0]];
const M = (id, titulo, artista, estilo, tom, dur) => ({ id, titulo, artista, estilo, tom, dur });
const MUSICAS = [
  M(1, 'Café na janela', 'Nuvem Baixa', 'lofi', 57, 96), M(2, 'Domingo devagar', 'Nuvem Baixa', 'lofi', 53, 104), M(3, 'Chuva fina', 'Lia Moreno', 'lofi', 55, 88), M(4, 'Página em branco', 'Os Ventiladores', 'lofi', 60, 92),
  M(5, 'Pulso', 'Circuito 9', 'eletro', 45, 84), M(6, 'Linha de chegada', 'Circuito 9', 'eletro', 50, 90), M(7, 'Neon de garagem', 'Faixa Bônus', 'eletro', 47, 78), M(8, 'Treino das seis', 'Volt & Vera', 'eletro', 52, 86),
  M(9, 'Avenida 1987', 'Fita Cassete', 'synth', 49, 102), M(10, 'Último ônibus', 'Fita Cassete', 'synth', 54, 94), M(11, 'Letreiro', 'Noite Alta', 'synth', 51, 98), M(12, 'Retrovisor', 'Noite Alta', 'synth', 56, 90),
  M(13, 'Brisa de março', 'Trio Maré', 'bossa', 55, 100), M(14, 'Esquina do sol', 'Trio Maré', 'bossa', 57, 92), M(15, 'Rede na varanda', 'Joana Lis', 'bossa', 53, 96), M(16, 'Calçadão', 'Joana Lis', 'bossa', 58, 88)
];
const PLAYLISTS = [
  { id: 'manha', nome: 'Manhã Tranquila', desc: 'Lo-fi para trabalhar e estudar sem pressa.', faixas: [1, 2, 3, 4, 15], estilo: 'lofi' },
  { id: 'energia', nome: 'Energia Total', desc: 'Batidas eletrônicas para treinar ou acordar de vez.', faixas: [5, 6, 7, 8], estilo: 'eletro' },
  { id: 'noite', nome: 'Noite na Cidade', desc: 'Synthwave com cheiro de anos 80.', faixas: [9, 10, 11, 12, 7], estilo: 'synth' },
  { id: 'brasil', nome: 'Brasilidades', desc: 'Bossa inventada para um fim de tarde.', faixas: [13, 14, 15, 16], estilo: 'bossa' },
  { id: 'mix', nome: 'Mix do Dia', desc: 'Um pouco de tudo, escolhido para você.', faixas: [3, 9, 13, 5, 10, 16, 2], estilo: 'mix' }
];

/* ---------- Capas desenhadas ---------- */
function desenharCapa(cv, seed, estilo) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height;
  const [c1, c2] = (ESTILOS[estilo] || { cores: ['#ff5a5f', '#2b2b6b'] }).cores;
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const r = (k) => hash(seed, k);
  x.globalAlpha = 0.35;
  for (let i = 0; i < 6; i++) {
    x.fillStyle = i % 2 ? '#ffffff' : '#000000'; x.beginPath();
    const tipo = Math.floor(r(i * 7) * 3), cx = r(i * 7 + 1) * w, cy = r(i * 7 + 2) * h, s = (0.15 + r(i * 7 + 3) * 0.4) * w;
    if (tipo === 0) x.arc(cx, cy, s / 2, 0, Math.PI * 2);
    else if (tipo === 1) { x.save(); x.translate(cx, cy); x.rotate(r(i * 7 + 4) * 3); x.rect(-s / 2, -s / 8, s, s / 4); x.restore(); }
    else { x.moveTo(cx, cy - s / 2); x.lineTo(cx + s / 2, cy + s / 2); x.lineTo(cx - s / 2, cy + s / 2); }
    x.fill();
  }
  x.globalAlpha = 1;
}

/* ---------- Motor de áudio ---------- */
class Motor {
  constructor() { this.ctx = null; this.tocando = false; this.musica = null; this.offset = 0; this.inicio = 0; this.proxPasso = 0; this.timer = null; this.vol = 0.7; this.aoTerminar = null; }
  iniciarCtx() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createGain(); this.master.gain.value = this.vol;
    this.analisador = this.ctx.createAnalyser(); this.analisador.fftSize = 64;
    this.comp = this.ctx.createDynamicsCompressor();
    this.master.connect(this.comp).connect(this.analisador).connect(this.ctx.destination);
    // ruído reaproveitado para a bateria
    const n = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.5, this.ctx.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.ruido = n;
  }
  get posicao() { return this.tocando ? this.offset + (this.ctx.currentTime - this.inicio) : this.offset; }
  tocar(musica, desde = 0) {
    this.iniciarCtx(); this.ctx.resume?.();
    this.parar(false); this.musica = musica; this.offset = desde; this.inicio = this.ctx.currentTime + 0.05;
    const e = ESTILOS[musica.estilo]; this.bpm = Math.round(e.bpm[0] + hash(musica.id, 99) * (e.bpm[1] - e.bpm[0]));
    this.passo = 60 / this.bpm / 2; // colcheia
    this.proxPasso = Math.ceil(desde / this.passo);
    this.tocando = true;
    this.timer = setInterval(() => this.agendar(), 25); this.agendar();
  }
  pausar() { if (!this.tocando) return; this.offset = this.posicao; this.parar(false); }
  parar(zerar = true) { clearInterval(this.timer); this.tocando = false; if (zerar) this.offset = 0; this.ativos?.forEach((n) => { try { n.stop(); } catch { /* já parou */ } }); this.ativos = []; }
  volume(v) { this.vol = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  agendar() {
    const m = this.musica, e = ESTILOS[m.estilo];
    while (true) {
      const tMusica = this.proxPasso * this.passo;
      if (tMusica >= m.dur) { const fim = this.inicio + (m.dur - this.offset); if (this.ctx.currentTime >= fim) { this.parar(false); this.offset = m.dur; this.aoTerminar?.(); } return; }
      const quando = this.inicio + (tMusica - this.offset) + (this.proxPasso % 2 ? e.swing * this.passo : 0);
      if (quando > this.ctx.currentTime + 0.2) return;
      if (quando >= this.ctx.currentTime - 0.01) this.passoMusical(this.proxPasso, quando, m, e);
      this.proxPasso++;
    }
  }
  nota(freq, t, dur, tipo, vol, ataque = 0.01) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    o.type = tipo; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = tipo === 'sine' ? 6000 : 2200;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
    (this.ativos ||= []).push(o); if (this.ativos.length > 200) this.ativos.splice(0, 100);
  }
  percussao(t, tipo) {
    const c = this.ctx;
    if (tipo === 'bumbo') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.3); return; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido;
    f.type = tipo === 'caixa' ? 'bandpass' : 'highpass'; f.frequency.value = tipo === 'caixa' ? 1800 : 7000;
    const dur = tipo === 'caixa' ? 0.18 : tipo === 'chocalho' ? 0.06 : 0.04, vol = tipo === 'caixa' ? 0.45 : 0.15;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + dur + 0.02);
  }
  passoMusical(p, t, m, e) {
    const freq = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const compasso = Math.floor(p / 8), noCompasso = p % 8;
    const prog = PROGRESSOES[Math.floor(hash(m.id, 7) * PROGRESSOES.length)];
    const grau = prog[compasso % 4], esc = e.escala;
    const notaEsc = (g, oit = 0) => m.tom + esc[((g % esc.length) + esc.length) % esc.length] + 12 * (oit + Math.floor(g / esc.length));
    const parte = Math.floor(compasso / 8) % 3; // muda a intensidade a cada 8 compassos
    const finalizando = p * this.passo > m.dur - 4;
    // acorde no começo do compasso
    if (noCompasso === 0) [0, 2, 4].forEach((k) => this.nota(freq(notaEsc(grau + k, 1)), t, this.passo * 8 * 0.95, e.pad, 0.045, 0.08));
    // baixo
    if (noCompasso % (e.bateria === 'forte' ? 2 : 4) === 0 || (e.bateria === 'bossa' && noCompasso === 3)) this.nota(freq(notaEsc(grau, -1)), t, this.passo * 1.8, 'triangle', 0.22);
    // melodia
    if (!finalizando && parte !== 2 && hash(m.id, p, 3) < (e.bateria === 'leve' ? 0.4 : 0.55)) {
      const g = Math.floor(hash(m.id, Math.floor(p / 2), 5) * 7) - 1 + grau;
      this.nota(freq(notaEsc(g, 2)), t, this.passo * (1 + Math.floor(hash(m.id, p, 9) * 3)), e.onda, 0.07);
    }
    // bateria
    if (finalizando) return;
    const b = e.bateria;
    if (b === 'forte') { if (noCompasso % 2 === 0) this.percussao(t, 'bumbo'); if (noCompasso === 2 || noCompasso === 6) this.percussao(t, 'caixa'); this.percussao(t, 'chimbal'); }
    else if (b === 'media') { if (noCompasso === 0 || noCompasso === 4) this.percussao(t, 'bumbo'); if (noCompasso === 2 || noCompasso === 6) this.percussao(t, 'caixa'); if (noCompasso % 2) this.percussao(t, 'chimbal'); }
    else if (b === 'leve') { if (noCompasso === 0 || noCompasso === 5) this.percussao(t, 'bumbo'); if (noCompasso === 4) this.percussao(t, 'caixa'); if (noCompasso % 2 === 0) this.percussao(t, 'chimbal'); }
    else { if ([0, 3, 4, 7].includes(noCompasso)) this.percussao(t, 'bumbo'); this.percussao(t, 'chocalho'); if ([2, 5].includes(noCompasso)) this.percussao(t, 'caixa'); }
  }
}
