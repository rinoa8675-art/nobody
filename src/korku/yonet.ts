/**
 * KORKU: "아무도 아닌 남자". 스크롤(휠, 아래쪽 쓸기, 방향키)이 이야기의 자리를 옮기고, 그 자리가 나이·거리·방 온도·손전등을 정한다.
 * 얼굴을 누르고 당기는 것은 원본 그대로(조직 물리). 이 파일은 명령만 보낸다: 그리는 쪽은 건드리지 않는다.
 */
import type { AletGiden } from '../alet/tur.ts';
import type { Giden } from '../sayfa/ileti.ts';
import { icYas } from '../yas/yas.ts';
import './korku.css';
import { fxKur } from './fx.ts';
import ON_YAZI from './on.json';

interface Ortam { yolla(m: Giden | AletGiden): void; tuval: HTMLCanvasElement; evre(): string; sesAc(a: boolean): void; /** 얼굴 만들기를 시작한다(한 번) */ ac(): void }
const SAHNE: { soz: string; alt?: string; ust?: boolean; kizil?: boolean; orta?: boolean }[] = [
  { soz: '거울 속에 남자가 있었다.\n내 얼굴이 아니었다.', alt: '휠을 한 칸 내리세요. 폰은 화면 아래쪽을 쓸어 올리세요.' },
  { soz: '본 적 있는 얼굴이었다.\n서랍 속 네 번째 사진.\n긁히기 전의.', ust: true },
  { soz: '내가 볼 때마다 그는 늙었다.\n\n내가 늙을 몫을\n그가 대신 늙고 있었다.' },
  { soz: '만지지 마세요.', ust: true, kizil: true },
  { soz: '그의 입이 움직였다.\n소리는 없었다.\n\n보지 마.', kizil: true },
  { soz: '아흔 번째 날이었다.\n그는 다 늙었고,\n거울은 비었다.', orta: true },
  { soz: '아침에 세수를 하고 고개를 들었다.\n거울에는 아무도 없었다.\n\n칫솔꽂이의 다섯 번째 구멍은\n처음부터 내 자리였다.', alt: '다음에 이사 올 사람에게.  보지 마.', orta: true },
];
const DOKUNDU = '……만졌네요.\n\n뺨이 따뜻했다.\n유리가 아니었다.';
const ss = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function korkuKur(o: Ortam): void {
  document.documentElement.classList.add('korku');
  const kat = document.createElement('div'); kat.id = 'korku';
  const ON = ON_YAZI as { g: number; t: string }[];
  kat.innerHTML = `<div class="kapak" tabindex="0"><section class="ilk"><p class="ad"><small>NOBODY</small>아무도<br>아닌 남자</p><p class="yol">불을 끄고, 천천히 내리세요.</p><button type="button" class="sesac">소리 켜기</button></section>${ON.map((c, i) => `<section class="cut" data-no="${i + 1}"><img src="korku/${c.g}.webp" alt="" width="768" height="512" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"><p>${c.t}</p></section>`).join('')}<section class="kapi"><p>휴대폰 불빛을 켰다.</p><button type="button" class="basla" disabled>거울이 흐리다…</button><p class="hal" role="status">거울 속 얼굴을 만드는 중입니다. 처음 열면 30초에서 2분쯤 걸립니다.</p></section></div><p class="soz" aria-live="polite"></p><div class="ray" aria-hidden="true"><i></i></div><div class="kay" aria-hidden="true"></div><button type="button" class="yeniden" hidden>처음부터 다시</button>`;
  document.body.append(kat);
  const kapak = kat.querySelector('.kapak') as HTMLElement, soz = kat.querySelector('.soz') as HTMLElement, ray = kat.querySelector('.ray i') as HTMLElement, kay = kat.querySelector('.kay') as HTMLElement;
  const yeniden = kat.querySelector('.yeniden') as HTMLButtonElement; yeniden.addEventListener('click', () => location.reload());
  const dugme = kat.querySelector('.basla') as HTMLButtonElement, hal = kat.querySelector('.hal') as HTMLElement; let sonEv = '';
  const OLMADI: Record<string, string> = { yok: '이 브라우저에는 WebGPU가 없습니다. 최신 크롬이나 엣지로 열어 주세요.', kapali: '브라우저의 하드웨어 가속이 꺼져 있거나 그래픽 카드를 쓸 수 없습니다.', guvensiz: 'https 주소에서만 열립니다.', zayif: '이 기기의 그래픽 성능이나 메모리가 모자랍니다.', acilmadi: '여는 중에 오류가 났습니다. 새로 고쳐 보세요.', bozuldu: '그래픽 카드 연결이 끊겼습니다. 새로 고쳐 보세요.', yarida: '지난번에 열다가 멈췄습니다. 새로 고쳐 보세요.' };
  const SON = SAHNE.length; let hedef = 0, p = 0, enCok = 0, basladi = false, sahne = -1, dokundu = false;
  let sonYas = -1, zoom = 1, sonC = 99, fener: boolean | null = null, ac: AudioContext | null = null, gm: GainNode | null = null, gerilim = 0;
  let sonAdim = 0; /** 한 번 굴리거나 쓸면 한 장면 */ const it = (d: number): void => { if (!basladi || !d) return; const t = performance.now(); if (t - sonAdim < 420) return; sonAdim = t; hedef = Math.max(0, Math.min(SON - 1, Math.round(hedef) + Math.sign(d))) + 0.02; };
  // 휠: 원본은 휠로 가까이·멀리 한다. 이야기 중에는 휠이 이야기를 넘긴다.
  addEventListener('wheel', (e) => { if (!basladi || e.ctrlKey) return; e.preventDefault(); e.stopImmediatePropagation(); it(e.deltaY); }, { capture: true, passive: false });
  addEventListener('keydown', (e) => { if (!basladi) return; const d = e.key === 'PageDown' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter' ? 1 : e.key === 'PageUp' || e.key === 'ArrowUp' ? -1 : 0; if (d) { e.preventDefault(); e.stopImmediatePropagation(); it(d); } }, true);
  // 손가락: 화면 아래쪽 띠를 쓸면 이야기, 얼굴 쪽은 원본대로 잡고 당긴다.
  let ky = 0, kid = -1; kay.addEventListener('pointerdown', (e) => { kid = e.pointerId; ky = e.clientY; kay.setPointerCapture(kid); });
  kay.addEventListener('pointerup', (e) => { if (e.pointerId !== kid) return; const dy = ky - e.clientY; it(Math.abs(dy) < 24 ? 1 : dy); }); // 쓸어 올리거나 톡 치면 다음
  for (const ad of ['pointerup', 'pointercancel'] as const) kay.addEventListener(ad, () => { kid = -1; });
  o.tuval.addEventListener('pointerdown', () => { if (basladi && sahne === 3 && !dokundu) { dokundu = true; soz.textContent = DOKUNDU; } });
  const ses = (): void => {
    if (ac) return; ac = new AudioContext(); gm = ac.createGain(); gm.gain.value = 0.8; gm.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 130; const dg = ac.createGain(); dg.gain.value = 0.1; lp.connect(dg).connect(gm);
    for (const f of [43, 43.7, 64.6]) { const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.connect(lp); os.start(); }
    const vur = (): void => { if (!ac || !gm) return; const t = ac.currentTime; [0, 0.16].forEach((d, i) => { const os = ac!.createOscillator(), g = ac!.createGain(); os.frequency.setValueAtTime(i ? 52 : 62, t + d); os.frequency.exponentialRampToValueAtTime(34, t + d + 0.16); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime((i ? 0.2 : 0.32) * (0.3 + gerilim), t + d + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.24); os.connect(g).connect(gm!); os.start(t + d); os.stop(t + d + 0.3); }); setTimeout(vur, (1.15 - 0.62 * gerilim) * 1000); }; vur();
  };
  const sesAc = (): void => { o.sesAc(true); ses(); void ac?.resume(); (kat.querySelector('.sesac') as HTMLElement).textContent = '소리 켜짐'; };
  (kat.querySelector('.sesac') as HTMLButtonElement).addEventListener('click', sesAc);
  dugme.addEventListener('click', () => { basladi = true; kapak.classList.add('git'); sesAc(); hedef = 0.02; setTimeout(() => document.documentElement.classList.add('goster'), 700); });
  kapak.addEventListener('scroll', () => { if (kapak.clientHeight > 100 && kapak.scrollTop > kapak.clientHeight * 0.6) baslat(); }, { passive: true });
  /** 얼굴은 독자가 두 번째 컷을 지날 때부터 뒤에서 만든다. 화면에는 '불빛을 켰다' 뒤에야 나온다. */ let acildi = false; const baslat = (): void => { if (acildi) return; acildi = true; o.ac(); };
  for (const g of kapak.querySelectorAll('img')) g.addEventListener('error', () => g.remove()); // 아직 없는 그림의 컷은 글만
  // 앞 이야기의 글은 화면 가운데에 올 때 떠오른다.
  const gor = new IntersectionObserver((L) => { for (const e of L) { e.target.classList.toggle('gor', e.isIntersecting); } }, { root: kapak, threshold: 0.55 }); for (const b of kapak.querySelectorAll('section')) gor.observe(b);
  fxKur({ kapak, kat, ses: () => ac, cikis: () => gm });
  const kare = (): void => {
    requestAnimationFrame(kare); const ev = o.evre(), hazir = ev === 'isik' || ev === 'hazir';
    if (ev !== sonEv) { sonEv = ev; kat.classList.toggle('hazir', hazir); dugme.disabled = !hazir; if (hazir) { dugme.textContent = '거울을 비춘다'; hal.textContent = '여기서부터는 휠(폰은 화면 아래쪽 쓸기)로 넘기고, 얼굴은 직접 만질 수 있습니다.'; } else if (!['aciliyor', 'siluet'].includes(ev)) { dugme.textContent = '열 수 없습니다'; hal.textContent = OLMADI[ev] ?? '이 기기에서는 열리지 않았습니다.'; } }
    if (!hazir || !basladi) return;
    p += (hedef - p) * 0.16; enCok = Math.max(enCok, p); ray.style.transform = `scaleY(${p / SON})`;
    const i = Math.min(SON - 1, Math.floor(p)); if (i !== sahne) { sahne = i; const s = SAHNE[i]; soz.classList.remove('gor'); setTimeout(() => { soz.textContent = i === 3 && dokundu ? DOKUNDU : s.soz + (s.alt ? '\n' : ''); if (s.alt) { const k = document.createElement('small'); k.textContent = s.alt; soz.append(k); } soz.classList.toggle('ust', !!s.ust); soz.classList.toggle('kizil', !!s.kizil); soz.classList.toggle('orta', !!s.orta); yeniden.hidden = i !== SON - 1; soz.classList.add('gor'); }, 380); }
    // 나이: 내린 만큼(가장 멀리 간 곳 기준). 위로 올려도 젊어지지 않는다.
    const yas = Math.round(24 + ss(1.7, 2.6, enCok) * 34 + ss(3.6, 4.5, enCok) * 32); if (yas !== sonYas) { sonYas = yas; o.yolla({ t: 'yas', yas: icYas(yas) }); }
    // 거리: 6번째 장면에서 다가온다. 원본의 휠 명령(배율)을 그대로 쓴다.
    const z = 1 - ss(3.6, 4.5, p) * 0.45; if (Math.abs(z - zoom) > 0.004) { o.yolla({ t: 'g', g: { tur: 'yaklas', kat: z / zoom, x: 0, y: 0.18, parmak: true } }); zoom = z; }
    // 방 온도: 4번째 장면에서 얼어붙는다(입김, 떨림, 붉은 코).
    const C = Math.round(21 - ss(3.4, 4.2, p) * 27); if (C !== sonC) { sonC = C; o.yolla({ t: 'isi', C }); }
    // 손전등: 첫 장면과 마지막 앞 장면은 어둡다.
    const f = p < 1.5 || p > 3.5; document.documentElement.classList.toggle('bos', p > 4.6); /* 끝에서는 거울이 빈다 */ if (f !== fener) { fener = f; o.yolla({ t: 'alet', ad: f ? 'fener' : null, hemen: false }); }
    gerilim = Math.min(1, 0.1 + ss(0.5, 4.5, p) * 0.9) * (1 - ss(5.2, 6, p));
  }; requestAnimationFrame(kare);
}
