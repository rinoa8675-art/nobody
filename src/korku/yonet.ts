/**
 * KORKU: "아무도 아닌 남자". 스크롤(휠, 아래쪽 쓸기, 방향키)이 이야기의 자리를 옮기고, 그 자리가 나이·거리·방 온도·손전등을 정한다.
 * 얼굴을 누르고 당기는 것은 원본 그대로(조직 물리). 이 파일은 명령만 보낸다: 그리는 쪽은 건드리지 않는다.
 */
import type { AletGiden } from '../alet/tur.ts';
import type { Giden } from '../sayfa/ileti.ts';
import { icYas } from '../yas/yas.ts';
import './korku.css';
import ON_YAZI from './on.json';

interface Ortam { yolla(m: Giden | AletGiden): void; tuval: HTMLCanvasElement; evre(): string; sesAc(a: boolean): void; /** 얼굴 만들기를 시작한다(한 번) */ ac(): void }
const SAHNE: { soz: string; alt?: string; ust?: boolean; kizil?: boolean }[] = [
  { soz: '이사 온 집 욕실에는 불이 들어오지 않았다.', alt: '비춰 보세요.' },
  { soz: '거울 속 얼굴은 내 얼굴이 아니었다.\n그런데 눈은 나를 따라왔다.', ust: true },
  { soz: '거울을 한 번 볼 때마다\n그는 조금씩 늙었다.', alt: '내린 만큼 늙습니다.' },
  { soz: '만지지 마세요.', ust: true, kizil: true },
  { soz: '욕실이 추워졌다.\n숨은 그의 입에서만 나왔다.' },
  { soz: '나는 이제 하루에 한 번만 거울을 본다.\n그는 그 한 번에 십 년씩 늙는다.', ust: true },
  { soz: '오늘은 그가 먼저 다가와 있었다.' },
  { soz: '위로 올려도\n그는 젊어지지 않습니다.' },
];
const ss = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function korkuKur(o: Ortam): void {
  document.documentElement.classList.add('korku');
  const kat = document.createElement('div'); kat.id = 'korku';
  const ON = ON_YAZI as { g: number; t: string }[];
  kat.innerHTML = `<div class="kapak" tabindex="0"><section class="ilk"><p class="ad"><small>NOBODY</small>아무도<br>아닌 남자</p><p class="yol">불을 끄고, 천천히 내리세요.</p><button type="button" class="sesac">소리 켜기</button></section>${ON.map((c, i) => `<section class="cut" data-no="${i + 1}"><img src="korku/${c.g}.webp" alt="" width="768" height="512" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async"><p>${c.t}</p></section>`).join('')}<section class="kapi"><p>휴대폰 불빛을 켰다.</p><button type="button" class="basla" disabled>거울이 흐리다…</button><p class="hal" role="status">거울 속 얼굴을 만드는 중입니다. 처음 열면 30초에서 2분쯤 걸립니다.</p></section></div><p class="soz" aria-live="polite"></p><div class="ray" aria-hidden="true"><i></i></div><div class="kay" aria-hidden="true"></div>`;
  document.body.append(kat);
  const kapak = kat.querySelector('.kapak') as HTMLElement, soz = kat.querySelector('.soz') as HTMLElement, ray = kat.querySelector('.ray i') as HTMLElement, kay = kat.querySelector('.kay') as HTMLElement;
  const dugme = kat.querySelector('.basla') as HTMLButtonElement, hal = kat.querySelector('.hal') as HTMLElement; let sonEv = '';
  const OLMADI: Record<string, string> = { yok: '이 브라우저에는 WebGPU가 없습니다. 최신 크롬이나 엣지로 열어 주세요.', kapali: '브라우저의 하드웨어 가속이 꺼져 있거나 그래픽 카드를 쓸 수 없습니다.', guvensiz: 'https 주소에서만 열립니다.', zayif: '이 기기의 그래픽 성능이나 메모리가 모자랍니다.', acilmadi: '여는 중에 오류가 났습니다. 새로 고쳐 보세요.', bozuldu: '그래픽 카드 연결이 끊겼습니다. 새로 고쳐 보세요.', yarida: '지난번에 열다가 멈췄습니다. 새로 고쳐 보세요.' };
  const SON = SAHNE.length; let hedef = 0, p = 0, enCok = 0, basladi = false, sahne = -1, dokundu = false;
  let sonYas = -1, zoom = 1, sonC = 99, fener: boolean | null = null, ac: AudioContext | null = null, gm: GainNode | null = null, gerilim = 0;
  const it = (d: number): void => { if (!basladi) return; hedef = Math.max(0, Math.min(SON, hedef + d)); };
  // 휠: 원본은 휠로 가까이·멀리 한다. 이야기 중에는 휠이 이야기를 넘긴다.
  addEventListener('wheel', (e) => { if (!basladi || e.ctrlKey) return; e.preventDefault(); e.stopImmediatePropagation(); it((e.deltaY * (e.deltaMode === 1 ? 33 : 1)) / 900); }, { capture: true, passive: false });
  addEventListener('keydown', (e) => { if (!basladi) return; const d = e.key === 'PageDown' || e.key === ' ' ? 0.5 : e.key === 'PageUp' ? -0.5 : 0; if (d) { e.preventDefault(); e.stopImmediatePropagation(); it(d); } }, true);
  // 손가락: 화면 아래쪽 띠를 쓸면 이야기, 얼굴 쪽은 원본대로 잡고 당긴다.
  let ky = 0, kid = -1; kay.addEventListener('pointerdown', (e) => { kid = e.pointerId; ky = e.clientY; kay.setPointerCapture(kid); });
  kay.addEventListener('pointermove', (e) => { if (e.pointerId !== kid) return; it(((ky - e.clientY) / innerHeight) * 2.2); ky = e.clientY; });
  for (const ad of ['pointerup', 'pointercancel'] as const) kay.addEventListener(ad, () => { kid = -1; });
  o.tuval.addEventListener('pointerdown', () => { if (basladi && sahne === 3 && !dokundu) { dokundu = true; soz.textContent = '……만졌네요.\n그는 기억합니다.'; } });
  const ses = (): void => {
    if (ac) return; ac = new AudioContext(); gm = ac.createGain(); gm.gain.value = 0.8; gm.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 130; const dg = ac.createGain(); dg.gain.value = 0.1; lp.connect(dg).connect(gm);
    for (const f of [43, 43.7, 64.6]) { const os = ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f; os.connect(lp); os.start(); }
    const vur = (): void => { if (!ac || !gm) return; const t = ac.currentTime; [0, 0.16].forEach((d, i) => { const os = ac!.createOscillator(), g = ac!.createGain(); os.frequency.setValueAtTime(i ? 52 : 62, t + d); os.frequency.exponentialRampToValueAtTime(34, t + d + 0.16); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime((i ? 0.2 : 0.32) * (0.3 + gerilim), t + d + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.24); os.connect(g).connect(gm!); os.start(t + d); os.stop(t + d + 0.3); }); setTimeout(vur, (1.15 - 0.62 * gerilim) * 1000); }; vur();
  };
  const sesAc = (): void => { o.sesAc(true); ses(); void ac?.resume(); (kat.querySelector('.sesac') as HTMLElement).textContent = '소리 켜짐'; };
  (kat.querySelector('.sesac') as HTMLButtonElement).addEventListener('click', sesAc);
  dugme.addEventListener('click', () => { okuyan?.pause(); basladi = true; kapak.classList.add('git'); sesAc(); hedef = 0.02; setTimeout(() => document.documentElement.classList.add('goster'), 700); });
  kapak.addEventListener('scroll', () => { if (kapak.clientHeight > 100 && kapak.scrollTop > kapak.clientHeight * 0.6) baslat(); }, { passive: true });
  /** 얼굴은 독자가 두 번째 컷을 지날 때부터 뒤에서 만든다. 화면에는 '불빛을 켰다' 뒤에야 나온다. */ let acildi = false; const baslat = (): void => { if (acildi) return; acildi = true; o.ac(); };
  for (const g of kapak.querySelectorAll('img')) g.addEventListener('error', () => g.remove()); // 아직 없는 그림의 컷은 글만
  /** 낭독: 컷이 화면 가운데에 오면 그 컷의 목소리(korku/ses/NN.mp3)를 튼다. 소리를 켠 뒤에만, 파일이 없으면 조용히 넘어간다. */ let okuyan: HTMLAudioElement | null = null, okunan = 0;
  const oku = (no: number): void => { if (!ac || no === okunan) return; okunan = no; okuyan?.pause(); const a2 = new Audio(`korku/ses/${String(no).padStart(2, '0')}.mp3`); a2.volume = 0.95; okuyan = a2; void a2.play().catch(() => {}); };
  // 앞 이야기의 글은 화면 가운데에 올 때 떠오른다.
  const gor = new IntersectionObserver((L) => { for (const e of L) { e.target.classList.toggle('gor', e.isIntersecting); const no = Number((e.target as HTMLElement).dataset.no); if (e.isIntersecting && no) oku(no); } }, { root: kapak, threshold: 0.55 }); for (const b of kapak.querySelectorAll('section')) gor.observe(b);
  const kare = (): void => {
    requestAnimationFrame(kare); const ev = o.evre(), hazir = ev === 'isik' || ev === 'hazir';
    if (ev !== sonEv) { sonEv = ev; kat.classList.toggle('hazir', hazir); dugme.disabled = !hazir; if (hazir) { dugme.textContent = '거울을 비춘다'; hal.textContent = '여기서부터는 휠(폰은 화면 아래쪽 쓸기)로 넘기고, 얼굴은 직접 만질 수 있습니다.'; } else if (!['aciliyor', 'siluet'].includes(ev)) { dugme.textContent = '열 수 없습니다'; hal.textContent = OLMADI[ev] ?? '이 기기에서는 열리지 않았습니다.'; } }
    if (!hazir || !basladi) return;
    p += (hedef - p) * 0.08; enCok = Math.max(enCok, p); ray.style.transform = `scaleY(${p / SON})`;
    const i = Math.min(SON - 1, Math.floor(p)); if (i !== sahne) { sahne = i; const s = SAHNE[i]; soz.classList.remove('gor'); setTimeout(() => { soz.textContent = i === 3 && dokundu ? '……만졌네요.\n그는 기억합니다.' : s.soz + (s.alt ? '\n' : ''); if (s.alt) { const k = document.createElement('small'); k.textContent = s.alt; soz.append(k); } soz.classList.toggle('ust', !!s.ust); soz.classList.toggle('kizil', !!s.kizil); soz.classList.add('gor'); }, 380); }
    // 나이: 내린 만큼(가장 멀리 간 곳 기준). 위로 올려도 젊어지지 않는다.
    const yas = Math.round(24 + ss(1.8, 3.2, enCok) * 34 + ss(4.6, 6.4, enCok) * 32); if (yas !== sonYas) { sonYas = yas; o.yolla({ t: 'yas', yas: icYas(yas) }); }
    // 거리: 6번째 장면에서 다가온다. 원본의 휠 명령(배율)을 그대로 쓴다.
    const z = 1 - ss(5.7, 6.8, p) * 0.5 + ss(7.2, 7.9, p) * 0.3; if (Math.abs(z - zoom) > 0.004) { o.yolla({ t: 'g', g: { tur: 'yaklas', kat: z / zoom, x: 0, y: 0.18, parmak: true } }); zoom = z; }
    // 방 온도: 4번째 장면에서 얼어붙는다(입김, 떨림, 붉은 코).
    const C = Math.round(21 - ss(3.7, 4.5, p) * 27 * (1 - ss(5.4, 6.2, p))); if (C !== sonC) { sonC = C; o.yolla({ t: 'isi', C }); }
    // 손전등: 첫 장면과 마지막 앞 장면은 어둡다.
    const f = p < 1.2 || (p > 6.2 && p < 7.3); if (f !== fener) { fener = f; o.yolla({ t: 'alet', ad: f ? 'fener' : null, hemen: false }); }
    gerilim = Math.min(1, 0.1 + ss(0.5, 7, p) * 0.8);
  }; requestAnimationFrame(kare);
}
