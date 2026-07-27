/**
 * Resizes and re-encodes an image data URL to keep localStorage usage sane — phone camera
 * photos are often several MB, which alone can blow the ~5-10MB total localStorage quota.
 */
export function compressImageDataUrl(dataUrl, { maxDimension = 1280, quality = 0.75 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('Could not read this image.'));
    img.src = dataUrl;
  });
}
