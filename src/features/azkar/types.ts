export type DhikrType = 'quran' | 'hadith' | 'dua';

export interface Dhikr {
  id: string;
  type: DhikrType;
  text: string;
  count: number;
  source: string;
  grade?: string;
  reference?: string;
  sample?: boolean;
}

export interface Category {
  id: string;
  title: string;
  items: Dhikr[];
}
