const MAX_EDGE = 2560;
const QUALITY = 0.88;

// Redraws the photo before it leaves the device. That drops its metadata, which on phone photos
// includes the GPS position, and brings a 10 MB original down to a size a web page can load.
export async function preparePhoto(file: File): Promise<Blob> {
    let bitmap: ImageBitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        const isHeic = /\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type);
        throw new Error(isHeic
            ? 'This browser cannot read HEIC photos. Use Safari, or export it as JPEG.'
            : 'This file could not be read as a photo.');
    }

    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff'; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    return new Promise((resolve, reject) => canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('This photo could not be converted.'))),
        'image/jpeg',
        QUALITY,
    ));
}

// The gallery only takes plain letters, digits, spaces, _ and -, and silently ignores an upload
// whose name is taken, so names are cleaned and numbered here.
export function uniqueName(fileName: string, taken: Set<string>): string {
    const stem = fileName
        .replace(/\.[^.]*$/, '')
        .normalize('NFD').replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || 'photo';
    let name = `${stem}.jpg`;
    for (let n = 2; taken.has(name); n += 1) name = `${stem}-${n}.jpg`;
    return name;
}
