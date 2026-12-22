import type { CategoryItem } from '../types/kas';

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  {
    id: 'cat-kas',
    name: 'Kas',
    icon: 'kas',
    color: 'emerald',
    isDefault: true,
    isDeleted: false,
    order: 1,
  },
  {
    id: 'cat-konsumsi',
    name: 'Konsumsi',
    icon: 'konsumsi',
    color: 'yellow',
    isDefault: true,
    isDeleted: false,
    order: 2,
  },
  {
    id: 'cat-rekreasi',
    name: 'Rekreasi',
    icon: 'rekreasi',
    color: 'violet',
    isDefault: true,
    isDeleted: false,
    order: 3,
  },
  {
    id: 'cat-transportasi',
    name: 'Transportasi',
    icon: 'transportasi',
    color: 'blue',
    isDefault: true,
    isDeleted: false,
    order: 4,
  },
  {
    id: 'cat-lainnya',
    name: 'Lainnya',
    icon: 'lainnya',
    color: 'slate',
    isDefault: true,
    isDeleted: false,
    order: 5,
  },
];
