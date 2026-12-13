'use client';

import { useSeason, ChristmasTrim } from './Season';
import { christmas, hero, heroLabels as labels } from '@/lib/seasonalTheme';
import Image from 'next/image';
import { FaArrowDown, FaArrowRight, FaMapMarkerAlt, FaUtensils } from 'react-icons/fa';

type MenuHeroProps = {
    isOpen: boolean;
    openingLabel: string | null;
    loading?: boolean;
    onExplore: () => void;
    onInfo?: () => void;
};

export default function MenuHero({ isOpen, openingLabel, loading, onExplore, onInfo }: MenuHeroProps) {
    const season = useSeason();
    const copy = hero[season ?? 'off'];
    return (
        <section className="menu-hero storefront-hero" aria-labelledby="menu-welcome">
            <div className="storefront-hero-copy">
                <span className="storefront-eyebrow"><span /> {copy.eyebrow}</span>
                <h1 id="menu-welcome">{copy.firstLine}<br />{copy.secondLine}<em>{copy.highlight}</em></h1>
                <p>{copy.description}</p>
                <div className="storefront-hero-actions">
                    <button type="button" className="storefront-primary" disabled={loading} onClick={onExplore}>{labels.order} <FaArrowDown aria-hidden="true" /></button>
                    {onInfo && <button type="button" className="storefront-info-link" onClick={onInfo}>{labels.about} <FaArrowRight aria-hidden="true" /></button>}
                </div>
                <div className="storefront-hero-details">
                    <span><FaMapMarkerAlt aria-hidden="true" /> {labels.city}</span>
                    <span className={isOpen ? 'storefront-status is-open' : 'storefront-status'}><i />{loading ? labels.loading : isOpen ? labels.open : openingLabel ?? labels.closed}</span>
                </div>
            </div>
            <HeroPhoto />
        </section>
    );
}

function HeroPhoto() {
    const season = useSeason();
    const natal = season === 'natal';
    const copy = hero[season ?? 'off'];
    return (
        <div className="storefront-hero-photo">
            <Image
                src={copy.image}
                alt={copy.alt}
                fill
                preload
                fetchPriority="high"
                sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1023px) calc(50vw - 36px), (max-width: 1280px) calc(50vw - 42px), 598px"
                className="object-cover"
            />
            {natal && <ChristmasTrim />}
            <div className="storefront-photo-caption"><span><FaUtensils aria-hidden="true" /></span><div><strong>{labels.caption}</strong><small>{labels.captionDetail}</small></div></div>
            <span className="storefront-photo-stamp" aria-hidden="true">
                {natal ? <b>{christmas.greeting}</b> : (
                    <>
                        <span>{labels.stamp[0]}</span>
                        <b>{labels.stamp[1]}<br />{labels.stamp[2]}</b>
                        <span>{labels.stamp[3]}</span>
                    </>
                )}
            </span>
        </div>
    );
}
