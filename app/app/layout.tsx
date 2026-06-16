import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { TideCloakProvider } from '@tidecloak/nextjs'
import tcConfig from '../tidecloak.json'

export const metadata: Metadata = {
  title: 'JuryChain — Verifiable Jury Selection',
  description: 'Cryptographic peremptory strikes. Co-signed. Immutable. Provably fair.',
}

const brandVars = `
  :root {
    --brand: #6C3C9F;
    --brand-light: #8B5CBF;
    --accent: #D4A843;
    --near-black: #1A1A2E;
    --off-white: #FAFAFA;
    --muted: #7B7B8B;
    --danger: #C8464A;
    --success: #3A8C5C;
    --radius-sm: 6px;
    --radius-md: 12px;
    --radius-lg: 24px;
    --shadow: 0 2px 16px rgba(0,0,0,0.08);
  }
`

interface RootLayoutProps {
  children: ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: brandVars }} />
      </head>
      <body style={{ margin: 0, fontFamily: "'Inter', system-ui, -apple-system, sans-serif", background: 'var(--off-white)', color: 'var(--near-black)', lineHeight: 1.55, fontSize: '15px' }}>
        <TideCloakProvider config={tcConfig}>
          {children}
        </TideCloakProvider>
      </body>
    </html>
  )
}
