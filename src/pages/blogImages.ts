const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const imageSizeLimit = 2 * 1024 * 1024;
export const blogImageAccept = imageTypes.join(',');

export function isBlogImageUpload(source: string) {
  return /^data:image\/(?:jpeg|png|webp|gif);base64,/.test(source) &&
    source.length <= Math.ceil(imageSizeLimit / 3) * 4 + 24 &&
    /^[A-Za-z\d+/]+={0,2}$/.test(source.slice(source.indexOf(',') + 1));
}

export async function readBlogImage(file: File): Promise<string> {
  if (!imageTypes.includes(file.type)) throw new Error('Choose a JPEG, PNG, WebP, or GIF image.');
  if (file.size > imageSizeLimit) throw new Error('Choose an image that is 2 MB or smaller.');

  return new Promise((resolve, reject) => {
    const unreadable = () => reject(new Error('Could not open this image. Choose another file.'));
    const reader = new FileReader();
    reader.onerror = unreadable;
    reader.onabort = unreadable;
    reader.onload = () => {
      const source = reader.result;
      if (typeof source !== 'string' || !isBlogImageUpload(source)) {
        unreadable();
        return;
      }
      const image = new Image();
      image.onerror = unreadable;
      image.onload = () => resolve(source);
      image.src = source;
    };
    reader.readAsDataURL(file);
  });
}
