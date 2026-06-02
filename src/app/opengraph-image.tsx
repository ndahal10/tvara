import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Tvara — Train Smarter. Race Faster.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          background: '#e7e3dd',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 80px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Logo / wordmark */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.3em',
              textTransform: 'uppercase',
              color: '#8d0b0b',
            }}
          >
            TVARA
          </div>
        </div>

        {/* Hero text */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            style={{
              fontSize: '140px',
              fontWeight: 900,
              lineHeight: 0.9,
              letterSpacing: '-0.03em',
              textTransform: 'uppercase',
              color: '#8d0b0b',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span>TRAIN</span>
            <span>RUN</span>
          </div>
          <div
            style={{
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.35em',
              textTransform: 'uppercase',
              color: 'rgba(26,10,10,0.45)',
              marginTop: '16px',
            }}
          >
            SMART · BETTER · FASTER
          </div>
        </div>

        {/* Bottom tagline */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          }}
        >
          <div
            style={{
              fontSize: '14px',
              color: 'rgba(26,10,10,0.4)',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              fontWeight: 600,
            }}
          >
            AI-Powered Running Coach
          </div>
          <div
            style={{
              background: '#8d0b0b',
              color: 'white',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.25em',
              textTransform: 'uppercase',
              padding: '14px 36px',
            }}
          >
            REQUEST ACCESS
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
