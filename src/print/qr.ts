import QRCode from 'qrcode';

/** An SVG QR code for a web address, printed so a lesson can be opened on a phone. */
export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
}
