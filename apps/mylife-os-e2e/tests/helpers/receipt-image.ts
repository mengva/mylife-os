export interface ReceiptImage {
  name: string
  mimeType: string
  buffer: Buffer
}

const webp = (name: string, base64: string): ReceiptImage => ({ name, mimeType: "image/webp", buffer: Buffer.from(base64, "base64") })

/** Two real, very small WebP images with different sizes, so a test can tell which one is shown. */
export const TALL_RECEIPT = webp("market.webp", "UklGRpAAAABXRUJQVlA4IIQAAABwBwCdASo8AFAAPuVepk2pJSOiMygBIByJaQAVwBFgX4B9gDFAvQAa4AsFOK6fZJTmVCAWtKkmi1aOvEY1MMUy5DskKAD+Zw50YKSrsL6GJmnyoWbkjVDijigirPwv3kLHRp66a9yRqhxRxQc1W070SjPwv3kLHRp0lHbRqLEZ+PgAAAA=")
export const TALL_RECEIPT_WIDTH = 60
export const WIDE_RECEIPT = webp("fuel.webp", "UklGRvgAAABXRUJQVlA4IOwAAACwCQCdASpaADwAPs1eoU2npiMiOV5IAPAZiUAZsr/99R/ACLAvwD7AGL0/2/6AD8/gHnlN1+rstiZ4pb6bpekuzd58vbo5YFJjuRka3pEXZxF7887uAAD+0BC8QZCXaC+H+/r1pbmTX9mzxvMIWmSHiW8558vfhfjlnJstFn9jvWRZVqU/Tvm94gwWqrWURtOlgza7xMuo+lEIDpRtYZyTGj1LKoE7Oz7IagcPGDxBkJfdC/kPToKK5NOl6cBawDu5JICm+gXTvwvxyzk2VoUZR3dCJaf3Ptia0U2xyKHPfKDrzqH1RoQdQAAAAA==")
export const WIDE_RECEIPT_WIDTH = 90
