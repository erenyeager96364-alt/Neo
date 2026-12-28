import type { Attachment } from '../types/chat';
import { createId } from './storage';

const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_MODEL_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_BYTES = 500 * 1024;
const MAX_GENERIC_BINARY_BYTES = 8 * 1024 * 1024;

const IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const TEXT_MODEL_EXTS = new Set(['obj', 'ply', 'gltf']);
const BINARY_MODEL_EXTS = new Set(['glb']);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read text file.'));
    reader.readAsText(file);
  });
}

function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new Error('Failed to read binary file.'));
    reader.readAsArrayBuffer(file);
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function looksLikeAsciiStl(buffer: ArrayBuffer): boolean {
  const sample = new TextDecoder().decode(buffer.slice(0, Math.min(256, buffer.byteLength)));
  if (!sample.trimStart().toLowerCase().startsWith('solid')) return false;
  return !sample.includes('\u0000');
}

export async function readUploadedFile(
  file: File
): Promise<{ attachment?: Attachment; error?: string }> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  // 1. Images (sent as multimodal vision input)
  if (IMAGE_TYPES.has(file.type)) {
    if (file.size > MAX_IMAGE_BYTES) {
      return { error: `${file.name} exceeds the 6 MB image limit.` };
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const base64 = dataUrl.split(',')[1] ?? '';
      return {
        attachment: {
          id: createId('att'),
          type: 'image',
          name: file.name || 'image.png',
          mimeType: file.type,
          size: file.size,
          data: base64,
          previewUrl: dataUrl,
        },
      };
    } catch {
      return { error: `Could not read ${file.name}.` };
    }
  }

  // 2. 3D Models (.obj, .stl, .ply, .gltf, .glb)
  if (TEXT_MODEL_EXTS.has(ext) || BINARY_MODEL_EXTS.has(ext) || ext === 'stl') {
    if (file.size > MAX_MODEL_BYTES) {
      return { error: `${file.name} exceeds the 8 MB 3D model limit.` };
    }
    try {
      if (BINARY_MODEL_EXTS.has(ext)) {
        const buffer = await readFileAsArrayBuffer(file);
        return {
          attachment: {
            id: createId('att'),
            type: 'model3d',
            name: file.name,
            mimeType: 'model/gltf-binary',
            size: file.size,
            data: arrayBufferToBase64(buffer),
            isBase64: true,
          },
        };
      }
      if (ext === 'stl') {
        const buffer = await readFileAsArrayBuffer(file);
        if (looksLikeAsciiStl(buffer)) {
          const text = new TextDecoder().decode(buffer);
          return {
            attachment: {
              id: createId('att'),
              type: 'model3d',
              name: file.name,
              mimeType: 'model/stl',
              size: file.size,
              data: text,
              isBase64: false,
              lineCount: text.split('\n').length,
            },
          };
        }
        return {
          attachment: {
            id: createId('att'),
            type: 'model3d',
            name: file.name,
            mimeType: 'model/stl',
            size: file.size,
            data: arrayBufferToBase64(buffer),
            isBase64: true,
          },
        };
      }
      const text = await readFileAsText(file);
      return {
        attachment: {
          id: createId('att'),
          type: 'model3d',
          name: file.name,
          mimeType: ext === 'gltf' ? 'model/gltf+json' : `text/${ext}`,
          size: file.size,
          data: text,
          isBase64: false,
          lineCount: text.split('\n').length,
        },
      };
    } catch {
      return { error: `Could not read 3D model ${file.name}.` };
    }
  }

  // 3. Text / code / data / SVG / Markdown files
  if (file.size <= MAX_TEXT_BYTES) {
    try {
      const text = await readFileAsText(file);
      if (!text.includes('\u0000')) {
        return {
          attachment: {
            id: createId('att'),
            type: 'text',
            name: file.name,
            mimeType: file.type || 'text/plain',
            size: file.size,
            data: text,
            lineCount: text.split('\n').length,
          },
        };
      }
    } catch {
      // Fall through to binary handling
    }
  }

  // 4. Generic binary files (safe metadata attachment without crashing)
  if (file.size > MAX_GENERIC_BINARY_BYTES) {
    return { error: `${file.name} exceeds the 8 MB file limit.` };
  }
  return {
    attachment: {
      id: createId('att'),
      type: 'binary',
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      data: '',
      isBase64: true,
    },
  };
}
