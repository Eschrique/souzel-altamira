// Junta tudo: carregamento, câmera, toque, laço do jogo
import * as T from './vendor/three.module.min.js';
import { Jogo, le } from './economia.js';
import { LOTES, CENTRO, FORNECEDOR } from './malha.js';
import { Ceu, U, sombraSuave } from './ceu.js';
import { Agua } from './agua.js';
import { Efeitos } from './efeitos.js';
import { monta, altura } from './cidade.js';
import { Predios } from './predios.js';
import { Veiculos } from './veiculos.js';
import { UI } from './ui.js';

const $ = id => document.getElementById(id), CHAVE = 'imperio-v1', par = new URLSearchParams(location.search);
const guarda = { le: k => { try { return localStorage.getItem(k); } catch { return null; } }, poe: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sem armazenamento: joga sem salvar */ } } };
const QUAL = {
  alta: { nuvem: 768, faixas: 40, sombra: 4096, nS: 16, reflexo: 0.6, msaa: 4, ao: 14, vol: 22, movimento: 1, bloom: 1, folhas: 64, arvores: 5000, perto: 800, gente: 110, escala: 1.5 },
  media: { nuvem: 512, faixas: 40, sombra: 2048, nS: 10, reflexo: 0.4, msaa: 2, ao: 8, vol: 12, movimento: 1, bloom: 1, folhas: 44, arvores: 2600, perto: 450, gente: 70, escala: 1.25 },
  baixa: { nuvem: 256, faixas: 24, sombra: 1024, nS: 6, reflexo: 0, msaa: 0, ao: 5, vol: 0, movimento: 0, bloom: 0, folhas: 26, arvores: 1000, perto: 220, gente: 30, escala: 1 },
};
const nomeQ = [par.get('q'), guarda.le('imperio-q')].find(k => QUAL[k]) || (matchMedia('(pointer:coarse)').matches ? 'media' : 'alta'), q = QUAL[nomeQ];
sombraSuave.n = q.nS;

function progresso(v, t) { $('cargaB').style.transform = `scaleX(${v})`; if (t) $('cargaT').textContent = t; return new Promise(r => setTimeout(r)); }

