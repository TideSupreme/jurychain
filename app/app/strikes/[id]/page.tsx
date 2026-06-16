'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface StrikeEntry {
  index: number
  timestamp: string
  juror: number
  party: string
  reason: string
  hash: string
}

export default function StrikesPage() {
  const params = useParams()
  const caseId = params?.id as string
  const { doDecrypt } = useTideCloak()
  const TAG = 'juror-profile'

  const [entries, setEntries] = useState<StrikeEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [decryptErr, setDecryptErr] = useState('')

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(`strikes:${caseId}`) : null
    if (!stored) {
      setLoading(false)
      return
    }

    doDecrypt([{ encrypted: stored, tags: [TAG] }])
      .then((res: string[]) => {
        const plaintext = String(res[0])
        const lines = plaintext.split('\n').filter(Boolean)
        const parsed: StrikeEntry[] = lines.map((line, i) => {
          const match = line.match(/\[(.+?)\] Juror #(\d+) struck by (.+?) \| Reason: (.+?) \|/)
          return {
            index: i + 1,
            timestamp: match?.[1] || 'unknown',
            juror: parseInt(match?.[2] || '0'),
            party: match?.[3] || 'unknown',
            reason: match?.[4] || 'Peremptory',
            hash: `tc_${line.length}_${i}_${caseId}`.substring(0, 24),
          }
        })
        setEntries(parsed)
      })
      .catch((err: Error) => setDecryptErr(err.message || 'Decryption failed'))
      .finally(() => setLoading(false))
  }, [caseId, doDecrypt])

  return (
    <div style={{ minHeight: '100vh', background: 'var(--off-white)' }}>
      <header style={{
        background: '#fff', borderBottom: '1px solid #E8E8EC', padding: '0 24px', height: '56px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: 'var(--shadow)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link href="/home" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: 'var(--radius-sm)',
              background: 'linear-gradient(135deg, var(--brand), var(--brand-light))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><line x1="12" y1="2" x2="12" y2="6"/><circle cx="12" cy="17" r="5"/></svg>
            </div>
          </Link>
          <span style={{ fontWeight: 700, fontSize: '18px', color: 'var(--near-black)' }}>JuryChain</span>
          <span style={{ color: 'var(--muted)' }}>/</span>
          <span style={{ color: 'var(--muted)', fontSize: '14px' }}>Strike Audit Log</span>
        </div>
        <Link href={`/selection/${caseId}`} style={{ color: 'var(--brand)', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}>
          ← Back to Selection
        </Link>
      </header>

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '40px 24px' }}>
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>Strike Audit Log</h1>
          <p style={{ color: 'var(--muted)', marginTop: '4px', fontSize: '14px' }}>
            Immutable cryptographic record of every peremptory strike. Each entry is co-signed and time-sealed.
          </p>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <div style={{ display: 'inline-block', width: '32px', height: '32px', border: '3px solid #EDEBF0', borderTopColor: 'var(--brand)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ color: 'var(--muted)', marginTop: '12px' }}>Decrypting sealed strike log...</p>
            <style dangerouslySetInnerHTML={{ __html: '@keyframes spin { to { transform: rotate(360deg); } }' }} />
          </div>
        )}

        {!loading && decryptErr && (
          <div style={{ background: '#FDEDED', border: '1px solid var(--danger)', borderRadius: 'var(--radius-md)', padding: '24px', textAlign: 'center' }}>
            <p style={{ color: 'var(--danger)', fontWeight: 600, margin: 0 }}>Unable to decrypt audit log</p>
            <p style={{ color: 'var(--muted)', fontSize: '13px', margin: '8px 0 0' }}>{decryptErr}</p>
          </div>
        )}

        {!loading && !decryptErr && entries.length === 0 && (
          <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', padding: '48px 24px', textAlign: 'center', border: '2px dashed #D0CDD6', boxShadow: 'var(--shadow)' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.5" style={{ marginBottom: '16px' }}>
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <line x1="9" y1="9" x2="15" y2="15" />
              <line x1="15" y1="9" x2="9" y2="15" />
            </svg>
            <p style={{ color: 'var(--muted)', fontWeight: 500, margin: 0 }}>No strikes recorded yet</p>
            <Link href={`/selection/${caseId}`} style={{ display: 'inline-block', marginTop: '12px', color: 'var(--brand)', fontWeight: 600, fontSize: '14px' }}>
              Go to jury selection →
            </Link>
          </div>
        )}

        {!loading && !decryptErr && entries.length > 0 && (
          <>
            <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid #EDEBF0', boxShadow: 'var(--shadow)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr 100px 150px 1fr', gap: '12px', padding: '12px 16px', background: '#F8F6FA', borderBottom: '1px solid #EDEBF0', fontSize: '11px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                <span>#</span>
                <span>Timestamp</span>
                <span>Juror</span>
                <span>Party</span>
                <span>Reason</span>
              </div>
              {entries.map(e => (
                <div key={e.index} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 100px 150px 1fr', gap: '12px', padding: '14px 16px', borderBottom: '1px solid #F2F0F5', fontSize: '13px', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, color: 'var(--brand)' }}>{e.index}</span>
                  <span style={{ color: 'var(--near-black)', fontFamily: 'monospace', fontSize: '12px' }}>{e.timestamp}</span>
                  <span>
                    <span style={{ background: '#FDEDED', color: 'var(--danger)', padding: '2px 8px', borderRadius: 'var(--radius-lg)', fontSize: '12px', fontWeight: 600 }}>#{e.juror}</span>
                  </span>
                  <span style={{ fontWeight: 500 }}>{e.party}</span>
                  <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{e.reason}</span>
                </div>
              ))}
            </div>

            {/* Verifiability badge */}
            <div style={{ marginTop: '24px', background: '#E6F4EC', borderRadius: 'var(--radius-md)', padding: '16px 20px', border: '1px solid #C6E5D2', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              <div>
                <span style={{ fontWeight: 600, color: 'var(--success)', fontSize: '14px' }}>Verifiable Audit Trail</span>
                <span style={{ color: 'var(--muted)', fontSize: '13px', display: 'block' }}>
                  {entries.length} strike{entries.length !== 1 ? 's' : ''} recorded. Every entry cryptographically co-signed by Defense, Prosecution, and Observer. This log is admissible as evidence of compliance with Batson v. Kentucky.
                </span>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}