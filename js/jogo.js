// Junta tudo: carregamento, câmera, toque, laço do jogo
import * as T from './vendor/three.module.min.js';
import { Jogo, le, herda, reais } from './economia.js';
import { LOTES, CENTRO, FORNECEDOR, MZ } from './malha.js';
import { altura, terra } from './mapa.js';
import { Atlas } from './atlas.js';
import { Ceu, U, sombraSuave } from './ceu.js';
import { Agua } from './agua.js';
import { Jets } from './jet.js';
import { Fundo } from './fundo.js';
import { onda } from './mar.js';
import { Efeitos } from './efeitos.js';
import { monta } from './cidade.js';
import { Predios } from './predios.js';
import { Veiculos } from './veiculos.js';
import { Rua } from './rua.js';
import { carregaGente } from './pessoa.js';
import { carregaArvores } from './arvores.js';
import { carregaMateriais, carregaObjetos, sobe } from './materiais.js';
import { carregaModelos } from './modelos.js';
import { carregaLoja } from './loja.js';
import { UI } from './ui.js';

const $ = id => document.getElementById(id), CHAVE = 'imperio-v2', par = new URLSearchParams(location.search);
const guarda = { le: k => { try { return localStorage.getItem(k); } catch { return null; } }, poe: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sem armazenamento: joga sem salvar */ } } };
const QUAL = {
  alta: { nuvem: 768, faixas: 40, sombra: 4096, nS: 16, reflexo: 0.6, msaa: 4, ao: 14, vol: 22, movimento: 1, bloom: 1, bosque: 25, arvores: 5000, gente: 110, escala: 1.5, fino: 1 },
  media: { nuvem: 512, faixas: 40, sombra: 2048, nS: 10, reflexo: 0.4, msaa: 2, ao: 8, vol: 12, movimento: 1, bloom: 1, bosque: 10, arvores: 2600, gente: 70, escala: 1.25, fino: 1 },
  baixa: { nuvem: 256, faixas: 24, sombra: 2048, nS: 6, reflexo: 0, msaa: 0, ao: 5, vol: 0, movimento: 0, bloom: 0, bosque: -30, arvores: 1000, gente: 30, escala: 1, placa: 1024 },
  minima: { nuvem: 128, faixas: 16, sombra: 1024, nS: 4, reflexo: 0, msaa: 0, ao: 4, vol: 0, movimento: 0, bloom: 0, bosque: -50, arvores: 500, gente: 14, escala: 0.75, placa: 512 },
};
// celular sem memória fecha a página sem avisar. A marca só sai depois de um tempo de jogo: se ainda está aqui, a última abertura morreu, e esta desce um degrau
const escolhida = [par.get('q'), guarda.le('imperio-q')].find(k => QUAL[k]) || (matchMedia('(pointer:coarse)').matches ? 'baixa' : 'alta');
const caiu = guarda.le('imperio-abrindo') && escolhida !== 'minima', nomeQ = caiu ? { alta: 'media', media: 'baixa', baixa: 'minima' }[escolhida] : escolhida, q = QUAL[nomeQ];
if (caiu) guarda.poe('imperio-q', nomeQ); guarda.poe('imperio-abrindo', '1'); let perdeu = false; const abriu = () => { if (!perdeu) guarda.poe('imperio-abrindo', null); };
sombraSuave.n = q.nS;

function progresso(v, t) { $('cargaB').style.transform = `scaleX(${v})`; if (t) $('cargaT').textContent = t; return new Promise(r => setTimeout(r)); }

