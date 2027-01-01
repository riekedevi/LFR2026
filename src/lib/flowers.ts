import type { FlowerDesignId } from '../types';

export interface FlowerDesignMeta {
  id: Exclude<FlowerDesignId, 'none'>;
  name: string;
  label: string;
  meaning: string;
  accent: string;
  bgTint: string;
  borderTint: string;
  ribbonColor: string;
  petalColors: string[];
  petalShape: 'round' | 'pointed' | 'heart' | 'narrow' | 'tiny';
}

export const DEFAULT_FLOWER_DESIGN: Exclude<FlowerDesignId, 'none'> = 'pink_roses';

export const FLOWER_DESIGNS: FlowerDesignMeta[] = [
  {
    id: 'pink_roses',
    name: 'Pink Fanta Roses',
    label: 'Mawar Pink',
    meaning: 'Hangat, tulus & penuh kasih',
    accent: '#F51B6E',
    bgTint: '#FFF0F6',
    borderTint: '#FF8FB8',
    ribbonColor: '#F51B6E',
    petalColors: ['#F51B6E', '#FF5C9E', '#FFA1C6', '#D1125C'],
    petalShape: 'round',
  },
  {
    id: 'tulips',
    name: 'Spring Tulips',
    label: 'Tulip Pastel',
    meaning: 'Awal baru yang lembut & manis',
    accent: '#EC487F',
    bgTint: '#FFF4F6',
    borderTint: '#F9A8BE',
    ribbonColor: '#F06A98',
    petalColors: ['#F472B6', '#FB7185', '#FBCFE8', '#FFF1F2'],
    petalShape: 'pointed',
  },
  {
    id: 'sunflowers',
    name: 'Golden Sunflowers',
    label: 'Bunga Matahari',
    meaning: 'Ceria, hangat & membawa semangat',
    accent: '#D97706',
    bgTint: '#FFFBEB',
    borderTint: '#FCD34D',
    ribbonColor: '#D97706',
    petalColors: ['#FACC15', '#F59E0B', '#FDE047', '#FBBF24'],
    petalShape: 'pointed',
  },
  {
    id: 'cherry_blossom',
    name: 'Sakura Blossom',
    label: 'Bunga Sakura',
    meaning: 'Momen indah & harapan baru',
    accent: '#E86FA2',
    bgTint: '#FFF5F9',
    borderTint: '#FBCFE8',
    ribbonColor: '#E15E96',
    petalColors: ['#FBCFE8', '#F9A8D4', '#FCE7F3', '#F472B6'],
    petalShape: 'heart',
  },
  {
    id: 'lavender',
    name: 'Soft Lavender',
    label: 'Lavender',
    meaning: 'Tenang, damai & menenangkan',
    accent: '#7C5AC2',
    bgTint: '#F7F3FF',
    borderTint: '#C4B5FD',
    ribbonColor: '#8B6FD1',
    petalColors: ['#A78BFA', '#8B5CF6', '#C4B5FD', '#DDD6FE'],
    petalShape: 'narrow',
  },
  {
    id: 'peonies',
    name: 'Blush Peonies',
    label: 'Peony Rimbun',
    meaning: 'Beruntung, bahagia & romantis',
    accent: '#DF3B76',
    bgTint: '#FFF2F7',
    borderTint: '#FDA4C4',
    ribbonColor: '#DF3B76',
    petalColors: ['#F48FB1', '#F8BBD0', '#EC407A', '#FCE4EC'],
    petalShape: 'round',
  },
  {
    id: 'daisies',
    name: 'White Daisies',
    label: 'Daisy Putih',
    meaning: 'Sederhana, tulus & penuh senyum',
    accent: '#CA8A04',
    bgTint: '#FEFCE8',
    borderTint: '#FDE047',
    ribbonColor: '#EAB308',
    petalColors: ['#FFFFFF', '#FEF9C3', '#FFFBEB', '#FDE68A'],
    petalShape: 'narrow',
  },
  {
    id: 'lilies',
    name: 'Pure Lilies',
    label: 'Bunga Lily',
    meaning: 'Anggun, murni & penuh respek',
    accent: '#DB2777',
    bgTint: '#FFF5F8',
    borderTint: '#F9A8D4',
    ribbonColor: '#E16094',
    petalColors: ['#FFFFFF', '#FCE7F3', '#FBCFE8', '#F9A8D4'],
    petalShape: 'pointed',
  },
  {
    id: 'baby_breath',
    name: "Baby's Breath",
    label: "Baby's Breath",
    meaning: 'Kasih yang lembut & abadi',
    accent: '#E06D97',
    bgTint: '#FFF7FA',
    borderTint: '#F9C4D8',
    ribbonColor: '#E884A8',
    petalColors: ['#FFFFFF', '#FCE7F3', '#F8FAFC', '#FBCFE8'],
    petalShape: 'tiny',
  },
  {
    id: 'hydrangea',
    name: 'Blue Hydrangea',
    label: 'Hydrangea Biru',
    meaning: 'Syukur, hangat & penuh pengertian',
    accent: '#4F7FD9',
    bgTint: '#F0F6FF',
    borderTint: '#93C5FD',
    ribbonColor: '#60A5FA',
    petalColors: ['#93C5FD', '#60A5FA', '#BFDBFE', '#C7D2FE'],
    petalShape: 'round',
  },
];

export const VALID_FLOWER_IDS: FlowerDesignId[] = [
  'none',
  ...FLOWER_DESIGNS.map((f) => f.id),
];

export function resolveFlowerDesignId(id?: string | null): FlowerDesignId {
  if (!id) return DEFAULT_FLOWER_DESIGN;
  if (VALID_FLOWER_IDS.includes(id as FlowerDesignId)) {
    return id as FlowerDesignId;
  }
  return DEFAULT_FLOWER_DESIGN;
}

export function getFlowerDesignMeta(id?: FlowerDesignId | null): FlowerDesignMeta | null {
  const resolved = resolveFlowerDesignId(id);
  if (resolved === 'none') return null;
  return FLOWER_DESIGNS.find((f) => f.id === resolved) || FLOWER_DESIGNS[0];
}
