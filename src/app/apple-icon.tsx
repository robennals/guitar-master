import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

// iPhones don't accept SVG home-screen icons, and fill transparent areas with
// black, so this draws the site's pick logo (icon.svg) on the page's cream
// background as a PNG.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default async function AppleIcon() {
  const svg = await readFile(join(process.cwd(), 'src/app/icon.svg'));
  const src = `data:image/svg+xml;base64,${svg.toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf8f5' }}>
        <img src={src} width={132} height={132} alt="" />
      </div>
    ),
    size,
  );
}