async function inicia() {
  const R = new T.WebGLRenderer({ canvas: $('tela'), antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; R.setClearColor(0, 0); R.info.autoReset = false;
  let feito = 0; const nomes = ['capim', 'terra', 'folhas', 'onda_n', 'ruido', 'mata', 'ramo', 'casca', 'casca_n', 'arvore_longe', 'recife', 'recife_n'], total = nomes.length + 7, anda = x => (progresso(++feito / total * 0.7), x), tex = {};
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 3, 9000), ceu = new Ceu(R, cena, q);
  const L = new T.TextureLoader();
  const [modelos, { jet, ...barcos }, pessoas, arvores, objetos, loja] = await Promise.all([
    carregaModelos('carros').then(anda), carregaModelos('barcos').then(anda),
    carregaGente(R, nomeQ !== 'alta').then(anda), carregaArvores().then(anda), carregaObjetos(R, q.placa).then(anda), carregaLoja(R, nomeQ !== 'alta').then(anda), carregaMateriais(R, nomeQ === 'alta' ? 1024 : 512).then(anda), ceu.carrega('').then(anda), document.fonts.load('600 20px Sofia').catch(() => {}),
    ...nomes.map(async n => { const t = anda(await L.loadAsync(`tex/${n}.webp`)); t.wrapS = t.wrapT = /folhas|ramo|arvore/.test(n) ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (!/_n$|ruido/.test(n)) t.colorSpace = T.SRGBColorSpace; tex[n] = sobe(R, t); }),
  ]);
  U.uRuido.value = tex.ruido;
  await progresso(0.75, 'Levantando a cidade');
  const salvo = le(guarda.le(CHAVE)), antigo = salvo || guarda.le('imperio-herdado') ? 0 : herda(guarda.le('imperio-v1')), jogo = new Jogo(salvo);
  if (antigo) { jogo.e.caixa += antigo; guarda.poe('imperio-herdado', '1'); jogo.avisa(`A cidade é outra. Seu jogo anterior virou ${reais(antigo)} em caixa`, 'bom'); }
  if (caiu) jogo.avisa('O jogo fechou sozinho da última vez, então abri com a imagem mais leve. Dá para trocar em Ajustes', 'ruim');
  await progresso(0.8, 'Chamando os moradores');
  const cidade = Object.assign(monta(cena, tex, q, arvores, objetos, barcos), { loja }), agua = new Agua(cena, tex.onda_n, q), predios = new Predios(cena, cidade, q), veic = new Veiculos(cena, modelos, cidade, q), rua = new Rua(cena, jogo, cidade, predios, veic, pessoas, q), ef = new Efeitos(R, q), jets = new Jets(cena, jet), fundo = new Fundo(cena, q, tex);
  agua.esconde.push(...rua.povo.malhas, veic.farol, ...veic.tipos, ...veic.medios, ...veic.longe, cidade.pocas, predios.marca);
  predios.atualiza(jogo);

  // câmera do mapa: alvo suavizado. Na rua quem manda é rua.js
  let mapa = false;
  const A = { x: 10, z: -78, d: innerWidth < 760 ? 330 : 270, g: 0.42, i: 0.36 }, C = { ...A }, foco = new T.Vector3();
  const limita = () => { A.x = Math.min(1250, Math.max(-1250, A.x)); A.z = Math.min(700, Math.max(MZ - 120, A.z)); A.d = Math.min(1500, Math.max(28, A.d)); A.i = Math.min(1.35, Math.max(0.07, A.i)); };
  const poeCam = dt => {
    if (!mapa) { const g = rua.cam.g, u = rua.dirige || rua.pilota ? 45 : 34; rua.camera(cam, dt, ef.novo); foco.set(rua.p.x - Math.sin(g) * u, 0, rua.p.z - Math.cos(g) * u); return; }
    limita(); const k = 1 - Math.exp(-dt * 9); for (const c in A) C[c] += (A[c] - C[c]) * k;
    foco.set(C.x, altura(C.x, C.z) > 0 ? altura(C.x, C.z) : 0, C.z);
    cam.position.set(C.x + Math.sin(C.g) * Math.cos(C.i) * C.d, foco.y + Math.sin(C.i) * C.d + 2, C.z + Math.cos(C.g) * Math.cos(C.i) * C.d);
    cam.position.y = Math.max(cam.position.y, altura(cam.position.x, cam.position.z) + 4); cam.lookAt(foco.x, foco.y + 3, foco.z); cam.updateMatrixWorld();
  };
  let escala = Math.min(devicePixelRatio, q.escala * (innerWidth * innerHeight < 5e5 ? 1.4 : 1)), nSombra = 0; // tela de celular tem poucos pontos: dá para desenhar mais fino
  let abre = 0; // a lente abre um pouco na corrida
  const lente = () => { cam.aspect = innerWidth / innerHeight; cam.fov = mapa ? 36 : (cam.aspect < 1 ? 66 : 54) + abre; cam.near = mapa ? 3 : 0.25; cam.updateProjectionMatrix(); };
  const verMapa = v => { mapa = v; tec.clear(); if (v) Object.assign(A, { x: rua.p.x, z: rua.p.z, d: Math.max(150, A.d) }), Object.assign(C, A); lente(); ef.novo = true; document.body.classList.toggle('mapa', v); $('mapa').textContent = v ? 'Voltar à rua' : 'Mapa'; };
  const tamanho = () => {
    R.setPixelRatio(escala); R.setSize(innerWidth, innerHeight, false); lente();
    const v = R.getDrawingBufferSize(new T.Vector2()); ef.tamanho(v.x, v.y); agua.tamanho(v.x, v.y);
  };
  addEventListener('resize', tamanho); tamanho();

  // seleção de lote: caixa em volta do terreno, da altura do que há nele
  const raio = new T.Raycaster(), cx = new T.Box3(), pt = new T.Vector3();
  const loteEm = (x, y) => {
    raio.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), cam); let m = null, md = 1e9;
    for (const l of LOTES) { const p = jogo.e.lotes[l.id], h = p?.tipo || jogo.bolsa.donoDe(l.id) ? 9 : 1; cx.min.set(l.x - 15, 0, l.z - 13.5); cx.max.set(l.x + 15, h, l.z + 13.5); if (raio.ray.intersectBox(cx, pt)) { const d = pt.distanceTo(cam.position); if (d < md) { md = d; m = l.id; } } }
    // a corretora, o distribuidor e o cais também respondem ao toque
    for (const [aba, x0, x1, z0, z1, h] of [['bolsa', CENTRO.x - 30, CENTRO.x + 30, CENTRO.z - 26, CENTRO.z + 26, 16], ['mercado', FORNECEDOR.x - 30, FORNECEDOR.x + 30, FORNECEDOR.z - 40, FORNECEDOR.z + 13, 12], ['porto', -190, 190, -38, 0, 8]]) { cx.min.set(x0, 0, z0); cx.max.set(x1, h, z1); if (raio.ray.intersectBox(cx, pt)) { const d = pt.distanceTo(cam.position); if (d < md) { md = d; m = aba; } } }
    return m;
  };
  const salva = () => { if (!apagando) guarda.poe(CHAVE, jogo.salva()); }; let apagando = false;
  const ui = new UI(jogo, {
    q: nomeQ, seleciona: id => {
      predios.destaca(mapa ? id : null); const l = LOTES[id];
      // no celular o painel cobre a metade de baixo: leva o lote para a parte livre da tela
      if (l && mapa && innerWidth < 760) { A.x = l.x + Math.sin(A.g) * A.d * 0.25; A.z = l.z + Math.cos(A.g) * A.d * 0.25; }
    }, mudou: () => { predios.atualiza(jogo); salva(); },
    qualidade: k => { guarda.poe('imperio-q', k); salva(); location.search = ''; if (!location.search) location.reload(); }, dorme: () => dorme(), rua, npes: pessoas.length, onde: (x, z) => { if (!mapa) verMapa(true); A.x = x; A.z = z; A.d = 170; }, novo: () => { apagando = true; guarda.poe(CHAVE, null); location.reload(); },
  });

  const atlas = new Atlas(jogo, rua, { ficha: id => ui.abre(null, id), aba: a => ui.abre(a), aerea: () => verMapa(true) });
  const dorme = i => { $('sono').hidden = false; ui.abre(null); setTimeout(() => { jogo.dorme(i); ef.novo = true; predios.atualiza(jogo); ui.pinta(true); salva(); setTimeout(() => $('sono').hidden = true, 300); }, 350); };
  const age = () => { const a = !mapa && rua.acao(); if (!a) return; const [, t, v] = a; if (t === 'carro') { rua.entra(); ui.abre(null); } else if (t === 'sai') rua.sai(); else if (t === 'jet') { rua.sobe(); ui.abre(null); } else if (t === 'desce') rua.desce(); else if (t === 'aluga') { const r = jogo.e.jet?.meu ? null : jogo.alugaJet(); if (r) ui.aviso(r, 'ruim'); else { rua.sobe(true); ui.abre(null); } } else if (t === 'mergulha') rua.mergulha(); else if (t === 'emerge') { rua.sub = false; } else if (t === 'dorme') dorme(v); else if (t === 'aba') ui.abre(ui.aba === v ? null : v); else ui.abre(null, ui.lote === v ? null : v); };
  $('acao').onclick = age; $('mapa').onclick = () => mapa ? verMapa(false) : atlas.abre();

  // toque e mouse
  const tela = $('tela'), dedos = new Map(), manche = { id: null, x: 0, y: 0 }; let andou = 0, gira = false, beliscao = 0;
  tela.addEventListener('contextmenu', e => e.preventDefault());
  tela.addEventListener('pointerdown', e => {
    tela.setPointerCapture(e.pointerId); if (document.activeElement !== document.body) document.activeElement.blur();
    // na rua, com o dedo, o lado esquerdo vira manche e o direito gira a câmera
    if (!mapa && e.pointerType === 'touch' && manche.id === null && e.clientX < innerWidth * 0.45) { Object.assign(manche, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); const m = $('manche'); m.hidden = false; m.style.translate = `${e.clientX}px ${e.clientY}px`; m.firstElementChild.style.translate = '0 0'; return; }
     dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) { andou = 0; gira = e.button === 2 || e.shiftKey; } else andou = 99; beliscao = 0; tela.classList.add('arrasta'); });
  tela.addEventListener('pointermove', e => {
    if (e.pointerId === manche.id) { let x = (e.clientX - manche.ox) / 52, y = (e.clientY - manche.oy) / 52; const l = Math.max(1, Math.hypot(x, y)); manche.x = x / l; manche.y = y / l; $('manche').firstElementChild.style.translate = `${manche.x * 36}px ${manche.y * 36}px`; return; }
    const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; andou += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY; if (!mapa) { if (dedos.size === 1) { rua.cam.g -= dx * 0.0052; rua.cam.i += dy * 0.0038; rua.mexeu = 0; } return; } if (andou < 6) return;
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (beliscao) A.d *= beliscao / d; beliscao = d; A.g -= dx * 0.0025; A.i += dy * 0.002; }
    else if (gira) { A.g -= dx * 0.005; A.i += dy * 0.004; }
    else { const k = C.d * 0.0011 * 900 / innerHeight, f = k / Math.max(0.35, Math.sin(C.i)), s = Math.sin(C.g), c = Math.cos(C.g); A.x -= dx * k * c + dy * f * s; A.z -= -dx * k * s + dy * f * c; }
  });
  const solta = e => { if (e.pointerId === manche.id) { Object.assign(manche, { id: null, x: 0, y: 0 }); $('manche').hidden = true; return; } if (!dedos.delete(e.pointerId)) return; beliscao = 0; if (!dedos.size) { tela.classList.remove('arrasta'); if (e.type === 'pointerup' && andou < 6 && !gira && mapa) { const l = loteEm(e.clientX, e.clientY); typeof l === 'string' ? ui.abre(l) : ui.abre(null, l === ui.lote ? null : l); } } };
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
  tela.addEventListener('wheel', e => { e.preventDefault(); (mapa ? A : rua.cam).d *= Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0014); }, { passive: false });
  const tec = new Set(), livre = e => !/SELECT|INPUT/.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey;
  addEventListener('keydown', e => { if (!livre(e)) return; if (e.code === 'Space' && !mapa && rua.nado > 0.5) { e.preventDefault(); tec.add('Space'); } else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); ui.velocidade(ui.vel ? 0 : 1); } else if (e.code === 'Escape') atlas.aberto ? atlas.fecha() : ui.abre(null); else if (e.code === 'KeyM' && !e.repeat) mapa ? verMapa(false) : atlas.aberto ? atlas.fecha() : atlas.abre(); else if (atlas.aberto) return; else if ((e.code === 'KeyE' || e.code === 'KeyF') && !mapa) { if (!e.repeat) age(); } else tec.add(e.code); });
  addEventListener('keyup', e => tec.delete(e.code)); addEventListener('blur', () => tec.clear());
  const teclado = dt => {
    const e = (a, b) => (tec.has(a) || tec.has(b) ? 1 : 0);
    if (!mapa) { rua.passo(dt, e('KeyD', 'ArrowRight') - e('KeyA', 'ArrowLeft') + manche.x, e('KeyW', 'ArrowUp') - e('KeyS', 'ArrowDown') - manche.y, tec.has('ShiftLeft') || tec.has('ShiftRight') || Math.hypot(manche.x, manche.y) > 0.97, tec.has('KeyC'), tec.has('Space') - tec.has('KeyC')); const f = rua.dirige || rua.pilota ? Math.min(9, Math.abs(rua.vel) * 0.3) : Math.max(0, rua.amp - 3) * 2.2; if (Math.abs(f - abre) > 0.05) { abre += (f - abre) * Math.min(1, dt * 4); lente(); } return; }
    const v = C.d * dt * 0.8, x = e('KeyD', 'ArrowRight') - e('KeyA', 'ArrowLeft'), y = e('KeyS', 'ArrowDown') - e('KeyW', 'ArrowUp'), s = Math.sin(C.g), c = Math.cos(C.g);
    A.x += (x * c + y * s) * v; A.z += (-x * s + y * c) * v; A.g += (e('KeyE') - e('KeyQ')) * dt * 1.4; A.i += (e('KeyR') - e('KeyF')) * dt * 0.8;
  };

  // laço
  let t = 0, tUI = 0, tSalva = 0, ant = 0, lento = 0, media = 1 / 60, horaFixa = par.has('hora') ? +par.get('hora') : null;
  const proj = new T.Vector3();
  let molha = true; // o primeiro quadro é embaixo d'água, atrás da tela de carga: prepara os materiais do mergulho
  const desenha = dt => {
    t += dt; U.uT.value = t; poeCam(dt);
    ceu.hora(horaFixa ?? jogo.hora); const r = mapa ? Math.min(520, Math.max(70, C.d * 0.95)) : 62; const { x: cX, y: cY, z: cZ } = cam.position, ag = !mapa && cY < 1.5 && terra(cX, cZ) < 2 ? onda(cX, cZ, t) : -99, sub = molha || cY < ag; ef.sub = sub ? ag : undefined; agua.teto.visible = sub; agua.m.visible = !sub; agua.u.uAqui.value.set(cX, cZ); fundo.atualiza(sub, cam, t, rua.p); rua.pedras = fundo.pedras; rua.ator.molhado(sub || mapa ? 0 : rua.nado, rua.nivel); ceu.segue(foco, Math.pow(1.25, Math.ceil(Math.log(r) / Math.log(1.25))));
    cidade.atualiza(cam, t); jets.atualiza(jogo.e.jet?.x !== undefined && jogo.e.jet, t, cam); for (const g of rua.gotas.splice(0)) agua.respinga(...g); agua.mexe(R, dt, mapa ? foco : rua.p, rua.corpos()); predios.perto(cam); ceu.nuvens(false); veic.meuCarro(jogo.e.carro); veic.atualiza(jogo, t, dt * Math.max(ui.vel, ui.vel ? 1 : 0), mapa ? foco : rua.p, mapa ? Math.max(260, C.d * 1.5) : 420, rua.dirige ? jogo.e.carro : null, cam); R.info.reset();
    R.shadowMap.needsUpdate = R.shadowMap.autoUpdate = !q.placa || !(nSombra++ % 2); // nas qualidades leves, sombra quadro sim, quadro não
    if (mapa || terra(rua.p.x, rua.p.z) < 190) agua.reflete(R, cena, cam); ef.pinta(cena, cam, ceu, dt);
    ui.etiquetas((l, y = 17) => { proj.set(l.x, y, l.z).project(cam); return mapa && proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1 && C.d < 520 ? [(proj.x + 1) / 2 * innerWidth, (1 - proj.y) / 2 * innerHeight] : null; });
  };
  const quadro = ms => {
    requestAnimationFrame(quadro); const bruto = (ms - ant) / 1000; ant = ms; if (document.hidden || bruto <= 0) return; const dt = Math.min(0.1, bruto);
    teclado(dt); rua.gente(ui.vel ? dt : 0, mapa ? foco : rua.p, cam, true); if (ui.vel) jogo.tick(dt * ui.vel); desenha(dt);
    if ((tUI += dt) > 0.25) { tUI = 0; predios.atualiza(jogo); ui.pinta(); const a = !mapa && rua.acao(), b = $('acao'); b.hidden = !a; if (a && b.lastElementChild.textContent !== a[0]) b.lastElementChild.textContent = a[0]; }
    atlas.radar(!mapa, dt); { const f = $('folego'), v = !mapa && !rua.dirige && !rua.pilota && rua.ar < 0.995; if (f.hidden === v) f.hidden = !v; if (v) { f.lastElementChild.firstElementChild.style.transform = `scaleX(${rua.ar.toFixed(3)})`; f.classList.toggle('baixo', rua.ar < 0.25); } }
    if ((tSalva += dt) > 10) { tSalva = 0; salva(); abriu(); }
    // mantém a fluidez baixando a resolução quando o aparelho não acompanha
    media += (dt - media) * 0.04; if (!par.has('fixo') && t > 4 && media > 1 / 32 && (lento += dt) > 2.5 && escala > 0.6) { escala = Math.max(0.6, escala * 0.84); tamanho(); lento = 0; media = 1 / 45; } else if (media < 1 / 40) lento = 0;
  };
  addEventListener('visibilitychange', () => { if (document.hidden) { salva(); abriu(); } }); addEventListener('pagehide', () => { salva(); abriu(); });
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); salva(); perdeu = true; guarda.poe('imperio-abrindo', '1'); location.reload(); });

  await progresso(0.88, 'Acendendo o céu');
  ceu.hora(horaFixa ?? jogo.hora); ceu.nuvens(true); ceu.hEnv = null; Object.assign(C, A); desenha(0.016); molha = false; desenha(0.016); ceu.hEnv = null;
  await progresso(1); $('hud').hidden = false; ui.pinta(true); $('carga').style.opacity = 0; setTimeout(() => $('carga').remove(), 500);
  if (par.has('teste')) window.J = { U, jogo, rua, cena, cidade, veic, ef, atlas, verMapa, age, fundo, agua, passa: (n, x = 0, z = 0, k, v) => { for (let i = 0; i < n; i++) { rua.passo(0.033, x, z, k, false, v); rua.gente(0.033, rua.p, cam, true); } }, A, C, R, ceu, ui, predios, desenha, cam, hora: h => { horaFixa = h; ceu.hora(h); ceu.nuvens(true); ceu.hEnv = null; ceu.hora(h); }, pronto: true };
  if (!par.has('parado')) requestAnimationFrame(ms => { ant = ms; requestAnimationFrame(quadro); });
}
// guardar o jogo no aparelho baixa tudo de novo: só depois de a cidade abrir, para não disputar memória com ela
inicia().then(() => { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); }).catch(e => { console.error(e); $('cargaT').textContent = 'Não foi possível abrir o jogo. Verifique a conexão e se o navegador tem WebGL 2 ligado, depois recarregue a página.'; });
