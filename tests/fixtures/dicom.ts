// Synthetic 2 × 2 CT slices in Explicit VR Little Endian transfer syntax.
import {Buffer} from 'node:buffer'

function word(value: number) {
    const bytes = Buffer.alloc(2)
    bytes.writeUInt16LE(value)
    return bytes
}

function element(tag: number, vr: string, value: Buffer | string) {
    let bytes = Buffer.isBuffer(value) ? value : Buffer.from(value)
    if (bytes.length % 2) bytes = Buffer.concat([bytes, Buffer.from([vr === 'UI' ? 0 : 32])])
    const longLength = vr === 'OB' || vr === 'OW'
    const header = Buffer.alloc(longLength ? 12 : 8)
    header.writeUInt16LE(tag >>> 16)
    header.writeUInt16LE(tag & 0xffff, 2)
    header.write(vr, 4)
    if (longLength) header.writeUInt32LE(bytes.length, 8)
    else header.writeUInt16LE(bytes.length, 6)
    return Buffer.concat([header, bytes])
}

export const studyUID = '1.2.826.0.1.3680043.10.545.1'
export const seriesUID = studyUID + '.1'
const ct = '1.2.840.10008.5.1.4.1.1.2'

export function slice(name: string, options: {
    study?: string | null
    series?: string | null
    z?: number
    value?: number
    description?: string
} = {}) {
    const {study = studyUID, series = seriesUID, z = 0, value = -3, description} = options
    const instance = (series || seriesUID) + '.10.' + (z + 1)
    const meta = Buffer.concat([
        element(0x00020001, 'OB', Buffer.from([0, 1])), element(0x00020002, 'UI', ct),
        element(0x00020003, 'UI', instance), element(0x00020010, 'UI', '1.2.840.10008.1.2.1'),
        element(0x00020012, 'UI', studyUID + '.99'),
    ])
    const metaLength = Buffer.alloc(4)
    metaLength.writeUInt32LE(meta.length)
    const pixels = Buffer.alloc(8)
    for (let i = 0; i < 4; ++i) pixels.writeInt16LE(value + i, i * 2)

    const buffer = Buffer.concat([
        Buffer.alloc(128), Buffer.from('DICM'), element(0x00020000, 'UL', metaLength), meta,
        element(0x00080016, 'UI', ct), element(0x00080018, 'UI', instance),
        element(0x00080060, 'CS', 'CT'),
        ...(description ? [element(0x0008103e, 'LO', description)] : []),
        element(0x00100020, 'LO', 'SYNTHETIC'), element(0x00180050, 'DS', '1'),
        ...(study === null ? [] : [element(0x0020000d, 'UI', study)]),
        ...(series === null ? [] : [element(0x0020000e, 'UI', series)]),
        element(0x00200013, 'IS', String(z + 1)), element(0x00200032, 'DS', ['0', '0', z].join('\\')),
        element(0x00200037, 'DS', ['1', '0', '0', '0', '1', '0'].join('\\')),
        element(0x00280002, 'US', word(1)), element(0x00280004, 'CS', 'MONOCHROME2'),
        element(0x00280010, 'US', word(2)), element(0x00280011, 'US', word(2)),
        element(0x00280030, 'DS', ['1', '1'].join('\\')),
        element(0x00280100, 'US', word(16)), element(0x00280101, 'US', word(16)),
        element(0x00280102, 'US', word(15)), element(0x00280103, 'US', word(1)),
        element(0x7fe00010, 'OW', pixels),
    ])
    return {name, mimeType: 'application/dicom', buffer}
}
