import { GameIcon } from '../../components/Icon.tsx';
import { t } from '../../i18n/index.ts';
import { EXCHANGE, GIFT } from '../../meta/progress.ts';

export function ShopTab({ claimed, gems, onClaim, onExchange }: { claimed: boolean; gems: number; onClaim: () => void; onExchange: () => void }) {
  return (
    <div className="page">
      <h1>{t('nav.shop')}</h1>
      <i className="awning" />
      <section className="frame offer">
        <GameIcon name="gift" size={72} />
        <h2>{t('shop.gift')}</h2>
        <p className="prices"><span><GameIcon name="coin" size={24} />+{GIFT.coins}</span><span><GameIcon name="stone" size={24} />+{GIFT.gems}</span></p>
        <button className="btn gold wide" disabled={claimed} onClick={onClaim}>{t(claimed ? 'shop.claimed' : 'shop.claim')}</button>
      </section>
      <section className="frame offer">
        <h2>{t('shop.exchange')}</h2>
        <p className="prices"><span><GameIcon name="stone" size={36} />{EXCHANGE.gems}</span><span aria-hidden>→</span><span><GameIcon name="coin" size={36} />{EXCHANGE.coins}</span></p>
        <button className="btn teal wide" disabled={gems < EXCHANGE.gems} onClick={onExchange}>{t(gems < EXCHANGE.gems ? 'shop.notEnough' : 'shop.swap')}</button>
      </section>
    </div>
  );
}
