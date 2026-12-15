export type TeaType =
  | 'green'
  | 'white'
  | 'yellow'
  | 'oolong'
  | 'red'
  | 'puer'
  | 'herbal';

export type Teaware =
  | 'gaiwan'
  | 'teapot'
  | 'brewer'
  | 'cup'
  | 'other';

export type TeaRating = 0 | 1 | 2 | 3 | 4 | 5;

export interface Tea {
  id: number;
  name: string;
  type: TeaType;
  rating: TeaRating;
  teaware: Teaware;
  description: string;
  temperature: string;
  region: string;
  shop: string;
  amount: string;
  price_g: string;
  createdAt: string;
  updatedAt: string;
  favorite: boolean;
}

export const teaTypeLabels: Record<TeaType, string> = {
  green: 'Зелёный',
  white: 'Белый',
  yellow: 'Жёлтый',
  oolong: 'Улун',
  red: 'Красный',
  puer: 'Пуэр',
  herbal: 'Травяной',
};

export const teawareLabels: Record<Teaware, string> = {
  gaiwan: 'Гайвань',
  teapot: 'Чайник',
  brewer: 'Заварник',
  cup: 'Чашка',
  other: 'Другое',
};

export const teaTypeOrder: TeaType[] = [
  'green',
  'white',
  'yellow',
  'oolong',
  'red',
  'puer',
  'herbal',
];

export const teawareOrder: Teaware[] = [
  'gaiwan',
  'teapot',
  'brewer',
  'cup',
  'other',
];

export function pluralTeas(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} чай`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} чая`;
  return `${n} чаёв`;
}
