'use client'

import { useCallback, useState } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function LoginPage() {
  const { login, authenticated } = useTideCloak()
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const onLogin = useCallback(() => {
    setLoading(true)
    login()
  }, [login])

  useEffect(() => {
    if (authenticated) {
      router.push('/home')
    }
  }, [authenticated, router])

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1A1A2E 0%, #2D1B4E 40%, #1A1A2E 100%)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Decorative background elements */}
      <div style={{ position: 'absolute', top: '-120px', right: '-80px', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(108,60,159,0.15) 0%, transparent 70%)' }} />
      <div style={{ position: 'absolute', bottom: '-100px', left: '-60px', width: '350px', height: '350px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,168,67,0.1) 0%, transparent 70%)' }} />

      <div style={{
        background: '#fff',
        borderRadius: 'var(--radius-lg)',
        boxShadow: '0 24px 80px rgba(0,0,0,0.25)',
        maxWidth: '480px',
        width: '100%',
        padding: '48px 40px',
        textAlign: 'center',
        position: 'relative',
        zIndex: 1,
      }}>
        {/* Brand mark — scales of justice icon */}
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: 'var(--radius-md)',
          background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%)',
          margin: '0 auto 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(108,60,159,0.3)',
        }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="2" x2="12" y2="6" />
            <line x1="12" y1="18" x2="12" y2="22" />
            <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
            <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
            <line x1="2" y1="12" x2="6" y2="12" />
            <line x1="18" y1="12" x2="22" y2="12" />
            <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
            <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
          </svg>
        </div>

        <h1 style={{ margin: 0, fontSize: '32px', fontWeight: 700, color: 'var(--near-black)', letterSpacing: '-0.5px' }}>
          JuryChain
        </h1>
        <p style={{ color: 'var(--brand)', fontSize: '16px', fontWeight: 600, margin: '4px 0 0' }}>
          Verifiable Jury Selection
        </p>
        <p style={{ color: 'var(--muted)', marginTop: '16px', fontSize: '15px', maxWidth: '340px', marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>
          Every peremptory strike co-signed. Every sequence sealed immutable. For the first time, a jury you can prove was fair.
        </p>

        {/* Feature chips */}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '24px', flexWrap: 'wrap' }}>
          {['M-of-N Strikes', 'Immutable Audit Log', 'Public Verification'].map(f => (
            <span key={f} style={{
              background: '#F4F0F8',
              color: 'var(--brand)',
              padding: '6px 14px',
              borderRadius: 'var(--radius-lg)',
              fontSize: '12px',
              fontWeight: 600,
            }}>{f}</span>
          ))}
        </div>

        <button
          onClick={onLogin}
          disabled={loading}
          style={{
            marginTop: '32px',
            padding: '14px 0',
            width: '100%',
            fontSize: '16px',
            fontWeight: 600,
            borderRadius: 'var(--radius-md)',
            border: 'none',
            background: loading ? 'var(--brand-light)' : 'var(--brand)',
            color: '#fff',
            cursor: loading ? 'wait' : 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: '0 4px 14px rgba(108,60,159,0.35)',
          }}
          onMouseEnter={(e) => { if (!loading) e.currentTarget.style.background = 'var(--brand-light)' }}
          onMouseLeave={(e) => { if (!loading) e.currentTarget.style.background = 'var(--brand)' }}
        >
          {loading ? (
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <span style={{ display: 'inline-block', width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
              Connecting...
            </span>
          ) : 'Continue with Tide'}
        </button>

        <p style={{ color: 'var(--muted)', fontSize: '12px', marginTop: '16px' }}>
          Your identity key never leaves your device. DPoP-bound sessions.
        </p>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { to { transform: rotate(360deg); } }` }} />
    </div>
  )
}
