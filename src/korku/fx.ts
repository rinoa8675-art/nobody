// 앞 이야기(웹툰 30컷)의 연출. 내리는 만큼, 가리키는 만큼 컷이 반응한다.
// 엔진과 무관한 DOM 코드다. 카메라·마이크는 켠 사람에게만 쓰이고, 없어도 전부 진행된다.
// 영상과 소리는 이 기기 안에서만 쓰고 저장하거나 보내지 않는다.

export interface FxOrtam { kapak: HTMLElement; kat: HTMLElement; ses: () => AudioContext | null; cikis: () => AudioNode | null }
const cl = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
const az = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function fxKur(o: FxOrtam): void {
  const { kapak, kat } = o, B = [...kapak.querySelectorAll<HTMLElement>('section.cut')];
  const no = (b: HTMLElement): number => Number(b.dataset.no), bul = (n: number): HTMLElement | undefined => B.find((b) => no(b) === n);
  // 그림은 덮개를 올릴 수 있게 틀에 넣고, 글은 줄마다 따로 떠오르게 나눈다.
  for (const b of B) {
    const g = b.querySelector('img'); if (g) { const t = document.createElement('div'); t.className = 'g'; g.replaceWith(t); t.append(g); }
    const p = b.querySelector('p'); if (p) { const L = (p.textContent || '').split('\n'); p.textContent = ''; let i = 0; for (const s of L) { const e = document.createElement('span'); if (!s.trim()) { e.className = 'ara'; } else { e.className = 'sat'; e.textContent = s; e.dataset.i = String(i++); } p.append(e); } p.dataset.n = String(i); }
  }
  const sat = (b: HTMLElement): HTMLElement[] => [...b.querySelectorAll<HTMLElement>('.sat')];
  const fis = document.createElement('p'); fis.className = 'fis'; kat.append(fis); let fisT = 0;
  const fisle = (s: string, ms = 4200): void => { fis.textContent = s; fis.classList.add('gor'); clearTimeout(fisT); fisT = window.setTimeout(() => fis.classList.remove('gor'), ms); };
  const tik = (f = 1800, g = 0.12, d = 0.05): void => { const ac = o.ses(), c = o.cikis(); if (!ac || !c || ac.state !== 'running') return; const t = ac.currentTime, os = ac.createOscillator(), gn = ac.createGain(); os.type = 'square'; os.frequency.setValueAtTime(f, t); os.frequency.exponentialRampToValueAtTime(f * 0.35, t + d); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(0.0008, t + d); os.connect(gn).connect(c); os.start(t); os.stop(t + d + 0.02); };

  // ── 컷별 장치 ──
  for (const n of [4, 28]) bul(n)?.classList.add('fener');               // 불이 안 들어오는 욕실: 가리키는 곳만 보인다
  bul(7)?.classList.add('bugu'); bul(7)?.querySelector('.g')?.insertAdjacentHTML('beforeend', '<i class="sis"></i>'); // 닦아도 다시 흐려지는 거울
  bul(25)?.classList.add('titre');                                       // 문 밑으로 새는 빛
  { const b = bul(17), p = b?.querySelector('p'); if (p) { const c = document.createElement('div'); c.className = 'cetele'; c.innerHTML = '<i></i>'.repeat(90); p.after(c); } } // 날짜를 세는 금
  { const b = bul(27), p = b?.querySelector('p'); if (p) { const e = document.createElement('span'); e.className = 'sat saat'; e.dataset.i = p.dataset.n || '1'; p.dataset.n = String(Number(p.dataset.n || 1) + 1); p.append(e); } } // 읽는 사람의 실제 시각
  const saat = (): void => { const e = bul(27)?.querySelector('.saat'); if (!e) return; const d = new Date(), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0'); e.textContent = h === 3 ? `당신의 시계도 지금 3시 ${m}분입니다.` : `당신의 시계는 지금 ${h}시 ${m}분.`; };
  let enIleri = 0, kapiDegisti = false, sonKay = performance.now(), durdu = 0, vurdu = false, cogaldi = false, kilit = 0;

  // 손전등·김: 가리키는 곳. 손가락으로 내리는 폰에서는 기울기, 그것도 없으면 저절로 천천히 훑는다.
  let mx = 0.5, my = 0.45, elle = 0;
  kapak.addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; elle = performance.now(); }, { passive: true });
  addEventListener('deviceorientation', (e) => { if (e.gamma == null || e.beta == null || performance.now() - elle < 1500) return; mx = cl(0.5 + e.gamma / 50); my = cl(0.5 + (e.beta - 45) / 60); elle = performance.now() - 1000; }, { passive: true });

  // ── 거울(카메라, 선택): 반 박자 늦게 따라 하다가, 멈춘다 ──
  let kam: HTMLVideoElement | null = null, tuv: HTMLCanvasElement | null = null, cx: CanvasRenderingContext2D | null = null; const kuyruk: ImageBitmap[] = []; let dondu = false, kamT = 0, aynaGor = 0;
  const kamAc = async (dg: HTMLButtonElement): Promise<void> => {
    try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } }, audio: false }); kam = document.createElement('video'); kam.muted = true; kam.playsInline = true; kam.srcObject = s; await kam.play(); const b = bul(30), g = b?.querySelector('.g'); if (g) { tuv = document.createElement('canvas'); tuv.width = 480; tuv.height = 320; tuv.className = 'ayna'; cx = tuv.getContext('2d'); g.append(tuv); b!.classList.add('aynali'); } dg.textContent = '거울 켜짐'; dg.disabled = true; }
    catch { dg.textContent = '카메라 없이 진행합니다'; dg.disabled = true; }
  };
  const aynaCiz = (t: number, gorunur: boolean): void => {
    if (!kam || !cx || !tuv || kam.readyState < 2) return; if (!gorunur) { aynaGor = 0; return; } if (!aynaGor) aynaGor = t; if (dondu) return;
    if (t - kamT < 66) return; kamT = t; void createImageBitmap(kam).then((bm) => { kuyruk.push(bm); while (kuyruk.length > 9) kuyruk.shift()?.close(); }); // 9장 ≈ 0.6초 전의 나
    const eski = kuyruk[0]; if (!eski) return; const W = tuv.width, H = tuv.height, k = Math.max(W / eski.width, H / eski.height), w = eski.width * k, h = eski.height * k; cx.save(); cx.translate(W, 0); cx.scale(-1, 1); cx.filter = 'grayscale(1) contrast(1.25) brightness(.55) blur(.6px)'; cx.drawImage(eski, (W - w) / 2, (H - h) / 2, w, h); cx.restore();
    if (t - aynaGor > 5200) { dondu = true; tuv.classList.add('dondu'); for (const tr of (kam.srcObject as MediaStream).getTracks()) tr.stop(); } // 이제 따라 하지 않는다
  };

  // ── 숨(마이크, 선택): 내 숨을 반 박자 뒤에 돌려준다. 마이크가 없으면 만든 숨소리 ──
  let mikG: GainNode | null = null, nefG: GainNode | null = null;
  const nefKur = (): void => { const ac = o.ses(), c = o.cikis(); if (!ac || !c || nefG) return; const n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.6; const lfo = ac.createOscillator(), lg = ac.createGain(), gn = ac.createGain(); lfo.frequency.value = 0.27; lg.gain.value = 0.5; gn.gain.value = 0.5; lfo.connect(lg).connect(gn.gain); nefG = ac.createGain(); nefG.gain.value = 0; const dl = ac.createDelay(1); dl.delayTime.value = 0.55; const eg = ac.createGain(); eg.gain.value = 0.8; src.connect(bp).connect(gn).connect(nefG); gn.connect(dl).connect(eg).connect(nefG); nefG.connect(c); src.start(); lfo.start(); };
  const mikAc = async (dg: HTMLButtonElement): Promise<void> => {
    const ac = o.ses(), c = o.cikis(); if (!ac || !c) { dg.textContent = '먼저 소리를 켜 주세요'; return; }
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false }, video: false }); const src = ac.createMediaStreamSource(s), dl = ac.createDelay(1), lp = ac.createBiquadFilter(); dl.delayTime.value = 0.5; lp.type = 'lowpass'; lp.frequency.value = 900; mikG = ac.createGain(); mikG.gain.value = 0; src.connect(dl).connect(lp).connect(mikG).connect(c); dg.textContent = '마이크 켜짐'; dg.disabled = true; }
    catch { dg.textContent = '마이크 없이 진행합니다'; dg.disabled = true; }
  };
  // 표지의 선택 단추
  { const ilk = kapak.querySelector('.ilk'), ses = ilk?.querySelector('.sesac'); if (ilk && ses && 'mediaDevices' in navigator) { const k = document.createElement('div'); k.className = 'secim'; k.innerHTML = '<button type="button" class="sesac kamac">거울 켜기 (카메라)</button><button type="button" class="sesac mikac">숨소리 켜기 (마이크)</button><p class="hal">둘 다 없어도 끝까지 볼 수 있습니다. 켜면 마지막 컷의 거울이 당신을 비추고, 숨소리가 당신을 따라 합니다. 영상과 소리는 이 기기 밖으로 나가지 않고 저장되지 않습니다.</p>'; ses.after(k); const a = k.querySelector('.kamac') as HTMLButtonElement, m = k.querySelector('.mikac') as HTMLButtonElement; a.addEventListener('click', () => void kamAc(a)); m.addEventListener('click', () => void mikAc(m)); } }

  kapak.addEventListener('scroll', () => { sonKay = performance.now(); durdu = 0; }, { passive: true });
  // 자리를 비우면
  const baslik = document.title; let gitti = 0;
  document.addEventListener('visibilitychange', () => { if (kapak.classList.contains('git')) return; if (document.hidden) { gitti = Date.now(); document.title = '보지 마.'; } else { document.title = baslik; if (gitti && Date.now() - gitti > 4000 && enIleri > 3) fisle('자리를 비운 동안, 욕실 문이 열려 있었다.'); } });

  let gecikme = 0, sonTop = kapak.scrollTop;
  const kare = (t: number): void => {
    requestAnimationFrame(kare); if (kapak.classList.contains('git')) { if (nefG) nefG.gain.value = 0; if (mikG) mikG.gain.value = 0; return; }
    const vh = kapak.clientHeight, top = kapak.scrollTop; gecikme += (top - sonTop) * 1; gecikme *= 0.9; sonTop = top;
    if (t - elle > 2500) { mx = 0.5 + 0.32 * Math.sin(t / 2300); my = 0.45 + 0.2 * Math.sin(t / 1700 + 1); }
    let nefes = 0, ayna = false;
    for (const b of B) {
      const r = b.getBoundingClientRect(); if (r.bottom < -40 || r.top > vh + 40) continue; const n = no(b), p = cl((vh * 0.9 - r.top) / (r.height * 0.8)), orta = r.top < vh * 0.55 && r.bottom > vh * 0.45;
      if (orta && n > enIleri) enIleri = n;
      const g = b.querySelector<HTMLElement>('.g'), im = g?.querySelector<HTMLElement>('img');
      // 글: 내리는 만큼 한 줄씩. 빈 줄 뒤의 마지막 말은 늦게 나온다.
      const S = sat(b), N = S.length; S.forEach((e, i) => { const es = N < 2 ? 0.3 : 0.28 + 0.42 * (i / (N - 1)) + (i === N - 1 && N > 2 ? 0.06 : 0); const ac = p > es; if (ac !== e.classList.contains('gor')) { e.classList.toggle('gor', ac); if (ac && n === 3 && kilit < 4 && i < 2) { for (let k = kilit; k < 4; k++) setTimeout(() => tik(1500 + 260 * k, 0.1, 0.045), 170 * (k - kilit)); kilit = 4; } } });
      // 그림: 천천히 다가온다
      if (im && !az) { const lag = n === 6 ? cl(gecikme * 0.9, -70, 70) : 0; im.style.transform = `translate3d(0,${((0.5 - p) * 18 + lag).toFixed(1)}px,0) scale(${(1.02 + 0.07 * p).toFixed(4)})`; }
      if (g) { const gr = g.getBoundingClientRect(); g.style.setProperty('--mx', `${(cl((mx * innerWidth - gr.left) / gr.width) * 100).toFixed(1)}%`); g.style.setProperty('--my', `${(cl((my * innerHeight - gr.top) / gr.height) * 100).toFixed(1)}%`); if (n === 7) g.style.setProperty('--r', `${(t - elle < 900 ? 17 : Math.max(0, 17 - (t - elle - 900) / 90)).toFixed(1)}%`); }
      if (!orta) continue;
      // 11컷: 12컷까지 보고 되돌아오면 닫아 둔 문이 열려 있다
      if (n === 11 && enIleri >= 13 && !kapiDegisti) { kapiDegisti = true; const kaynak = bul(12)?.querySelector('img')?.getAttribute('src'), p11 = b.querySelector('p'); if (kaynak && im) { (im as HTMLImageElement).src = kaynak; const e = document.createElement('span'); e.className = 'sat gor kizil'; e.textContent = '……닫았는데.'; p11?.append(e); } }
      if (n === 16 && !cogaldi && t - sonKay > 2600) { cogaldi = true; const e = S[N - 1]; if (e) { e.classList.add('kizil'); ['el1', 'el2', 'el3'].forEach((c, i) => setTimeout(() => { const k = document.createElement('span'); k.className = `sat gor kizil ${c}`; k.textContent = '보지 마.'; e.after(k); tik(240, 0.06, 0.12); }, 420 * i)); } }
      if (n === 17) { const sayi = Math.round(cl((p - 0.3) / 0.55) * 90); b.querySelectorAll('.cetele i').forEach((e, i) => e.classList.toggle('on', i < sayi)); }
      if (n === 24) nefes = 1;
      if (n === 27) saat();
      if (n === 29 && !vurdu && p > 0.5) { vurdu = true; if (!az) { kat.classList.add('sars'); setTimeout(() => kat.classList.remove('sars'), 900); } try { navigator.vibrate?.([70, 260, 90]); } catch { /* 없는 기기 */ } tik(90, 0.3, 0.16); setTimeout(() => tik(80, 0.34, 0.18), 330); }
      if (n === 30) ayna = true;
    }
    aynaCiz(t, ayna);
    if (nefes && !nefG) nefKur(); if (nefG) nefG.gain.value += ((nefes ? (mikG ? 0.05 : 0.22) : 0) - nefG.gain.value) * 0.05; if (mikG) mikG.gain.value += ((nefes ? 0.55 : 0) - mikG.gain.value) * 0.05;
    // 한참 멈춰 있으면
    if (enIleri > 5 && !durdu && t - sonKay > 26000) { durdu = 1; fisle('……아직 거기 있습니까.'); }
  };
  requestAnimationFrame(kare);
}
