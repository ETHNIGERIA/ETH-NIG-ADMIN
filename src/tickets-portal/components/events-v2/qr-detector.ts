export type QrDetector = {
  detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
};

// Enough to read a ticket QR, and small enough to decode several times a second.
const MAX_FRAME_SIDE = 800;

/** The browser's own QR reader where it exists, otherwise jsQR (iPhone, Firefox, most desktops). */
export async function createQrDetector(): Promise<QrDetector> {
  const Native = (
    window as unknown as {
      BarcodeDetector?: new (options: { formats: string[] }) => QrDetector;
    }
  ).BarcodeDetector;
  if (Native) return new Native({ formats: ["qr_code"] });

  const { default: jsQR } = await import("jsqr");
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context)
    throw new Error(
      "This browser cannot read camera images. Enter the ticket code below.",
    );
  return {
    async detect(video) {
      const { videoWidth, videoHeight } = video;
      if (!videoWidth || !videoHeight) return [];
      const scale = Math.min(
        1,
        MAX_FRAME_SIDE / Math.max(videoWidth, videoHeight),
      );
      canvas.width = Math.round(videoWidth * scale);
      canvas.height = Math.round(videoHeight * scale);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const frame = context.getImageData(0, 0, canvas.width, canvas.height);
      const found = jsQR(frame.data, frame.width, frame.height);
      return found ? [{ rawValue: found.data }] : [];
    },
  };
}
