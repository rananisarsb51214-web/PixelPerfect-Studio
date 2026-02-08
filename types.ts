
export interface HeadshotStyle {
  id: string;
  name: string;
  description: string;
  prompt: string;
  icon: string;
  thumbnail: string;
}

export type AppStep = 'upload' | 'style' | 'generating' | 'result' | 'deleted';

export interface GeneratedImage {
  url: string;
  base64: string;
}
