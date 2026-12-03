import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const YELLOW = [0xf9, 0xc8, 0x00]
const DARK = [0x14, 0x14, 0x14]

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

/** Three rising bars on yellow; `inset` is the share of the side kept clear around the bars. */
function icon(size, inset) {
  const pixel = (x, y) => {
    const area = size * (1 - 2 * inset)
    const left = size * inset
    const barWidth = area / 4
    const gap = barWidth / 2
    for (let i = 0; i < 3; i++) {
      const x0 = left + i * (barWidth + gap)
      const height = area * (0.45 + 0.275 * i)
      const y0 = size * inset + area - height
      if (x >= x0 && x < x0 + barWidth && y >= y0 && y < size * inset + area) return DARK
    }
    return YELLOW
  }
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x, y)
      const offset = y * (size * 3 + 1) + 1 + x * 3
      raw[offset] = r
      raw[offset + 1] = g
      raw[offset + 2] = b
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 2
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

writeFileSync('public/icon-192.png', icon(192, 0.22))
writeFileSync('public/icon-512.png', icon(512, 0.22))
writeFileSync('public/icon-maskable-512.png', icon(512, 0.3))
writeFileSync('public/apple-touch-icon.png', icon(180, 0.22))
writeFileSync(
  'public/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#F9C800"/><rect x="7" y="16" width="4.5" height="9" fill="#141414"/><rect x="13.75" y="12.5" width="4.5" height="12.5" fill="#141414"/><rect x="20.5" y="7" width="4.5" height="18" fill="#141414"/></svg>\n`,
)
