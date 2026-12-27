import { encodeQR } from "qr";
import type { ComponentProps, ImgAttributes } from "./utils";

export type QrCodeProps = ComponentProps<
  "img",
  {
    /** What the code encodes: usually a link, any text works. */
    href: string;
    /** Width and height in px. Default 200. Use `style` for other units. */
    size?: number;
  }
>;

/** A QR code, generated at build time and embedded as an image. */
export function QrCode({ size = 200, href, ...props }: QrCodeProps) {
  const dataURL = encodeQR(href, "data-url", { scale: 4 });
  return <img src={dataURL} height={size} width={size} {...(props as ImgAttributes)} />;
}
