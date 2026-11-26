/* Sintonia — telas, fila, aleatório/repetir, curtidas e visualizador */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};
const escapar = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tempo = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const musica = (id) => MUSICAS.find((m) => m.id === id);
const motor = new Motor();

let curtidas = banco.ler('st_curtidas', [3, 9, 13]);
let fila = [], indice = -1, aleatorio = banco.ler('st_aleatorio', false), repetir = banco.ler('st_repetir', 'nao'), tela = { tipo: 'inicio' };
const playlistsComCurtidas = () => [{ id: 'curtidas', nome: 'Músicas Curtidas', desc: 'As músicas que você marcou com ♡.', faixas: curtidas, estilo: 'curtidas' }, ...PLAYLISTS];
const playlist = (id) => playlistsComCurtidas().find((p) => p.id === id);
const capa = (seed, estilo, tam = 200) => `<canvas width="${tam}" height="${tam}" data-seed="${seed}" data-capa="${estilo}"></canvas>`;
const pintarCapas = (raiz = document) => raiz.querySelectorAll('canvas[data-seed]').forEach((c) => desenharCapa(c, +c.dataset.seed, c.dataset.capa));
const seedPl = (p) => [...p.id].reduce((s, c) => s + c.charCodeAt(0), 0);

/* ---------- Telas ---------- */
function irPara(t) { tela = t; renderTela(); $('#principal').scrollTop = 0; $$('.nav-item').forEach((b) => b.toggleAttribute('aria-current', b.dataset.ir === t.tipo)); renderBiblioteca(); }
function renderTela() {
  const el = $('#principal');
  if (tela.tipo === 'inicio') {
    const h = new Date().getHours(), oi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    el.innerHTML = `<section class="saudacao"><h2>${oi}</h2><div class="atalhos">${playlistsComCurtidas().slice(0, 6).map((p) => `<button class="atalho" data-pl="${p.id}">${p.id === 'curtidas' ? '<span class="coracao" style="width:64px;height:64px;display:grid;place-items:center;background:linear-gradient(135deg,#4b2bd6,#c6c3ff);font-size:24px">♥</span>' : capa(seedPl(p), p.estilo, 128)}${escapar(p.nome)}</button>`).join('')}</div></section>
      <section class="secao"><h2>Feitas para você</h2><div class="cards">${PLAYLISTS.map((p) => `<button class="card" data-pl="${p.id}">${capa(seedPl(p), p.estilo)}<b>${escapar(p.nome)}</b><small>${escapar(p.desc)}</small></button>`).join('')}</div></section>
      <section class="secao"><h2>Tocadas recentemente</h2><div class="cards">${MUSICAS.filter((_, i) => i % 3 === 0).map((m) => `<button class="card" data-tocar="${m.id}">${capa(m.id, m.estilo)}<b>${escapar(m.titulo)}</b><small>${escapar(m.artista)}</small></button>`).join('')}</div></section>`;
  } else if (tela.tipo === 'buscar') {
    const q = (tela.q || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const achadas = q ? MUSICAS.filter((m) => norm(m.titulo + ' ' + m.artista).includes(q)) : [];
    el.innerHTML = `<div class="busca-topo"><input type="search" id="q" placeholder="O que você quer ouvir?" value="${escapar(tela.q || '')}" aria-label="Buscar músicas e artistas"></div>
      ${q ? (achadas.length ? `<section class="secao"><h2>Músicas</h2></section>${listaFaixas(achadas.map((m) => m.id), 'busca')}` : `<p class="vazio">Nada encontrado para "${escapar(tela.q)}".</p>`)
        : `<section class="secao"><h2>Navegar por estilo</h2><div class="cards">${Object.entries({ lofi: 'Lo-fi', eletro: 'Eletrônica', synth: 'Synthwave', bossa: 'Bossa' }).map(([k, n]) => `<button class="card" data-estilo="${k}">${capa(k.length * 31, k)}<b>${n}</b><small>${MUSICAS.filter((m) => m.estilo === k).length} músicas</small></button>`).join('')}</div></section>`}`;
    const inp = $('#q'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
    inp.addEventListener('input', (e) => { tela.q = e.target.value; renderTela(); });
  } else if (tela.tipo === 'playlist') {
    const p = tela.id === 'estilo' ? { id: 'estilo', nome: tela.nome, desc: 'Todas as músicas desse estilo.', faixas: MUSICAS.filter((m) => m.estilo === tela.estilo).map((m) => m.id), estilo: tela.estilo } : playlist(tela.id);
    const dur = p.faixas.reduce((s, id) => s + musica(id).dur, 0);
    const c1 = { lofi: '#5b4b8a', eletro: '#0f6b63', synth: '#8a1f4f', bossa: '#7a6410', mix: '#6b2a2a', curtidas: '#3b2b8a' }[p.estilo];
    el.innerHTML = `<section class="hero" style="--c1:${c1}">${p.id === 'curtidas' ? '<span class="coracao" style="width:200px;height:200px;display:grid;place-items:center;border-radius:6px;background:linear-gradient(135deg,#4b2bd6,#c6c3ff);font-size:72px;flex:none">♥</span>' : capa(seedPl(p), p.estilo, 400)}
        <div><small>Playlist</small><h2>${escapar(p.nome)}</h2><p>${escapar(p.desc)}</p><p><small>${p.faixas.length} músicas · ${Math.round(dur / 60)} min</small></p></div></section>
      <div class="acoes-pl"><button class="play-grande" data-tocar-pl="${p.id}" aria-label="Tocar playlist" ${p.faixas.length ? '' : 'disabled'}>▶</button></div>
      ${p.faixas.length ? listaFaixas(p.faixas, p.id) : '<p class="vazio">Curta músicas com ♡ para elas aparecerem aqui.</p>'}`;
    tela.faixas = p.faixas;
  }
  pintarCapas(el); marcarAtual();
}
function listaFaixas(ids, origem) {
  return `<ol class="faixas" data-origem="${origem}">${ids.map((id, i) => { const m = musica(id); return `
    <li class="faixa" data-id="${id}" data-i="${i}" tabindex="0">
      <span class="num"><span>${i + 1}</span><span class="eq"><i></i><i></i><i></i></span></span>
      <span class="t">${capa(m.id, m.estilo, 80)}<span><span class="nome">${escapar(m.titulo)}</span><span class="art">${escapar(m.artista)}</span></span></span>
      <span class="art art-col">${{ lofi: 'Lo-fi', eletro: 'Eletrônica', synth: 'Synthwave', bossa: 'Bossa' }[m.estilo]}</span>
      <button class="like" data-like="${id}" aria-pressed="${curtidas.includes(id)}" aria-label="Curtir ${escapar(m.titulo)}">${curtidas.includes(id) ? '♥' : '♡'}</button>
      <span class="dur">${tempo(m.dur)}</span></li>`; }).join('')}</ol>`;
}
function renderBiblioteca() {
  $('#playlists').innerHTML = playlistsComCurtidas().map((p) => `<li><button class="pl-item${tela.tipo === 'playlist' && tela.id === p.id ? ' ativo' : ''}" data-pl="${p.id}">${p.id === 'curtidas' ? '<span class="coracao">♥</span>' : capa(seedPl(p), p.estilo, 92)}<span><b>${escapar(p.nome)}</b><small>Playlist · ${p.faixas.length} músicas</small></span></button></li>`).join('');
  pintarCapas($('#playlists'));
}
function marcarAtual() {
  const id = fila[indice];
  $$('.faixa').forEach((f) => { f.classList.toggle('atual', +f.dataset.id === id); f.classList.toggle('tocando', +f.dataset.id === id && motor.tocando); });
}

/* ---------- Player ---------- */
function tocarLista(ids, comeco = 0) {
  if (!ids.length) return;
  fila = [...ids]; indice = comeco;
  if (aleatorio) { const atual = fila.splice(comeco, 1)[0]; embaralhar(fila); fila.unshift(atual); indice = 0; }
  tocarAtual(0);
}
const embaralhar = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function tocarAtual(desde = 0) {
  const m = musica(fila[indice]); if (!m) return;
  motor.tocar(m, desde); atualizarPlayer(); banco.salvar('st_ultima', { fila, indice });
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: m.titulo, artist: m.artista, album: 'Sintonia' });
    [['play', alternar], ['pause', alternar], ['nexttrack', proxima], ['previoustrack', anterior]].forEach(([a, f]) => { try { navigator.mediaSession.setActionHandler(a, f); } catch { /* não suportado */ } });
  }
}
function alternar() {
  if (indice < 0) { tocarLista(PLAYLISTS[4].faixas); return; }
  if (motor.tocando) motor.pausar(); else if (motor.musica) motor.tocar(motor.musica, motor.offset >= motor.musica.dur ? 0 : motor.offset); else tocarAtual(0);
  atualizarPlayer();
}
function proxima(auto = false) {
  if (indice < 0) return;
  if (auto && repetir === 'uma') return tocarAtual(0);
  if (indice < fila.length - 1) indice++;
  else if (repetir === 'todas' || !auto) indice = 0;
  else { motor.parar(); atualizarPlayer(); return; }
  tocarAtual(0);
}
function anterior() { if (indice < 0) return; if (motor.posicao > 3) return tocarAtual(0); indice = (indice - 1 + fila.length) % fila.length; tocarAtual(0); }
motor.aoTerminar = () => proxima(true);
function atualizarPlayer() {
  const m = musica(fila[indice]);
  $('#play').textContent = motor.tocando ? '❚❚' : '▶'; $('#play').setAttribute('aria-label', motor.tocando ? 'Pausar' : 'Tocar');
  if (m) {
    $('#p-titulo').textContent = m.titulo; $('#p-artista').textContent = m.artista; $('#t-total').textContent = tempo(m.dur);
    desenharCapa($('#capa-mini'), m.id, m.estilo); $('#p-curtir').setAttribute('aria-pressed', curtidas.includes(m.id)); $('#p-curtir').textContent = curtidas.includes(m.id) ? '♥' : '♡';
    document.title = `${motor.tocando ? '▶ ' : ''}${m.titulo} · ${m.artista} | Sintonia`;
  }
  $('#aleatorio').setAttribute('aria-pressed', aleatorio);
  $('#repetir').setAttribute('aria-pressed', repetir !== 'nao'); $('#repetir').textContent = repetir === 'uma' ? '🔂' : '🔁';
  $('#repetir').setAttribute('aria-label', { nao: 'Repetir: desligado', todas: 'Repetir: todas', uma: 'Repetir: uma' }[repetir]);
  marcarAtual(); renderFila();
}
function renderFila() {
  if ($('#fila-painel').hidden) return;
  $('#fila').innerHTML = fila.map((id, i) => `<li class="${i === indice ? 'atual' : ''}" data-i="${i}">${escapar(musica(id).titulo)} <small>· ${escapar(musica(id).artista)}</small></li>`).join('') || '<li>A fila está vazia.</li>';
}
function curtir(id) {
  curtidas = curtidas.includes(id) ? curtidas.filter((x) => x !== id) : [...curtidas, id]; banco.salvar('st_curtidas', curtidas);
  toast(curtidas.includes(id) ? 'Adicionada às Músicas Curtidas' : 'Removida das Músicas Curtidas');
  atualizarPlayer(); renderBiblioteca();
  if (tela.tipo === 'playlist' && tela.id === 'curtidas') renderTela();
  else $$(`[data-like="${id}"]`).forEach((b) => { b.setAttribute('aria-pressed', curtidas.includes(id)); b.textContent = curtidas.includes(id) ? '♥' : '♡'; });
}

