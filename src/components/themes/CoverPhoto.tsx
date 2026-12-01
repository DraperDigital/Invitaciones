import { useEffect, useState, type CSSProperties } from 'react';
import './CoverPhoto.css';

/**
 * Foto de portada a pantalla completa que no corta caras en computadora.
 * En celular se ve a sangre (cover). En pantallas anchas, si la foto es vertical,
 * se muestra completa al centro y los lados se rellenan con la misma foto desenfocada.
 */

export function usePortrait(src?: string | null) {
    const [portrait, setPortrait] = useState(false);
    useEffect(() => {
        if (!src) return;
        let alive = true;
        const im = new Image();
        im.onload = () => { if (alive) setPortrait(im.naturalHeight > im.naturalWidth * 1.05); };
        im.src = src;
        return () => { alive = false; };
    }, [src]);
    return portrait;
}

interface Props {
    src: string;
    alt?: string;
    className?: string;
    imgClassName?: string;
    style?: CSSProperties;
    position?: string;
}

export default function CoverPhoto({ src, alt = '', className = '', imgClassName = '', style, position }: Props) {
    const portrait = usePortrait(src);
    return (
        <div className={`cvp ${portrait ? 'cvp--portrait' : ''} ${className}`} style={style}>
            <img className="cvp-back" src={src} alt="" aria-hidden="true" />
            <img className={`cvp-img ${imgClassName}`} src={src} alt={alt} style={position ? { objectPosition: position } : undefined} />
        </div>
    );
}
