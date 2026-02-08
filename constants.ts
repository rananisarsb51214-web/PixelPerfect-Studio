
import { HeadshotStyle } from './types';

export const STYLE_PRESETS: HeadshotStyle[] = [
  {
    id: 'corporate-grey',
    name: 'Executive Studio',
    description: 'High-end corporate look with a clean charcoal studio backdrop.',
    prompt: 'Transform this casual selfie into a professional corporate headshot. Change clothing to a tailored executive suit or formal blazer. The background should be a premium charcoal grey studio backdrop with professional three-point lighting and sharp focus.',
    icon: '👔',
    thumbnail: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=300&h=300'
  },
  {
    id: 'tech-office',
    name: 'Modern Startup',
    description: 'Casual professional look in a blurred architectural office setting.',
    prompt: 'Transform this selfie into a modern tech professional headshot. Change clothing to premium business casual (sweater or clean polo). The background should be a beautifully blurred modern startup office with floor-to-ceiling windows and natural morning light.',
    icon: '🚀',
    thumbnail: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=300&h=300'
  },
  {
    id: 'vogue-editorial',
    name: 'Vogue Editorial',
    description: 'High-fashion aesthetic with dramatic contrast and lighting.',
    prompt: 'Transform this selfie into a high-fashion editorial portrait. Use dramatic, high-contrast lighting. Change clothing to stylish fashion-forward attire. Minimalist off-white studio background with sharp shadows for a magazine look.',
    icon: '📸',
    thumbnail: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300&h=300'
  },
  {
    id: 'academic-scholar',
    name: 'Academic Scholar',
    description: 'Sophisticated intellectual look with a library background.',
    prompt: 'Transform this selfie into a distinguished academic headshot. The background should be a warm, blurred library with mahogany shelves and soft ambient light. Change clothing to a smart academic blazer or turtleneck.',
    icon: '🎓',
    thumbnail: 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&q=80&w=300&h=300'
  },
  {
    id: 'outdoor-natural',
    name: 'Outdoor Natural',
    description: 'Warm headshot with soft golden hour lighting and greenery.',
    prompt: 'Transform this selfie into a natural professional headshot. Use soft, golden hour outdoor lighting. The background should be a beautiful blurred botanical setting with lush greenery and soft bokeh effects.',
    icon: '🌿',
    thumbnail: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=300&h=300'
  },
  {
    id: 'creative-neon',
    name: 'Creative Neon',
    description: 'Vibrant, colorful rim lighting for modern creators.',
    prompt: 'Transform this selfie into a creative professional portrait. Use vibrant cyan and magenta rim lighting. The background should be a dark, moody creative studio. Maintain a sharp focus on the subjects face while adding cinematic color grading.',
    icon: '🎨',
    thumbnail: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&q=80&w=300&h=300'
  },
  {
    id: 'heritage-mono',
    name: 'Heritage Mono',
    description: 'Timeless black & white with soft focus and classic textures.',
    prompt: 'Transform this selfie into a timeless black and white professional headshot. Use soft, classic film-style lighting. The background should be a simple textured wall with gentle vignette. High dynamic range in the greyscale tones.',
    icon: '🎞️',
    thumbnail: 'https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&q=80&w=300&h=300'
  },
  {
    id: 'minimalist-white',
    name: 'Minimalist White',
    description: 'High-key studio look with sharp focus and bright tones.',
    prompt: 'Transform this selfie into a high-end minimalist professional headshot. The background should be stark white. Professional high-key lighting, sharp facial details, and smart neutral professional attire.',
    icon: '✨',
    thumbnail: 'https://images.unsplash.com/photo-1552058544-f2b08422138a?auto=format&fit=crop&q=80&w=300&h=300'
  }
];
