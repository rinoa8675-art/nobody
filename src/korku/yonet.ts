/**
 * KORKU: "아무도 아닌 남자". 스크롤(휠, 아래쪽 쓸기, 방향키)이 이야기의 자리를 옮기고, 그 자리가 나이·거리·방 온도·손전등을 정한다.
 * 얼굴을 누르고 당기는 것은 원본 그대로(조직 물리). 이 파일은 명령만 보낸다: 그리는 쪽은 건드리지 않는다.
 */
import type { AletGiden } from '../alet/tur.ts';
import type { Giden } from '../sayfa/ileti.ts';
import { icYas } from '../yas/yas.ts';
import './korku.css';

interface Ortam { yolla(m: Giden | AletGiden): void; tuval: HTMLCanvasElement; evre(): string; sesAc(a: boolean): void }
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
  kat.innerHTML = `<div class="kapak"><p class="ad"><small>NOBODY</small>아무도<br>아닌 남자</p><p class="yol">불을 끄고, 소리를 켜세요.<br>휠이나 화면 아래쪽을 쓸어 내리면 이야기가 흐릅니다.<br>얼굴은 직접 만질 수 있습니다.</p><button type="button" class="basla">소리 켜고 시작</button></div><p class="soz" aria-live="polite"></p><div class="ray" aria-hidden="true"><i></i></div><div class="kay" aria-hidden="true"></div>`;
  document.body.append(kat);
  const kapak = kat.querySelector('.kapak') as HTMLElement, soz = kat.querySelector('.soz') as HTMLElement, ray = kat.querySelector('.ray i') as HTMLElement, kay = kat.querySelector('.kay') as HTMLElement;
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
  (kat.querySelector('.basla') as HTMLButtonElement).addEventListener('click', () => { basladi = true; kapak.classList.add('git'); o.sesAc(true); ses(); hedef = 0.02; });
  const kare = (): void => {
    requestAnimationFrame(kare); const hazir = o.evre() === 'isik'; kat.classList.toggle('hazir', hazir); if (!hazir || !basladi) return;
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
