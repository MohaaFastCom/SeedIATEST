'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

type Props = {
  active: boolean; error?: boolean; prompt?: string; onFinished?: () => void; target?: string;
  logo?: string; steps?: string[]; stepMs?: number; minMs?: number;
};

const STEPS = ['Analyse de votre idée', 'Choix des plugins', 'Création des grades', 'Réglages du serveur'];

/**
 * active      : true pendant la création du serveur
 * error       : true si la création a échoué (ferme sans animation de réussite)
 * prompt      : la phrase tapée par l'utilisateur
 * onFinished  : appelé après l'animation de sortie (réussite uniquement)
 * target      : sélecteur CSS où le symbole va se ranger (ex. "#seed-logo")
 */
export function SeedThinking({
  active, error = false, prompt = '', onFinished, target,
  logo = '/seedai-symbol.png', steps = STEPS, stepMs = 5000, minMs = 3200,
}: Props) {
  const [phase, setPhase] = useState<'off' | 'on' | 'leaving'>('off');
  const [step, setStep] = useState(0);
  const badge = useRef<HTMLDivElement>(null);
  const started = useRef(0);
  const done = useRef(onFinished);
  done.current = onFinished;

  useEffect(() => {
    if (!active) return;
    started.current = Date.now();
    setStep(0);
    setPhase('on');
  }, [active]);

  // Les étapes avancent, la dernière reste en cours tant que le serveur n'est pas prêt
  useEffect(() => {
    if (phase !== 'on' || !active) return;
    const id = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), stepMs);
    return () => clearInterval(id);
  }, [phase, active, stepMs, steps.length]);

  // Création terminée (ou échouée)
  useEffect(() => {
    if (active || phase !== 'on') return;
    if (error) { setPhase('off'); return; }
    const wait = Math.max(0, minMs - (Date.now() - started.current));
    const t1 = setTimeout(() => setStep(steps.length), wait);
    const t2 = setTimeout(() => setPhase('leaving'), wait + 500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [active, phase, error, minMs, steps.length]);

  // Le badge se réduit, puis le symbole file à sa place
  useEffect(() => {
    if (phase !== 'leaving') return;
    let anim: Animation | undefined;
    const timer = setTimeout(() => {
      const el = badge.current;
      if (!el) return;
      const from = el.getBoundingClientRect();
      const to = target ? document.querySelector(target)?.getBoundingClientRect() : null;
      const dx = (to ? to.left + to.width / 2 : 44) - (from.left + from.width / 2);
      const dy = (to ? to.top + to.height / 2 : 44) - (from.top + from.height / 2);
      const s = to ? to.width / 76 : 0.55;
      const end = `translate(${dx}px, ${dy}px) scale(${s})`;
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      anim = el.animate(
        calm
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              { transform: 'none', opacity: 1 },
              { transform: `translate(${dx * 0.8}px, ${dy * 0.35}px) scale(.75)`, offset: 0.5 },
              { transform: end, opacity: 1, offset: 0.9 },
              { transform: end, opacity: 0 },
            ],
        { duration: 900, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' },
      );
      anim.onfinish = () => { setPhase('off'); done.current?.(); };
    }, 400);
    return () => { clearTimeout(timer); anim?.cancel(); };
  }, [phase, target]);

  if (phase === 'off') return null;

  return (
    <div className={`st ${phase === 'leaving' ? 'st-out' : ''}`} role="status" aria-live="polite">
      <style>{CSS}</style>
      <div className="st-bg" />
      <p className="st-quote">{prompt && `«\u00a0${prompt}\u00a0»`}</p>

      <div className="st-center">
        <div className="st-orbit" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{
              '--rx': `min(${235 + (i % 4) * 22}px, 46vw)`,
              '--ry': `${60 + (i % 3) * 10}px`,
              '--d': `${3 + (i % 5) * 0.45}s`,
              '--o': `${-i * 0.83}s`,
              '--z': `${5 + ((i * 7) % 8)}px`,
            } as CSSProperties}><b /></i>
          ))}
        </div>
        <div className="st-badge" ref={badge}>
          <img src={logo} alt="" />
          <span className="st-label">
            <span className="st-text">SeedAI réfléchit</span>
            <span className="st-dots"><i /><i /><i /></span>
          </span>
        </div>
      </div>

      <ol className="st-steps">
        {steps.map((label, i) => (
          <li key={label} className={i < step ? 'done' : i === step ? 'now' : ''}>
            <span aria-hidden="true">{i < step ? '✓' : ''}</span>
            {label}
          </li>
        ))}
      </ol>
      <p className="st-note">Cela peut prendre jusqu’à une minute.</p>
    </div>
  );
}

