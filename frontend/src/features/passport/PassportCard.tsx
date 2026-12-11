export function PassportCard({ name, tier, points }: { name: string; tier: string | null; points: number }) {
  return (
    <section className="credit-card" data-tier={tier?.toLowerCase()} aria-label="Volunteer Credit card">
      <div className="credit-card__row">
        <span className="credit-card__issuer">
          <span className="credit-card__mark" aria-hidden="true">
            ✦
          </span>
          Volunteer Credit
        </span>
        <span className="credit-card__tier">
          <span className="sr-only">Tier: </span>
          {tier ?? 'Getting started'}
        </span>
      </div>
      <div className="credit-card__score">
        <span className="credit-card__label">Passport points</span>
        <strong className="credit-card__points">{points}</strong>
      </div>
      <div className="credit-card__row credit-card__row--bottom">
        <span className="min-w-0">
          <span className="credit-card__label">Volunteer</span>
          <strong className="credit-card__name truncate">{name}</strong>
        </span>
        <span className="credit-card__chip" aria-hidden="true" />
      </div>
    </section>
  );
}
