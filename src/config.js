import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

export const config = {
  // ── Video Dimensions (9:16 vertical short) ──
  video: {
    width: 1080,
    height: 1920,
    fps: 30,
    sceneDurationSec: 4,
    totalScenes: 5,
    transitionDurationSec: 0.5,
  },

  // ── Style ──
  style: {
    name: 'Zack D. Films 3D CGI',
    imagePrefix: '3D CGI render, high quality, cinematic lighting, dramatic angle, detailed, 3D animation, dark atmosphere, Unreal Engine,',
    imageSuffix: ', 8k, vertical, dark cinematic colors',
  },

  // ── Paths ──
  paths: {
    root: ROOT,
    output: join(ROOT, 'output'),
    images: join(ROOT, 'output', 'images'),
    audio: join(ROOT, 'output', 'audio'),
    temp: join(ROOT, 'output', 'temp'),
    assets: join(ROOT, 'assets'),
    music: join(ROOT, 'assets', 'music'),
    fonts: join(ROOT, 'assets', 'fonts'),
  },

  // ── TTS ──
  tts: {
    voice: 'en-US-GuyNeural',
    rate: '+10%',
    pitch: '-5Hz',
  },

  // ── Ollama (Local LLM) ──
  ollama: {
    baseUrl: 'http://localhost:11434',
    model: 'qwen2.5-coder:7b', // User already has this
  },

  // ── Pollinations Image ──
  pollinations: {
    baseUrl: 'https://pollinations.ai/p',
    width: 1080,
    height: 1920,
    model: 'flux',
  },

  // ── FFmpeg ──
  ffmpeg: {
    binDir: 'C:\\Users\\rusha\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.0.1-full_build\\bin',
  },
};

// Helper: get PATH with FFmpeg included
export function getEnvWithFFmpeg() {
  const isWin = process.platform === 'win32';
  const pathSep = isWin ? ';' : ':';

  // On Linux/Docker, ffmpeg is usually in /usr/bin or already in path
  if (!isWin) return { ...process.env };

  return {
    ...process.env,
    PATH: `${config.ffmpeg.binDir}${pathSep}${process.env.PATH}`,
  };
}
