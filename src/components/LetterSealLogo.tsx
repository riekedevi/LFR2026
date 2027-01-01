export const ENVELOPE_LOGO_SRC = '/assets/aistudio/image_2fb560be.png';

interface LetterEnvelopeLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<LetterEnvelopeLogoProps['size']>, string> = {
  xs: 'w-9 h-[23px] rounded-[2px]',
  sm: 'w-12 h-[30px] rounded-[2px]',
  md: 'w-20 h-[50px] sm:w-24 sm:h-[60px] rounded-[3px]',
  lg: 'w-28 h-[70px] rounded-[3px]',
};

/**
 * Full Pink Fanta sealed-envelope image logo from the front landing screen.
 */
export function LetterEnvelopeLogo({ size = 'sm', className = '' }: LetterEnvelopeLogoProps) {
  return (
    <span
      className={`relative inline-block overflow-hidden shrink-0 border border-white/85 bg-[#FF4D94] shadow-[0_8px_18px_-8px_rgba(196,18,87,0.55)] select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      <img
        src={ENVELOPE_LOGO_SRC}
        alt=""
        className="w-full h-full object-cover block"
      />
    </span>
  );
}
