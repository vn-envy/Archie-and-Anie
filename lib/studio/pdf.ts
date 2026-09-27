/** A minimal PDF 1.4 writer for image-only documents: each page is one baseline JPEG drawn
 *  full-bleed (DCTDecode, so the bytes are embedded as-is and nothing is re-encoded). It is all a
 *  LinkedIn document carousel needs, and ~60 lines beats shipping a PDF library to the browser. */
export type PdfPage = { jpeg: Uint8Array };
/** Pixel size from the JPEG's start-of-frame marker; refuses anything that is not a JPEG. */
export function jpegSize(b: Uint8Array) {
    if (b[0] !== 0xff || b[1] !== 0xd8) throw Error('Not a JPEG image.');
    for (let i = 2; i + 9 < b.length;) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1], length = b[i + 2] << 8 | b[i + 3];
        // SOF0–SOF15 carry the frame size, except DHT (C4), JPG (C8) and DAC (CC).
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: b[i + 5] << 8 | b[i + 6], width: b[i + 7] << 8 | b[i + 8], components: b[i + 9] };
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
        i += 2 + length;
    }
    throw Error('JPEG frame size not found.');
}
/** Page size in points: pixels at 144 dpi, so a 1080 px page is 7.5 in wide and prints sharp. */
export function jpegPdf(pages: PdfPage[], title = 'Archie & Anie') {
    if (!pages.length) throw Error('A PDF needs at least one page.');
    const enc = new TextEncoder(), chunks: Uint8Array[] = [], offsets: number[] = [];
    let length = 0;
    const put = (v: string | Uint8Array) => { const bytes = typeof v === 'string' ? enc.encode(v) : v; chunks.push(bytes); length += bytes.length; };
    const object = (n: number, body: string, stream?: Uint8Array) => { offsets[n] = length; put(`${n} 0 obj\n${body}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); };
    // Info strings are written as UTF-16BE hex, which needs no escaping and survives any title.
    const utf16 = (s: string) => '<FEFF' + Array.from(s.slice(0, 200)).map(ch => { const c = ch.codePointAt(0)!; return c > 0xffff ? [0xd800 + ((c - 0x10000) >> 10), 0xdc00 + ((c - 0x10000) & 0x3ff)] : [c]; }).flat().map(u => u.toString(16).padStart(4, '0')).join('').toUpperCase() + '>';
    // The high-byte comment tells transfer tools the file is binary.
    put('%PDF-1.4\n'); put(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
    const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ');
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
    object(3, `<< /Title ${utf16(title)} /Producer (Archie & Anie) >>`);
    pages.forEach((page, i) => {
        const n = 4 + i * 3, frame = jpegSize(page.jpeg), w = +(frame.width / 2).toFixed(2), h = +(frame.height / 2).toFixed(2);
        const draw = enc.encode(`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`);
        object(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
        object(n + 1, `<< /Type /XObject /Subtype /Image /Width ${frame.width} /Height ${frame.height} /ColorSpace ${frame.components === 1 ? '/DeviceGray' : '/DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>`, page.jpeg);
        object(n + 2, `<< /Length ${draw.length} >>`, draw);
    });
    const count = 4 + pages.length * 3, xref = length;
    put(`xref\n0 ${count}\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
    put(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const out = new Uint8Array(length);
    let at = 0;
    for (const c of chunks) { out.set(c, at); at += c.length; }
    return out;
}
