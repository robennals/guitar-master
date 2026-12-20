import QRCode from 'qrcode';

/** An SVG QR code for a web address, for the printout's "Use the app for" box. */
export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
}