const CSS = `
@property --st-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
.st { position: fixed; inset: 0; z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 36px; padding: 24px; overflow: hidden; color: #f1fbee; font-family: inherit; }
.st * { box-sizing: border-box; }
.st-bg { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(2,7,2,.96) 30%, rgba(2,7,2,.78)); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); animation: st-in .5s both; transition: opacity .9s .3s; }
.st-quote { position: relative; max-width: 720px; min-height: 1.5em; margin: 0; text-align: center; font-size: 17px; line-height: 1.5; color: #9fb29b; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; animation: st-up .5s .25s both; }
.st-center { position: relative; display: flex; justify-content: center; width: 100%; }
.st-badge { position: relative; display: flex; align-items: center; justify-content: center; gap: 16px; width: min(430px, 100%); height: 96px; border-radius: 48px; background: #010401; border: 1px solid rgba(143,232,58,.4); box-shadow: 0 24px 60px rgba(0,0,0,.6), 0 0 44px rgba(125,235,55,.28); transition: width .38s cubic-bezier(.3,1.25,.5,1), gap .3s; animation: st-pop .55s cubic-bezier(.3,1.35,.5,1) both; }
.st-badge::before { content: ''; position: absolute; inset: -1px; border-radius: inherit; padding: 3px; background: conic-gradient(from var(--st-a), transparent 0 62%, #b8ff6e 86%, transparent); -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; animation: st-spin 1.6s linear infinite; }
.st-badge img { width: 76px; height: auto; flex: none; animation: st-float 1.85s ease-in-out infinite alternate; }
.st-label { display: flex; align-items: baseline; gap: 10px; max-width: 320px; overflow: hidden; white-space: nowrap; transition: max-width .3s, opacity .15s; }
.st-text { font-size: clamp(21px, 6vw, 30px); line-height: 1.4; font-weight: 700; letter-spacing: -.01em; background: linear-gradient(100deg, #8ca785 35%, #fff 50%, #8ca785 65%) 100% 0 / 300% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: st-shine 1.35s linear infinite; }
.st-dots { display: inline-flex; gap: 5px; }
.st-dots i { width: 7px; height: 7px; background: #8fe83a; animation: st-dot .9s ease-in-out infinite; }
.st-dots i:nth-child(2) { animation-delay: .13s; }
.st-dots i:nth-child(3) { animation-delay: .26s; }
.st-orbit { position: absolute; inset: 0; pointer-events: none; animation: st-in .6s .4s both; transition: opacity .25s; }
.st-orbit i { position: absolute; left: 50%; top: 50%; animation: st-x var(--d) var(--o) cubic-bezier(.37,0,.63,1) infinite alternate; }
.st-orbit b { display: block; width: var(--z); height: var(--z); background: #6fd92f; opacity: .7; animation: st-y var(--d) calc(var(--o) - var(--d) / 2) cubic-bezier(.37,0,.63,1) infinite alternate; }
.st-steps { position: relative; min-width: min(380px, 100%); margin: 0; padding: 0; list-style: none; font-size: 17px; }
.st-steps li { display: flex; align-items: center; gap: 14px; height: 36px; opacity: 0; transform: translateY(14px); transition: opacity .35s, transform .35s, color .35s; }
.st-steps li.done { opacity: 1; transform: none; color: #7f977a; }
.st-steps li.now { opacity: 1; transform: none; }
.st-steps li span { display: grid; place-items: center; width: 14px; height: 14px; font-weight: 800; color: #8fe83a; }
.st-steps li.now span { width: 10px; height: 10px; margin: 0 2px; background: #8fe83a; animation: st-turn 1.1s linear infinite; }

.st-note { position: relative; margin: 0; font-size: 13px; color: #6f856a; }
.st-out .st-note { opacity: 0; }
.st-out .st-bg { opacity: 0; animation: none; }
.st-out .st-quote, .st-out .st-steps, .st-out .st-orbit { opacity: 0; animation: none; transition: opacity .25s; }
.st-out .st-badge { width: 96px; gap: 0; animation: none; }
.st-out .st-label { max-width: 0; opacity: 0; }
.st-out .st-badge img { animation: none; }

@keyframes st-in { from { opacity: 0 } }
@keyframes st-up { from { opacity: 0; transform: translateY(12px) } }
@keyframes st-pop { from { opacity: 0; transform: scale(.7) } }
@keyframes st-spin { to { --st-a: 360deg } }
@keyframes st-shine { to { background-position: 0 0 } }
@keyframes st-float { from { transform: translateY(-3px) rotate(-4deg) } to { transform: translateY(3px) rotate(4deg) } }
@keyframes st-dot { 0%, 60%, 100% { opacity: .35; transform: none } 30% { opacity: 1; transform: translateY(-7px) } }
@keyframes st-x { from { transform: translateX(calc(var(--rx) * -1)) } to { transform: translateX(var(--rx)) } }
@keyframes st-y { from { transform: translateY(calc(var(--ry) * -1)) } to { transform: translateY(var(--ry)) } }
@keyframes st-turn { to { transform: rotate(360deg) } }
@media (prefers-reduced-motion: reduce) {
  .st *, .st *::before { animation: none !important; }
  .st-orbit { display: none; }
  .st-text { color: #f1fbee; }
}
`;
