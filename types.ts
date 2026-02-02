
export interface StitchedImage {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
}

export interface StitchSettings {
  columns: number;
  gap: number;
  padding: number;
  backgroundColor: string;
  fitMode: 'width' | 'height' | 'contain';
  outputFormat: 'image/png' | 'image/jpeg';
  quality: number;
}

export enum FitMode {
  WIDTH = 'width',
  HEIGHT = 'height',
  CONTAIN = 'contain'
}
