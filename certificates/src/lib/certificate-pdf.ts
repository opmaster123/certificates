import { toJpeg } from "html-to-image";
import jsPDF from "jspdf";

const A4_LANDSCAPE_WIDTH_MM = 297;
const A4_LANDSCAPE_HEIGHT_MM = 210;
const TARGET_MAX_PDF_BYTES = 350 * 1024; // Keep single certificate PDFs compact (~220–350 KB) while staying sharp

const FALLBACK_IMAGE_PLACEHOLDER =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const COMPRESSION_PRESETS = [
  { pixelRatio: 2.2, quality: 0.8 },
  { pixelRatio: 2.0, quality: 0.72 },
  { pixelRatio: 1.75, quality: 0.66 },
] as const;

/**
 * Renders a certificate DOM element to a sharp, compact single-page A4 landscape PDF Blob
 * (typically ~220–350 KB) by exporting as compressed high-DPI JPEG with PDF stream compression.
 */
export async function generateCertificatePdfBlob(element: HTMLElement): Promise<Blob> {
  let latestBlob: Blob | null = null;

  for (const preset of COMPRESSION_PRESETS) {
    const imgData = await toJpeg(element, {
      quality: preset.quality,
      pixelRatio: preset.pixelRatio,
      backgroundColor: "#ffffff",
      cacheBust: true,
      imagePlaceholder: FALLBACK_IMAGE_PLACEHOLDER,
    });

    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    pdf.addImage(
      imgData,
      "JPEG",
      0,
      0,
      A4_LANDSCAPE_WIDTH_MM,
      A4_LANDSCAPE_HEIGHT_MM,
      undefined,
      "FAST",
    );

    const blob = pdf.output("blob");
    latestBlob = blob;
    if (blob.size <= TARGET_MAX_PDF_BYTES) {
      return blob;
    }
  }

  return latestBlob!;
}

/**
 * Generates a compact certificate PDF and triggers a browser file download.
 */
export async function downloadCertificatePdf(
  element: HTMLElement,
  fileName: string,
): Promise<Blob> {
  const blob = await generateCertificatePdfBlob(element);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return blob;
}