/* ---------- Progresso e visualizador ---------- */
let arrastandoSeek = false;
function quadro() {
  const m = musica(fila[indice]);
  if (m && !arrastandoSeek) { const pos = Math.min(m.dur, motor.posicao); $('#seek').value = (pos / m.dur) * 100; $('#seek').style.setProperty('--p', (pos / m.dur) * 100 + '%'); $('#t-atual').textContent = tempo(pos); }
  const cv = $('#viz'), x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
  if (motor.analisador && motor.tocando) {
    const d = new Uint8Array(motor.analisador.frequencyBinCount); motor.analisador.getByteFrequencyData(d);
    const n = 20, w = cv.width / n;
    for (let i = 0; i < n; i++) { const v = d[i + 1] / 255, h = Math.max(2, v * cv.height); x.fillStyle = `hsl(${358 + i * 2}, 100%, ${55 + v * 15}%)`; x.fillRect(i * w + 1, cv.height - h, w - 2, h); }
  }
  requestAnimationFrame(quadro);
}
$('#seek').addEventListener('input', (e) => { arrastandoSeek = true; const m = musica(fila[indice]); if (!m) return; e.target.style.setProperty('--p', e.target.value + '%'); $('#t-atual').textContent = tempo((e.target.value / 100) * m.dur); });
$('#seek').addEventListener('change', (e) => { arrastandoSeek = false; const m = musica(fila[indice]); if (!m) return; const pos = (e.target.value / 100) * m.dur; if (motor.tocando) motor.tocar(m, pos); else motor.offset = pos; });
function aplicarVolume(v) { motor.volume(v); $('#volume').value = v; $('#volume').style.setProperty('--p', v * 100 + '%'); $('#mudo').textContent = v === 0 ? '🔇' : v < 0.5 ? '🔉' : '🔊'; banco.salvar('st_vol', v); }
let volAntes = 0.7;
$('#volume').addEventListener('input', (e) => aplicarVolume(+e.target.value));
$('#mudo').addEventListener('click', () => { if (motor.vol > 0) { volAntes = motor.vol; aplicarVolume(0); } else aplicarVolume(volAntes || 0.7); });

