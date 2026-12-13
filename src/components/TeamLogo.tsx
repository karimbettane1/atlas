import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';

interface TeamLogoProps {
  src?: string | null;
  name: string;
  shortName?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-11 h-11 text-xs',
  lg: 'w-14 h-14 text-sm',
  xl: 'w-20 h-20 text-base',
};

export const TeamLogo: React.FC<TeamLogoProps> = ({ src, name, shortName, size = 'md', className = '' }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 flex items-center justify-center rounded-lg bg-[#102A43] border border-[#D4AF37]/40 text-[#D4AF37] font-display font-bold select-none ${className}`}
        aria-label={name}
      >
        {shortName ? shortName.slice(0, 3) : <Shield className="w-1/2 h-1/2" />}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} shrink-0 object-contain select-none ${className}`}
    />
  );
};
