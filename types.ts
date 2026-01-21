
export enum NumberStyle {
  TACKLE_TWILL = 'TACKLE_TWILL',
  PRINTED = 'PRINTED'
}

export enum MaterialType {
  COOLMESH = 'COOLMESH',
  SPANDEX = 'SPANDEX',
  DRYFIT = 'DRYFIT'
}

export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export interface UniformConfig {
  playerName: string;
  jerseyNumber: string;
  numberStyle: NumberStyle;
  material: MaterialType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  aspectRatio: AspectRatio;
}

export interface GeneratedImage {
  id: string;
  url: string;
  label: string;
}

export type ViewType = 'FRONT' | 'BACK' | 'LEFT_SIDE' | 'RIGHT_SIDE';
