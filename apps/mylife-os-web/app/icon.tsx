import { ImageResponse } from "next/og"
import { LogoMark } from "@/lib/seo/brand-image"

export const size = { width: 512, height: 512 }
export const contentType = "image/png"

export default function Icon() {
  return new ImageResponse(<LogoMark size={size.width} />, size)
}
