import type { Triple } from '../../src/lib/tile/dataset.ts';

export function value(x: number, y: number, z: number, bits: number) {
  return (17 * x + 71 * y + 1663 * z + 100) % (2 ** bits);
}

// Independently construct an IFD chain, exercising classic TIFF and 64-bit BigTIFF offsets.
export function stack(size: Triple, bits: 8 | 16, big = false, imageJ = false) {
  const [width, height, depth] = size;
  const offsetBytes = big ? 8 : 4;
  const countBytes = big ? 8 : 2;
  const headerBytes = big ? 16 : 8;
  const entryBytes = big ? 20 : 12;
  const description = Buffer.from('ImageJ=1.54p\nunit=\\u00B5m\nspacing=0.25\n\0', 'ascii');
  const tagCount = imageJ ? 14 : 10;
  const ifdBytes = countBytes + tagCount * entryBytes + offsetBytes;
  const stripBytes = width * height * bits / 8;
  const metadataStart = headerBytes + ifdBytes * depth;
  const dataStart = metadataStart + (imageJ ? description.length + 8 : 0);
  const file = Buffer.alloc(dataStart + depth * stripBytes);
  function offset(n: number, p: number) {
    if (big) file.writeBigUInt64LE(BigInt(n), p);
    else file.writeUInt32LE(n, p);
  }
  file.write('II'); file.writeUInt16LE(big ? 43 : 42, 2);
  if (big) file.writeUInt16LE(8, 4);
  offset(headerBytes, big ? 8 : 4);
  if (imageJ) {
    description.copy(file, metadataStart);
    file.writeUInt32LE(4, metadataStart + description.length);
    file.writeUInt32LE(1, metadataStart + description.length + 4);
  }
  for (let z = 0; z < depth; z++) {
    let p = headerBytes + z * ifdBytes;
    if (big) offset(tagCount, p);
    else file.writeUInt16LE(tagCount, p);
    p += countBytes;
    const strip = dataStart + z * stripBytes;
    const tags = [[256, 4, width], [257, 4, height], [258, 3, bits], [259, 3, 1], [262, 3, 1],
      [273, big ? 16 : 4, strip], [277, 3, 1], [278, 4, height], [279, 4, stripBytes], [284, 3, 1]];
    if (imageJ) tags.push([270, 2, metadataStart, description.length],
      [282, 5, metadataStart + description.length], [283, 5, metadataStart + description.length], [296, 3, 1]);
    for (const [tag, type, n, count = 1] of tags.sort((a, b) => a[0] - b[0])) {
      file.writeUInt16LE(tag, p); file.writeUInt16LE(type, p + 2);
      offset(count, p + 4);
      const field = p + 4 + offsetBytes;
      if (type === 16) offset(n, field);
      else if (type === 2 || type === 4 || type === 5) file.writeUInt32LE(n, field);
      else file.writeUInt16LE(n, field);
      p += entryBytes;
    }
    offset(z + 1 === depth ? 0 : headerBytes + (z + 1) * ifdBytes, p);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      file.writeUIntLE(value(x, y, z, bits), strip + (y * width + x) * bits / 8, bits / 8);
    }
  }
  return file;
}
