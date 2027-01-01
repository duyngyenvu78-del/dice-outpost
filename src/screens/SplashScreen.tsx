// Màn nạp dạng poster: Xúc Xắc Ngà Đỏ giữa trời hoàng hôn, bảng tên đúng ngôn ngữ và thanh tiến độ kèm mẹo. Không bao giờ để màn đen.
import { useEffect, useRef, useState } from 'react';
import { SplashArt } from '../art/SplashArt.tsx';
import { t } from '../i18n/index.ts';
import { FitText } from '../ui/FitText.tsx';

const TIPS = ['splash.tip1', 'splash.tip2', 'splash.tip3', 'splash.tip4'] as const;

interface Props {
  ready: boolean;
  reducedMotion: boolean;
  /** Link test ?splash=1: nạp chậm rồi đứng yên, không chuyển màn. */
  hold?: boolean;
  onDone: () => void;
  /** Skin Xúc Xắc đang mặc. */
  dice: string;
}

export function SplashScreen({ ready, reducedMotion, hold = false, onDone, dice }: Props) {
  const duration = hold ? 9000 : reducedMotion ? 600 : 1400;
  const [time, setTime] = useState(0);
  const [firstTip] = useState(() => Math.floor(Date.now() / 1000) % TIPS.length);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => setTime(performance.now() - start), 40);
    return () => window.clearInterval(timer);
  }, []);
  // Chưa nạp xong ngôn ngữ thì thanh dừng ở 92%.
  const percent = Math.min(ready ? 100 : 92, Math.floor((time / duration) * 100));
  useEffect(() => {
    if (!hold && percent >= 100) onDone();
  }, [hold, percent, onDone]);

  const tip = TIPS[(firstTip + Math.floor(time / 2400)) % TIPS.length]!;
  return (
    <div className="splash">
      <SplashArt stage={stage} dice={dice} />
      <div className="splash-stage" ref={stage} />
      <header className="splash-logo">
        {/* Chưa có ngôn ngữ thì để trống, không loé tên tiếng Anh. */}
        <h1 className={`splash-plaque${ready ? '' : ' waiting'}`}><FitText text={ready ? t('app.title') : ''} /></h1>
      </header>
      <footer className="splash-foot">
        <div className="splash-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <span className="track"><i style={{ width: `${percent}%` }} /></span>
        </div>
        <b className="splash-pct">{percent}%</b>
        <p className="splash-tip">{ready ? t(tip) : ''}</p>
      </footer>
    </div>
  );
}
