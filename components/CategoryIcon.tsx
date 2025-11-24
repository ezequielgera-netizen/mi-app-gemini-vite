import React from 'react';
import { 
  Wallet, Utensils, Car, Home, Film, Zap, HeartPulse, ShoppingBag, 
  Briefcase, Gift, Plane, GraduationCap, Wifi, Smartphone, Coffee, 
  Music, Book, Dumbbell, Tag, PiggyBank, Church, LucideIcon 
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
  'wallet': Wallet,
  'piggy-bank': PiggyBank,
  'utensils': Utensils,
  'car': Car,
  'home': Home,
  'film': Film,
  'zap': Zap,
  'heart-pulse': HeartPulse,
  'shopping-bag': ShoppingBag,
  'briefcase': Briefcase,
  'gift': Gift,
  'plane': Plane,
  'graduation-cap': GraduationCap,
  'wifi': Wifi,
  'smartphone': Smartphone,
  'coffee': Coffee,
  'music': Music,
  'book': Book,
  'dumbbell': Dumbbell,
  'church': Church,
  'tag': Tag
};

interface CategoryIconProps {
  iconName?: string;
  className?: string;
  size?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ iconName, className, size = 16 }) => {
  const IconComponent = (iconName && ICON_MAP[iconName]) ? ICON_MAP[iconName] : Tag;
  return <IconComponent className={className} size={size} />;
};

export const AVAILABLE_ICONS = Object.keys(ICON_MAP);