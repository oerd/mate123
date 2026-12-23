import React, { useMemo } from 'react';
import { motion } from 'framer-motion';

export type MascotMood = 'neutral' | 'happy' | 'thinking';

interface MascotProps {
    className?: string;
    isAnimating?: boolean;
    feedback?: 'correct' | 'incorrect' | null;
    mood?: MascotMood;
}

const INK = { light: '#000000', dark: '#FFFFFF' } as const;
type MascotTheme = keyof typeof INK;

const IMAGE_CLASS = 'w-full h-full drop-shadow-[4px_4px_0_var(--neo-shadow)]';

const face = (mood: MascotMood, ink: string): string => {
    if (mood === 'happy') {
        return `
            <path d="M64 102 Q80 84 96 102" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>
            <path d="M104 102 Q120 84 136 102" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>
            <path d="M68 124 Q100 172 132 124 Z" fill="white" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
            <path d="M82 134 Q100 160 118 134 Z" fill="#EF4444"/>`;
    }

    const thinking = mood === 'thinking';
    const eyes = [80, 120].map((cx) => `
            <circle cx="${cx}" cy="100" r="18" fill="white" stroke="${ink}" stroke-width="6"/>
            <circle cx="${thinking ? cx + 6 : cx}" cy="${thinking ? 94 : 100}" r="6" fill="black"/>
            <circle cx="${cx + 4}" cy="96" r="3" fill="white"/>`).join('');

    if (thinking) {
        return `${eyes}
            <path d="M62 78 L94 84" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
            <path d="M106 80 L138 66" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
            <path d="M84 142 Q100 134 116 142" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`;
    }

    return `${eyes}
            <path d="M75 130 Q100 160 125 130" fill="white" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
            <path d="M85 136 Q100 150 115 136" fill="#EF4444"/>`;
};

const arms = (mood: MascotMood, ink: string): string => {
    if (mood === 'happy') {
        return `
            <path d="M42 130 Q10 110 22 86" fill="#A855F7" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
            <circle cx="18" cy="82" r="12" fill="#4ADE80" stroke="${ink}" stroke-width="6"/>
            <path d="M158 130 Q190 110 178 86" fill="#A855F7" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
            <circle cx="182" cy="82" r="12" fill="#4ADE80" stroke="${ink}" stroke-width="6"/>`;
    }

    return `
            <path d="M42 130 Q10 140 20 160" fill="#A855F7" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
            <circle cx="15" cy="155" r="12" fill="#4ADE80" stroke="${ink}" stroke-width="6"/>
            <path d="M5 155 L10 145" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>
            <path d="M158 130 Q190 140 180 160" fill="#A855F7" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>
            <circle cx="185" cy="155" r="12" fill="#4ADE80" stroke="${ink}" stroke-width="6"/>
            <path d="M195 155 L190 145" stroke="${ink}" stroke-width="6" stroke-linecap="round"/>`;
};

// Kept as an image rather than inline SVG: page-darkening tools such as Dark Reader (Brave's Night Mode)
// recolour inline shapes one by one, darkening large fills and lightening small ones like the pupils.
const mascotImage = (mood: MascotMood, theme: MascotTheme): string => {
    const ink = INK[theme];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none">
            <path d="M50 80 C30 60, 30 30, 40 20 C45 30, 60 50, 70 60 Z" fill="#FB923C" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>
            <path d="M150 80 C170 60, 170 30, 160 20 C155 30, 140 50, 130 60 Z" fill="#FB923C" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>
            <path d="M40 180 C40 80, 160 80, 160 180 Z" fill="#A855F7" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>
            <path d="M60 180 C60 120, 140 120, 140 180 Z" fill="#FB923C" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>
            ${face(mood, ink)}
            ${arms(mood, ink)}
        </svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg.replace(/\s*\n\s*/g, ''))}`;
};

export const Mascot = ({ className = '', isAnimating = false, feedback = null, mood }: MascotProps) => {
    const resolvedMood: MascotMood = mood ?? (feedback === 'correct' ? 'happy' : feedback === 'incorrect' ? 'thinking' : 'neutral');
    const images = useMemo(() => ({
        light: mascotImage(resolvedMood, 'light'),
        dark: mascotImage(resolvedMood, 'dark'),
    }), [resolvedMood]);

    const getAnimationVariants = () => {
        if (!isAnimating) return { x: 0, y: 0 };
        if (feedback === 'incorrect') {
            return {
                x: [-15, 15, -15, 15, 0],
                transition: { duration: 0.4 }
            };
        }
        if (feedback === 'correct') {
            return {
                y: [0, -60, 0, -30, 0],
                transition: { duration: 0.5 }
            };
        }
        return { x: 0, y: 0 };
    };

    return (
        <motion.div
            className={`relative ${className}`}
            aria-hidden="true"
            data-mood={resolvedMood}
            animate={getAnimationVariants()}
        >
            {/* eslint-disable-next-line @next/next/no-img-element -- inline data URI, nothing for next/image to optimise */}
            <img src={images.light} alt="" className={`${IMAGE_CLASS} dark:hidden`} />
            {/* eslint-disable-next-line @next/next/no-img-element -- inline data URI, nothing for next/image to optimise */}
            <img src={images.dark} alt="" className={`${IMAGE_CLASS} hidden dark:block`} />
        </motion.div>
    );
};
