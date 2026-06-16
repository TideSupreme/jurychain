'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'

interface CaseItem {
  id: string
  title: string
  status: 'selection' | 'selected' | 'completed'
  jurors: number
  strikes: number
}

const MOCK_CASES: CaseItem[] = [
  { id: 'case-1', title: 'State v. Morrison', status: 'selection', jurors: 42, strikes: 8 },
  { id: 'case-2', title: 'US v. Chen Robotics', status: 'selected', jurors: 12, strikes: 14 },
  { id: 'case-3', title: 'In re: ClearView AI Settlement', status: 'completed', jurors: 8, strikes: 22 },
]

const statusColors: Record<string, string> = {
  selection: 'var(--accent)',
  selected: 'var(--success)',
  completed: 'var(--muted)',
}

export default function HomePage() {
  const { logout, getValueFromIdToken, token } = useTideCloak()
  const [username, setUsername] = useState('')
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (token) {
      setUsername(getValueFromIdToken('preferred_username') || 'Counsel')
    }
  }, [token])

  const onLogout = useCallback(() => {
    logout()
  }, [logout])

  const copyToken = useCallback(async () => {
    if (!token) return
    try {
      await navigator.clipboard.writeText(token)
      setToast('DPoP-bound token copied')
      setTimeout(() => setToast(''), 2500)
    } catch {
      setToast('Clipboard unavailable')
      setTimeout(() => setToast(''), 2500)
    }
  }, [token])

  return (
    <div style={{ minHeight: '100vh', background: 'var(--off-white)' }}>
      {/* Header */}
      <header style={{
        background: '#fff',
        borderBottom: '1px solid #E8E8EC',
        padding: '0 24px',
        height: '56px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: 'var(--shadow)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: 'var(--radius-sm)',
            background: 'linear-gradient(135deg, var(--brand), var(--brand-light))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><line x1="12" y1="2" x2="12" y2="6"/><circle cx="12" cy="17" r="5"/></svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: '18px', color: 'var(--near-black)', letterSpacing: '-0.3px' }}>JuryChain</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ color: 'var(--muted)', fontSize: '13px' }}>{username}</span>
          <button onClick={onLogout} style={{
            padding: '6px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid #E0DCE4',
            background: '#fff', color: 'var(--near-black)', cursor: 'pointer', fontSize: '13px', fontWeight: 500,
          }}>Sign out</button>
        </div>
      </header>

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '40px 24px' }}>
        <div style={{ marginBottom: '40px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: 700, margin: 0, color: 'var(--near-black)' }}>
            Case Dashboard
          </h1>
          <p style={{ color: 'var(--muted)', marginTop: '8px', fontSize: '15px' }}>
            Active jury selection sessions. Every strike co-signed, every sequence immutable.
          </p>
        </div>

        {/* Case cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px', marginBottom: '40px' }}>
          {MOCK_CASES.map(c => (
            <Link key={c.id} href={`/selection/${c.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div style={{
                background: '#fff', borderRadius: 'var(--radius-md)', padding: '20px',
                boxShadow: 'var(--shadow)', border: '1px solid #EDEBF0',
                transition: 'box-shadow 0.2s, transform 0.2s',
                cursor: 'pointer',
              }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.12)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.transform = 'none' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>{c.title}</h2>
                  <span style={{
                    padding: '3px 10px', borderRadius: 'var(--radius-lg)', fontSize: '11px', fontWeight: 600,
                    background: `${statusColors[c.status]}18`, color: statusColors[c.status],
                  }}>{c.status}</span>
                </div>
                <div style={{ display: 'flex', gap: '24px', color: 'var(--muted)', fontSize: '13px' }}>
                  <span>{c.jurors} jurors</span>
                  <span>{c.strikes} strikes logged</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Quick actions */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
          <Link href="/cases" style={{
            display: 'block', padding: '16px 20px', background: '#fff', borderRadius: 'var(--radius-md)',
            border: '1px solid #EDEBF0', textDecoration: 'none', color: 'var(--near-black)',
            boxShadow: 'var(--shadow)', fontWeight: 500, fontSize: '14px',
          }}>
            <span style={{ marginRight: '8px' }}>📋</span> All Cases
          </Link>
          <Link href="/verify" style={{
            display: 'block', padding: '16px 20px', background: '#fff', borderRadius: 'var(--radius-md)',
            border: '1px solid #EDEBF0', textDecoration: 'none', color: 'var(--near-black)',
            boxShadow: 'var(--shadow)', fontWeight: 500, fontSize: '14px',
          }}>
            <span style={{ marginRight: '8px' }}>🔍</span> Public Verifier
          </Link>
          <div onClick={copyToken} style={{
            display: 'block', padding: '16px 20px', background: '#fff', borderRadius: 'var(--radius-md)',
            border: '1px solid #EDEBF0', color: 'var(--near-black)',
            boxShadow: 'var(--shadow)', fontWeight: 500, fontSize: '14px', cursor: 'pointer',
          }}>
            <span style={{ marginRight: '8px' }}>🔑</span> Copy DPoP Token
          </div>
        </div>

        {toast && (
          <div style={{
            position: 'fixed', bottom: '24px', right: '24px',
            background: 'var(--near-black)', color: '#fff', padding: '12px 24px',
            borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 500,
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)', zIndex: 100,
          }}>{toast}</div>
        )}
      </main>
    </div>
  )
}