async function inicia() {
  const R = new T.WebGLRenderer({ canvas: $('tela'), antialias: false, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping; R.setClearColor(0, 0); R.info.autoReset = false;
  let feito = 0; const nomes = ['asfalto', 'asfalto_n', 'capim', 'terra', 'reboco', 'folhas', 'onda_n', 'ruido', 'mata'], total = nomes.length + 5, anda = x => (progresso(++feito / total * 0.7), x), tex = {};
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 3, 9000), ceu = new Ceu(R, cena, q);
  const L = new T.TextureLoader();
  const [modelos] = await Promise.all([
    Promise.all(['sedan', 'suv', 'pickup', 'van'].map(async n => { const r = await fetch(`data/carro_${n}_lod.json`); if (!r.ok) throw new Error(`carro ${n}: ${r.status}`); return anda(await r.json()); })),
    ceu.carrega('').then(anda), document.fonts.load('600 20px Sofia').catch(() => {}),
    ...nomes.map(async n => { const t = anda(await L.loadAsync(`tex/${n}.webp`)); t.wrapS = t.wrapT = n === 'folhas' ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (!/_n$|ruido/.test(n)) t.colorSpace = T.SRGBColorSpace; tex[n] = t; }),
  ]);
  U.uRuido.value = tex.ruido;
  await progresso(0.75, 'Levantando a cidade');
  const jogo = new Jogo(le(guarda.le(CHAVE))), cidade = monta(cena, tex, q), agua = new Agua(cena, tex.onda_n, q), predios = new Predios(cena, cidade), veic = new Veiculos(cena, modelos, cidade, q), ef = new Efeitos(R, q);
  agua.esconde.push(veic.gente, veic.farol, ...veic.tipos, cidade.pocas, predios.marca);
  predios.atualiza(jogo);

  // câmera: alvo suavizado
  const A = { x: 10, z: -78, d: innerWidth < 760 ? 330 : 270, g: 0.42, i: 0.36 }, C = { ...A }, foco = new T.Vector3();
  const limita = () => { A.x = Math.min(500, Math.max(-500, A.x)); A.z = Math.min(60, Math.max(-580, A.z)); A.d = Math.min(900, Math.max(28, A.d)); A.i = Math.min(1.35, Math.max(0.07, A.i)); };
  const poeCam = dt => {
    limita(); const k = 1 - Math.exp(-dt * 9); for (const c in A) C[c] += (A[c] - C[c]) * k;
    foco.set(C.x, altura(C.x, C.z) > 0 ? altura(C.x, C.z) : 0, C.z);
    cam.position.set(C.x + Math.sin(C.g) * Math.cos(C.i) * C.d, foco.y + Math.sin(C.i) * C.d + 2, C.z + Math.cos(C.g) * Math.cos(C.i) * C.d);
    cam.position.y = Math.max(cam.position.y, altura(cam.position.x, cam.position.z) + 4); cam.lookAt(foco.x, foco.y + 3, foco.z); cam.updateMatrixWorld();
  };
  let escala = Math.min(devicePixelRatio, q.escala);
  const tamanho = () => {
    R.setPixelRatio(escala); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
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
      predios.destaca(id); const l = LOTES[id];
      // no celular o painel cobre a metade de baixo: leva o lote para a parte livre da tela
      if (l && innerWidth < 760) { A.x = l.x + Math.sin(A.g) * A.d * 0.25; A.z = l.z + Math.cos(A.g) * A.d * 0.25; }
    }, mudou: () => { predios.atualiza(jogo); salva(); },
    qualidade: k => { guarda.poe('imperio-q', k); salva(); location.search = ''; if (!location.search) location.reload(); }, novo: () => { apagando = true; guarda.poe(CHAVE, null); location.reload(); },
  });

  // toque e mouse
  const tela = $('tela'), dedos = new Map(); let andou = 0, gira = false, beliscao = 0;
  tela.addEventListener('contextmenu', e => e.preventDefault());
  tela.addEventListener('pointerdown', e => { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) { andou = 0; gira = e.button === 2 || e.shiftKey; } else andou = 99; beliscao = 0; tela.classList.add('arrasta'); });
  tela.addEventListener('pointermove', e => {
    const p = dedos.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; andou += Math.abs(dx) + Math.abs(dy); p[0] = e.clientX; p[1] = e.clientY; if (andou < 6) return;
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (beliscao) A.d *= beliscao / d; beliscao = d; A.g -= dx * 0.0025; A.i += dy * 0.002; }
    else if (gira) { A.g -= dx * 0.005; A.i += dy * 0.004; }
    else { const k = C.d * 0.0011 * 900 / innerHeight, f = k / Math.max(0.35, Math.sin(C.i)), s = Math.sin(C.g), c = Math.cos(C.g); A.x -= dx * k * c + dy * f * s; A.z -= -dx * k * s + dy * f * c; }
  });
  const solta = e => { if (!dedos.delete(e.pointerId)) return; beliscao = 0; if (!dedos.size) { tela.classList.remove('arrasta'); if (e.type === 'pointerup' && andou < 6 && !gira) { const l = loteEm(e.clientX, e.clientY); typeof l === 'string' ? ui.abre(l) : ui.abre(null, l === ui.lote ? null : l); } } };
  tela.addEventListener('pointerup', solta); tela.addEventListener('pointercancel', solta);
  tela.addEventListener('wheel', e => { e.preventDefault(); A.d *= Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0014); }, { passive: false });
  const tec = new Set(), livre = e => !/SELECT|INPUT/.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey;
  addEventListener('keydown', e => { if (!livre(e)) return; if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); ui.velocidade(ui.vel ? 0 : 1); } else if (e.code === 'Escape') ui.abre(null); else tec.add(e.code); });
  addEventListener('keyup', e => tec.delete(e.code)); addEventListener('blur', () => tec.clear());
  const teclado = dt => {
    const e = (a, b) => (tec.has(a) || tec.has(b) ? 1 : 0), v = C.d * dt * 0.8, x = e('KeyD', 'ArrowRight') - e('KeyA', 'ArrowLeft'), y = e('KeyS', 'ArrowDown') - e('KeyW', 'ArrowUp'), s = Math.sin(C.g), c = Math.cos(C.g);
    A.x += (x * c + y * s) * v; A.z += (-x * s + y * c) * v; A.g += (e('KeyE') - e('KeyQ')) * dt * 1.4; A.i += (e('KeyR') - e('KeyF')) * dt * 0.8;
  };

  // laço
  let t = 0, tUI = 0, tSalva = 0, ant = 0, lento = 0, media = 1 / 60, horaFixa = par.has('hora') ? +par.get('hora') : null;
  const proj = new T.Vector3();
  const desenha = dt => {
    t += dt; U.uT.value = t; poeCam(dt);
    ceu.hora(horaFixa ?? jogo.hora); const r = Math.min(520, Math.max(70, C.d * 0.95)); ceu.segue(foco, Math.pow(1.25, Math.ceil(Math.log(r) / Math.log(1.25))));
    ceu.nuvens(false); veic.atualiza(jogo, t, dt * Math.max(ui.vel, ui.vel ? 1 : 0)); R.info.reset();
    R.shadowMap.needsUpdate = true; R.shadowMap.autoUpdate = true;
    agua.reflete(R, cena, cam); ef.pinta(cena, cam, ceu, dt);
    ui.etiquetas((l, y = 17) => { proj.set(l.x, y, l.z).project(cam); return proj.z < 1 && Math.abs(proj.x) < 1.1 && Math.abs(proj.y) < 1.1 && C.d < 520 ? [(proj.x + 1) / 2 * innerWidth, (1 - proj.y) / 2 * innerHeight] : null; });
  };
  const quadro = ms => {
    requestAnimationFrame(quadro); const bruto = (ms - ant) / 1000; ant = ms; if (document.hidden || bruto <= 0) return; const dt = Math.min(0.1, bruto);
    teclado(dt); if (ui.vel) jogo.tick(dt * ui.vel); desenha(dt);
    if ((tUI += dt) > 0.25) { tUI = 0; predios.atualiza(jogo); ui.pinta(); }
    if ((tSalva += dt) > 10) { tSalva = 0; salva(); }
    // mantém a fluidez baixando a resolução quando o aparelho não acompanha
    media += (dt - media) * 0.04; if (!par.has('fixo') && t > 4 && media > 1 / 32 && (lento += dt) > 2.5 && escala > 0.6) { escala = Math.max(0.6, escala * 0.84); tamanho(); lento = 0; media = 1 / 45; } else if (media < 1 / 40) lento = 0;
  };
  addEventListener('visibilitychange', () => { if (document.hidden) salva(); }); addEventListener('pagehide', salva);
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); salva(); location.reload(); });

  await progresso(0.88, 'Acendendo o céu');
  ceu.hora(horaFixa ?? jogo.hora); ceu.nuvens(true); ceu.hEnv = null; Object.assign(C, A); desenha(0.016); ceu.hEnv = null;
  await progresso(1); $('hud').hidden = false; ui.pinta(true); $('carga').style.opacity = 0; setTimeout(() => $('carga').remove(), 500);
  if (par.has('teste')) window.J = { jogo, A, C, R, ceu, ui, predios, desenha, cam, hora: h => { horaFixa = h; ceu.hora(h); ceu.nuvens(true); ceu.hEnv = null; ceu.hora(h); }, pronto: true };
  if (!par.has('parado')) requestAnimationFrame(ms => { ant = ms; requestAnimationFrame(quadro); });
}
inicia().catch(e => { console.error(e); $('cargaT').textContent = 'Não foi possível abrir o jogo. Verifique a conexão e se o navegador tem WebGL 2 ligado, depois recarregue a página.'; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
