import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  CreditCard,
  Headphones,
  KeyRound,
  Laptop,
  Package,
  Shirt,
  Wallet,
  Watch,
} from 'lucide-react';
import type { ItemCategory } from '../types/findit';

interface ItemVisualProps {
  imageUrl?: string;
  title: string;
  category: ItemCategory;
  color?: string;
  className?: string;
}

function getCategoryIcon(category: ItemCategory) {
  switch (category) {
    case 'Electronics':
      return Laptop;
    case 'Wallets':
      return Wallet;
    case 'Identity Cards':
      return CreditCard;
    case 'Books':
      return BookOpen;
    case 'Bags':
      return Backpack;
    case 'Keys':
      return KeyRound;
    case 'Clothing':
      return Shirt;
    case 'Accessories':
      return Watch;
    default:
      return Package;
  }
}

export const ItemVisual: React.FC<ItemVisualProps> = ({
  imageUrl,
  title,
  category,
  color,
  className = 'h-48 w-full',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = getCategoryIcon(category);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-900 ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/50 dark:from-[#060B18]/75 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-100 via-blue-50 to-cyan-50 dark:from-[#0F172A] dark:via-[#131C38] dark:to-[#1A1238] p-5 text-center ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 30% 25%, rgba(56, 189, 248, 0.35), transparent 55%), radial-gradient(circle at 80% 80%, rgba(124, 58, 237, 0.35), transparent 50%)',
        }}
      />
      <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-xl border border-cyan-500/30 bg-white/90 text-cyan-700 dark:border-cyan-400/25 dark:bg-slate-900/75 dark:text-cyan-300 shadow-inner">
        {title.toLowerCase().includes('earbud') ? (
          <Headphones className="h-7 w-7" />
        ) : (
          <Icon className="h-7 w-7" />
        )}
      </div>
      <p className="relative z-10 mt-3 max-w-[90%] truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </p>
      <p className="relative z-10 mt-1 text-xs text-slate-600 dark:text-slate-400">
        {category}
        {color ? ` · ${color}` : ''}
      </p>
    </div>
  );
};
