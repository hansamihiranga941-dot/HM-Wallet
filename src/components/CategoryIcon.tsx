import React from 'react';
import {
  Car,
  Utensils,
  GraduationCap,
  ShoppingBag,
  Gamepad2,
  HeartPulse,
  Zap,
  Package,
  Briefcase,
  Coins,
  Laptop,
  Gift,
  Wallet,
  ArrowLeftRight,
  LucideIcon,
} from 'lucide-react';
import { CategoryId } from '../types/finance.ts';
import { CATEGORIES } from '../utils/categories.ts';

const iconMap: Record<string, LucideIcon> = {
  Car,
  Utensils,
  GraduationCap,
  ShoppingBag,
  Gamepad2,
  HeartPulse,
  Zap,
  Package,
  Briefcase,
  Coins,
  Laptop,
  Gift,
  Wallet,
  ArrowLeftRight,
};

interface CategoryIconProps {
  category: CategoryId;
  size?: number;
  className?: string;
  showBg?: boolean;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  size = 20,
  className = '',
  showBg = true,
}) => {
  const meta = CATEGORIES[category] || CATEGORIES.other_expense;
  const IconComponent = iconMap[meta.icon] || Package;

  if (!showBg) {
    return <IconComponent size={size} style={{ color: meta.color }} className={className} />;
  }

  return (
    <div
      className={`flex items-center justify-center rounded-xl shrink-0 ${className}`}
      style={{
        backgroundColor: meta.bgDark,
        color: meta.color,
        width: Math.max(size * 1.8, 28),
        height: Math.max(size * 1.8, 28),
      }}
    >
      <IconComponent size={size} />
    </div>
  );
};
