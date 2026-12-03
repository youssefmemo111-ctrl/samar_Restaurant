import { useState } from 'react';
import { Coffee, Flame, Leaf, Sparkles, Utensils } from 'lucide-react';
import type { MenuItem } from '../data/catalog';

interface MenuArtworkProps {
  imageUrl?: string;
  motif: MenuItem['motif'];
  alt: string;
  label: string;
}

export function MenuArtwork({ imageUrl, motif, alt, label }: MenuArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE3D8]">
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const renderIcon = () => {
    switch (motif) {
      case 'grill':
        return <Flame className="w-8 h-8 text-[#9A5B25]" strokeWidth={1.4} />;
      case 'brunch':
        return <Utensils className="w-8 h-8 text-[#9A5B25]" strokeWidth={1.4} />;
      case 'coffee':
        return <Coffee className="w-8 h-8 text-[#9A5B25]" strokeWidth={1.4} />;
      case 'botanical':
        return <Leaf className="w-8 h-8 text-[#4A644B]" strokeWidth={1.4} />;
      case 'pastry':
        return <Sparkles className="w-8 h-8 text-[#9A5B25]" strokeWidth={1.4} />;
    }
  };

  return (
    <div className="aspect-[4/3] w-full bg-gradient-to-br from-[#F2EDE6] via-[#EAE3D8] to-[#E2D8C8] flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-35 text-[#C7B7A3]"
        viewBox="0 0 400 300"
        fill="none"
      >
        <circle cx="200" cy="150" r="95" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
        <circle cx="200" cy="150" r="62" stroke="currentColor" strokeWidth="1" />
        <line x1="40" y1="260" x2="360" y2="260" stroke="currentColor" strokeWidth="0.75" />
      </svg>
      <div className="relative z-10 flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-full bg-[#FAF8F5] border border-[#E4DDD3] flex items-center justify-center">
          {renderIcon()}
        </div>
        <span className="text-xs font-medium text-[#5C4D44] max-w-[200px] leading-relaxed">{label}</span>
      </div>
    </div>
  );
}
