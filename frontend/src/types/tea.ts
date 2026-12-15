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
  amount: number;
  createdAt: string;
  updatedAt: string;
  favorite: boolean;
}

export interface DirectoryItem {
  id: number;
  name: string;
}

export interface TeaList {
  items: Tea[];
  total: number;
}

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
