// Màn nạp ngắn: vòng thiên văn, xúc xắc xoay, tên game, thanh ngọc lục bảo. Không bao giờ để màn đen.
import { useEffect, useState } from 'react';
import { BigDie } from '../art/BigDie.tsx';
import { t } from '../i18n/index.ts';

export function SplashScreen({ ready, reducedMotion, onDone }: { ready: boolean; reducedMotion: boolean; onDone: () => void }) {
  const duration = reducedMotion ? 600 : 1350;
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setElapsed(true), duration);
    return () => window.clearTimeout(timer);
  }, [duration]);
  useEffect(() => {
    if (ready && elapsed) onDone();
  }, [ready, elapsed, onDone]);
  const title = ready ? t('app.title') : 'Dice Outpost';
  return (
    <div className="splash">
      <div className="orrery"><i /><i /><BigDie size={112} className="tumble" /></div>
      <h1>{title}</h1>
      {ready && t('app.subtitle') !== title && <p className="plate">{t('app.subtitle')}</p>}
      <div className="loader"><i style={{ animationDuration: `${duration}ms` }} /></div>
    </div>
  );
}
