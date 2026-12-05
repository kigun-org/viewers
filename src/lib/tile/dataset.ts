export type Triple = [number, number, number];
export type BitDepth = 8 | 16;

export interface Volume {
  size: Triple;
  resolution: Triple; // Nanometers per voxel in output XYZ order.
  bits: BitDepth;
  range: [number, number];
}

export interface Dataset extends Volume { name: string }

export function isDataset(value: unknown): value is Dataset {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<Dataset>;
  return typeof data.name === 'string' && data.name.trim().length > 0
    && Array.isArray(data.size) && data.size.length === 3 && data.size.every(n => Number.isSafeInteger(n) && n > 0)
    && Array.isArray(data.resolution) && data.resolution.length === 3 && data.resolution.every(n => Number.isFinite(n) && n > 0)
    && (data.bits === 8 || data.bits === 16)
    && Array.isArray(data.range) && data.range.length === 2 && data.range.every(Number.isFinite)
    && data.range[0] !== data.range[1];
}
