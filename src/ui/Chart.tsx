import { createCanvas } from "@napi-rs/canvas";
import type { ChartConfiguration } from "chart.js";
import { Chart as ChartJS } from "chart.js/auto";
import type { ComponentProps, ImgAttributes } from "./utils";

export type ChartProps = ComponentProps<
  "img",
  {
    /** A chart.js configuration: `{ type, data, options }`. */
    config: ChartConfiguration;
    /** Width of the chart in css px. Default 800. Size it on the page with `style`. */
    width?: number;
    /** Height of the chart in css px. Default 500. */
    height?: number;
    /** Pixels drawn per css px. Default 2: sharp in print, at 4 times the image size of 1. */
    scale?: number;
  }
>;

/** chart.js itself, to register plugins or set `ChartObj.defaults`. */
export const ChartObj = ChartJS;

/** A chart.js chart drawn at build time and embedded as a png. */
export function Chart({ config, width = 800, height = 500, scale = 2, ...props }: ChartProps) {
  const canvas = createCanvas(width, height);

  const chart = new ChartJS(canvas as unknown as HTMLCanvasElement, {
    ...config,
    options: {
      devicePixelRatio: scale,
      ...config.options,
      animation: false,
      responsive: false,
    },
  });

  const dataUrl = `data:image/png;base64,${canvas.toBuffer("image/png").toString("base64")}`;
  chart.destroy();

  return <img src={dataUrl} width={width} height={height} {...(props as ImgAttributes)} />;
}
