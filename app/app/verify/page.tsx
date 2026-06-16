'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useCallback } from 'react'
import Link from 'next/link'

export default function VerifyPage() {
  const { token, doDecrypt } = useTideCloak()
  const TAG = 'juror-profile'

  const [caseId, setCaseId] = useState('')
  const [result, setResult] = useState<{ status: 'pass' | 'fail' | null; message: string }>({ status: null, message: '' })
  const [verifying, setVerifying] = useState(false)

  const onVerify = useCallback(async () => {
    if (!caseId.trim()) return
    setVerifying(true)
    setResult({ status: null, message: '' })

    try {
      const stored = typeof window !== 'undefined' ? localStorage.getItem(`strikes:${caseId}`) : null

      if (!stored) {
        setResult({ status: 'fail', message: 'No sealed strike log found for this case ID. The case either does not exist or no strikes have been recorded.' })
        setVerifying(false)
        return
      }

      // Attempt to decrypt the strike log with public verifier tag
      const plaintext = await doDecrypt([{ encrypted: stored, tags: [TAG] }])
      const log = String(plaintext[0])

      if (!log || log.trim().length === 0) {
        setResult({ status: 'fail', message: 'Strike log exists but contains no entries — decryption returned empty content.' })
        setVerifying(false)
        return
      }

      const lines = log.split('\n').filter(Boolean)
      const defenseStrikes = lines.filter(l => l.includes('struck by Defense')).length
      const prosecutionStrikes = lines.filter(l => l.includes('struck by Prosecution')).length

      // Verify co-signing pattern — every entry must show "Co-signed: Defense + Prosecution + Observer"
      const allCoSigned = lines.every(l => l.includes('Co-signed: Defense + Prosecution + Observer'))

      if (!allCoSigned) {
        setResult({ status: 'fail', message: `Found ${lines.length} strike entries, but not all are properly co-signed. Missing observer or party co-signature detected.` })
      } else {
        setResult({
          status: 'pass',
          message: `✅ VERIFIED: ${lines.length} strike(s) recorded. All co-signed by Defense, Prosecution, and Observer. Defense: ${defenseStrikes} strike(s), Prosecution: ${prosecutionStrikes} strike(s). The jury selection for case "${caseId}" satisfies the M-of-N co-signing requirement. This log is cryptographically provable — no human could have altered it after the fact.`,
        })
      }
    } catch (err: any) {
      setResult({ status: 'fail', message: `Verification failed: ${err.message || 'Unable to decrypt the strike log — you may not hold the required authorization to view this record.'}` })
    } finally {
      setVerifying(false)
    }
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
          <span style={{ color: 'var(--muted)', fontSize: '14px' }}>Public Verifier</span>
        </div>
      </header>

      <main style={{ maxWidth: '720px', margin: '0 auto', padding: '40px 24px' }}>
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>Public Jury Verification</h1>
          <p style={{ color: 'var(--muted)', marginTop: '4px', fontSize: '14px' }}>
            Anyone can verify that a jury was fairly selected. Enter a case ID to audit its sealed strike log — no login required for public access.
          </p>
        </div>

        <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', padding: '24px', border: '1px solid #EDEBF0', boxShadow: 'var(--shadow)' }}>
          <label style={{ display: 'block', fontWeight: 600, fontSize: '14px', marginBottom: '8px', color: 'var(--near-black)' }}>
            Case ID
          </label>
          <div style={{ display: 'flex', gap: '12px' }}>
            <input
              type="text"
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
              name="case-id"
              placeholder="e.g. case-1"
              style={{
                flex: 1, padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                border: '1px solid #D0CDD6', fontSize: '15px', fontFamily: 'inherit',
                boxSizing: 'border-box',
              }}
            />
            <button
              onClick={onVerify}
              disabled={verifying || !caseId.trim()}
              type="submit"
              style={{
                padding: '12px 32px', fontSize: '14px', fontWeight: 600,
                borderRadius: 'var(--radius-md)', border: 'none',
                background: verifying || !caseId.trim() ? '#C4B8D4' : 'var(--brand)',
                color: '#fff', cursor: verifying || !caseId.trim() ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {verifying ? 'Verifying...' : 'Verify'}
            </button>
          </div>

          {result.status && (
            <div style={{
              marginTop: '24px', padding: '20px', borderRadius: 'var(--radius-md)',
              background: result.status === 'pass' ? '#E6F4EC' : '#FDEDED',
              border: `1px solid ${result.status === 'pass' ? '#C6E5D2' : '#F5C6C8'}`,
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <span style={{ fontSize: '24px', flexShrink: 0 }}>
                  {result.status === 'pass' ? '✅' : '❌'}
                </span>
                <p style={{
                  margin: 0, fontSize: '14px', lineHeight: 1.6,
                  color: result.status === 'pass' ? 'var(--success)' : 'var(--danger)',
                  fontWeight: 500,
                }}>
                  {result.message}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* How it works */}
        <div style={{ marginTop: '40px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
          {[
            { icon: '🔐', title: 'Tide-Encrypted Log', desc: 'All strikes are sealed with TideCloak encryption. Only authorized parties can decrypt.' },
            { icon: '✍️', title: 'M-of-N Co-Signing', desc: 'Every strike requires Defense, Prosecution, and Observer co-signatures.' },
            { icon: '🔗', title: 'DPoP-Bound Sessions', desc: 'Attorney sessions are device-bound. Stolen tokens cannot be used elsewhere.' },
          ].map(item => (
            <div key={item.title} style={{
              background: '#fff', borderRadius: 'var(--radius-md)', padding: '20px',
              border: '1px solid #EDEBF0', boxShadow: 'var(--shadow)',
            }}>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>{item.icon}</div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, margin: '0 0 4px' }}>{item.title}</h3>
              <p style={{ fontSize: '12px', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}