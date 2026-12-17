const MAX_AVATAR_FILE_BYTES = 10 * 1024 * 1024;
const AVATAR_SIZE = 256;

export function validateAvatarFile(file: Pick<File, 'type' | 'size'>): string | null {
  if (!file.type || !file.type.startsWith('image/')) {
    return '请选择图片格式的头像文件（支持 PNG、JPG、WebP）。';
  }
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    return '头像图片不能超过 10 MB，请换一张较小的图片。';
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('无法读取图片内容。'));
    };
    reader.onerror = () => reject(new Error('读取图片失败，请重试。'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片解析失败，请换一张图片重试。'));
    img.src = src;
  });
}

/**
 * Center-crop and compress user-selected avatars to 256x256 WebP/JPEG (~15-30 KB)
 * so localStorage and cloud archives never hit quota limits.
 */
export async function compressAvatarFile(file: File): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) throw new Error(validationError);

  const objectUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
    ? URL.createObjectURL(file)
    : null;
  try {
    const src = objectUrl ?? (await readFileAsDataUrl(file));
    const img = await loadImage(src);
    const canvas = document.createElement('canvas');
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('当前浏览器不支持头像裁切。');

    const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
    const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

    const webp = canvas.toDataURL('image/webp', 0.82);
    if (webp.startsWith('data:image/webp')) return webp;
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
