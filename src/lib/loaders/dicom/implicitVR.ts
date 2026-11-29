const encoder = new TextEncoder()
const decoder = new TextDecoder()
const implicitVRLittleEndian = '1.2.840.10008.1.2'
// Stable UUID-derived Implementation Class UID for the file metadata written here.
const implementationClassUID = '2.25.3580192500648615520792424208976653684'

// File meta elements use Explicit VR Little Endian, including when the dataset uses Implicit VR.
function metaElement(element: number, vr: 'UL' | 'OB' | 'UI', value: Uint8Array) {
    const headerLength = vr === 'OB' ? 12 : 8
    const valueLength = value.length + value.length % 2
    const bytes = new Uint8Array(headerLength + valueLength)
    const view = new DataView(bytes.buffer)
    view.setUint16(0, 0x0002, true)
    view.setUint16(2, element, true)
    bytes.set(encoder.encode(vr), 4)
    if (vr === 'OB') view.setUint32(8, valueLength, true)
    else view.setUint16(6, valueLength, true)
    bytes.set(value, headerLength)
    return bytes
}

function withFileMeta(file: File, sopClass: string, sopInstance: string) {
    const meta = [
        metaElement(0x0001, 'OB', new Uint8Array([0, 1])),
        metaElement(0x0002, 'UI', encoder.encode(sopClass)),
        metaElement(0x0003, 'UI', encoder.encode(sopInstance)),
        metaElement(0x0010, 'UI', encoder.encode(implicitVRLittleEndian)),
        metaElement(0x0012, 'UI', encoder.encode(implementationClassUID)),
    ]
    const length = new Uint8Array(4)
    new DataView(length.buffer).setUint32(0, meta.reduce((sum, element) => sum + element.length, 0), true)
    const preamble = new Uint8Array(132)
    preamble.set(encoder.encode('DICM'), 128)
    return new File([preamble, metaElement(0x0000, 'UL', length), ...meta, file], file.name, {
        type: 'application/dicom', lastModified: file.lastModified,
    })
}

/** Recognize a raw implicit-VR image dataset by its leading group 0008 and both SOP UIDs. */
export function wrapImplicitVR(file: File, buffer: ArrayBuffer): File | undefined {
    const view = new DataView(buffer)
    if (buffer.byteLength >= 132 && view.getUint32(128) === 0x4449434d) return // Part 10 'DICM'
    let sopClass: string | undefined
    let previousElement = -1
    for (let offset = 0; offset + 8 <= buffer.byteLength;) {
        const group = view.getUint16(offset, true)
        const element = view.getUint16(offset + 2, true)
        const length = view.getUint32(offset + 4, true)
        offset += 8
        if (group !== 0x0008 || element <= previousElement || element > 0x0018
            || length % 2 || offset + length > buffer.byteLength) return
        if (element === 0x0016 || element === 0x0018) {
            if (length > 64) return
            const uid = decoder.decode(new Uint8Array(buffer, offset, length)).replace(/[\0 ]$/, '')
            if (!/^\d+(?:\.\d+)+$/.test(uid)) return
            if (element === 0x0016) sopClass = uid
            else return sopClass ? withFileMeta(file, sopClass, uid) : undefined
        }
        previousElement = element
        offset += length
    }
}