/* ---------- Eventos ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-like]'); if (t) { e.stopPropagation(); curtir(+t.dataset.like); return; }
  const pl = e.target.closest('[data-pl]'); if (pl) { irPara({ tipo: 'playlist', id: pl.dataset.pl }); return; }
  const est = e.target.closest(".card[data-estilo]"); if (est) { irPara({ tipo: 'playlist', id: 'estilo', estilo: est.dataset.estilo, nome: est.querySelector('b').textContent }); return; }
  const tp = e.target.closest('[data-tocar-pl]'); if (tp) { tocarLista(tela.faixas, 0); return; }
  const um = e.target.closest('[data-tocar]'); if (um) { tocarLista(MUSICAS.filter((m) => m.estilo === musica(+um.dataset.tocar).estilo).map((m) => m.id), MUSICAS.filter((m) => m.estilo === musica(+um.dataset.tocar).estilo).findIndex((m) => m.id === +um.dataset.tocar)); return; }
  const fx = e.target.closest('.faixa'); if (fx) { const ids = [...fx.parentElement.children].map((li) => +li.dataset.id); if (fila[indice] === +fx.dataset.id && motor.musica) alternar(); else tocarLista(ids, +fx.dataset.i); return; }
  const fi = e.target.closest('#fila li[data-i]'); if (fi) { indice = +fi.dataset.i; tocarAtual(0); }
});
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  if (e.code === 'Space') { e.preventDefault(); alternar(); }
  else if (e.key === 'Enter' && e.target.closest('.faixa')) e.target.click();
  else if (e.key === 'ArrowRight' && e.shiftKey) proxima(); else if (e.key === 'ArrowLeft' && e.shiftKey) anterior();
});
$$('.nav-item').forEach((b) => b.addEventListener('click', () => irPara({ tipo: b.dataset.ir })));
$('#play').addEventListener('click', alternar);
$('#proxima').addEventListener('click', () => proxima());
$('#anterior').addEventListener('click', anterior);
$('#aleatorio').addEventListener('click', () => {
  aleatorio = !aleatorio; banco.salvar('st_aleatorio', aleatorio);
  if (aleatorio && fila.length > 1) { const atual = fila.splice(indice, 1)[0]; embaralhar(fila); fila.unshift(atual); indice = 0; }
  toast(aleatorio ? 'Ordem aleatória ligada' : 'Ordem aleatória desligada'); atualizarPlayer();
});
$('#repetir').addEventListener('click', () => { repetir = { nao: 'todas', todas: 'uma', uma: 'nao' }[repetir]; banco.salvar('st_repetir', repetir); atualizarPlayer(); });
$('#p-curtir').addEventListener('click', () => { if (indice >= 0) curtir(fila[indice]); });
$('#abrir-fila').addEventListener('click', () => { $('#fila-painel').hidden = !$('#fila-painel').hidden; renderFila(); });
$('#fechar-fila').addEventListener('click', () => { $('#fila-painel').hidden = true; });

let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800); }

const ultima = banco.ler('st_ultima', null);
if (ultima?.fila?.length) { fila = ultima.fila.filter((id) => musica(id)); indice = Math.min(ultima.indice, fila.length - 1); if (fila.length) motor.musica = musica(fila[indice]); }
aplicarVolume(banco.ler('st_vol', 0.7));
irPara({ tipo: 'inicio' }); atualizarPlayer(); requestAnimationFrame(quadro);
