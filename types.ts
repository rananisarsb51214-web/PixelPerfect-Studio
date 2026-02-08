
export interface HeadshotStyle {
  id: string;
  name: string;
  description: string;
  prompt: string;
  icon: string;
  thumbnail: string;
}

export type AppStep = 'upload' | 'style' | 'generating' | 'result' | 'deleted';
export type AppMode = 'headshot_studio' | 'image_analysis' | 'video_analysis';

export interface GeneratedImage {
  url: string;
  base64: string;
}

export interface MediaFile {
  dataUrl: string; // Base64 data URL
  mimeType: string;
  name: string;
  type: 'image' | 'video'; // Explicitly define type
}
