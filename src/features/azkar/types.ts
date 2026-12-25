export type DhikrType = 'quran' | 'dhikr';
export type ReviewStatus = 'imported' | 'reviewed';

export interface Dhikr {
  id: string;
  type: DhikrType;
  text: string;
  count: number;
  source?: string;
  grade?: string;
  reference?: string;
  status: ReviewStatus;
  origin?: string;
  note?: string;
  sample?: boolean;
}

export interface Category {
  id: string;
  title: string;
  items: Dhikr[];
}
