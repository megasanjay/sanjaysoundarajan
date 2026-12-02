import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';

export const config = { runtime: 'edge' };

export default function handler(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get('title')?.slice(0, 80);

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '80px',
        backgroundColor: '#ffffff',
        color: '#0f172a',
        borderBottom: '24px solid #f97316',
      }}
    >
      <div style={{ display: 'flex', fontSize: 32, color: '#64748b' }}>
        sanjaysoundarajan.dev
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {title && (
          <div
            style={{
              display: 'flex',
              fontSize: 40,
              color: '#f97316',
              marginBottom: 16,
            }}
          >
            {title}
          </div>
        )}
        <div
          style={{
            display: 'flex',
            fontSize: 88,
            fontWeight: 700,
            letterSpacing: '-0.03em',
          }}
        >
          Sanjay Soundarajan
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 36,
            color: '#334155',
            marginTop: 16,
          }}
        >
          Research Software Engineer · FAIR Data Innovations Hub
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable',
      },
    },
  );
}
