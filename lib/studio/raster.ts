import { pngSize } from './project';
export async function rasterize(svg: string, preview = false, dark = false): Promise<Blob> {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const c = document.createElement('canvas'), size = preview ? { width: 1200, height: 627 } : pngSize(image.width, image.height);
        c.width = size.width;
        c.height = size.height;
        const ctx = c.getContext('2d');
        if (!ctx)
            throw Error('Image export is unavailable in this browser.');
        ctx.fillStyle = svg.match(/data-surface="(#[0-9a-f]{6})"/i)?.[1] || (dark ? '#171923' : '#f8f9fc');
        ctx.fillRect(0, 0, c.width, c.height);
        const s = Math.min(c.width / image.width, c.height / image.height);
        ctx.drawImage(image, (c.width - image.width * s) / 2, (c.height - image.height * s) / 2, image.width * s, image.height * s);
        return await new Promise<Blob>((resolve, reject) => c.toBlob(b => b ? resolve(b) : reject(Error('PNG export failed. Try SVG.'))));
    }
    finally {
        URL.revokeObjectURL(url);
    }
}
/** Draw an SVG that already has the target size (card, carousel page) to PNG or JPEG. JPEG gets
 *  an opaque backdrop first, since it has no alpha channel and would turn transparency black. */
export async function rasterizeExact(svg: string, width: number, height: number, type: 'image/png' | 'image/jpeg' = 'image/png', quality = .88): Promise<Blob> {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        const ctx = c.getContext('2d');
        if (!ctx)
            throw Error('Image export is unavailable in this browser.');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
        return await new Promise<Blob>((resolve, reject) => c.toBlob(b => b ? resolve(b) : reject(Error('Image export failed.')), type, quality));
    }
    finally {
        URL.revokeObjectURL(url);
    }
}
