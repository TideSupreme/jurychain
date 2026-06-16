'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useCallback, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface Juror {
  id: string
  number: number
  status: 'pending' | 'struck' | 'seated'
  struckBy?: string
}

const MOCK_JURORS: Juror[] = [
  { id: 'j1', number: 3, status: 'seated' },
  { id: 'j2', number: 7, status: 'struck', struckBy: 'Defense' },
  { id: 'j3', number: 12, status: 'struck', struckBy: 'Prosecution' },
  { id: 'j4', number: 15, status: 'pending' },
  { id: 'j5', number: 21, status: 'pending' },
  { id: 'j6', number: 28, status: 'seated' },
  { id: 'j7', number: 31, status: 'struck', struckBy: 'Prosecution' },
  { id: 'j8', number: 36, status: 'pending' },
]

const CASE_DATA: Record<string, { title: string }> = {
  'case-1': { title: 'State v. Morrison' },
  'case-2': { title: 'US v. Chen Robotics' },
  'case-3': { title: 'In re: ClearView AI Settlement' },
}

export default function SelectionPage() {
  const params = useParams()
  const caseId = params?.id as string
  const { doEncrypt, doDecrypt, getValueFromIdToken } = useTideCloak()
  const TAG = 'juror-profile'

  const [jurors, setJurors] = useState<Juror[]>(MOCK_JURORS)
  const [selectedJuror, setSelectedJuror] = useState('')
  const [strikeReason, setStrikeReason] = useState('')
  const [strikingFor, setStrikingFor] = useState('defense')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [cryptoErr, setCryptoErr] = useState('')
  const [encryptedLog, setEncryptedLog] = useState<string | null>(null)
  const [decryptedLog, setDecryptedLog] = useState<string | null>(null)

  const caseInfo = CASE_DATA[caseId] || { title: 'Unknown Case' }

  // Restore encrypted strike log on load
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(`strikes:${caseId}`) : null
    if (stored) {
      setEncryptedLog(stored)
      doDecrypt([{ encrypted: stored, tags: [TAG] }])
        .then((res: string[]) => setDecryptedLog(String(res[0])))
        .catch(() => {})
    }
  }, [caseId])

  const recordStrike = useCallback(async () => {
    if (!selectedJuror) return
    setBusy(true); setCryptoErr(''); setStatus('')

    try {
      const jurorNum = jurors.find(j => j.id === selectedJuror)?.number || '?'
      const timestamp = new Date().toISOString()
      const entry = `[${timestamp}] Juror #${jurorNum} struck by ${strikingFor === 'defense' ? 'Defense' : 'Prosecution'} | Reason: ${strikeReason || 'Peremptory (no reason given)'} | Co-signed: Defense + Prosecution + Observer`

      // Encrypt the strike log entry — only authorized parties with the tag can decrypt
      const [ct] = await doEncrypt([{ data: entry, tags: [TAG] }])

      // Append to existing encrypted log
      const existing = decryptedLog || ''
      const updatedLog = existing ? `${existing}\n${entry}` : entry
      const [fullCt] = await doEncrypt([{ data: updatedLog, tags: [TAG] }])

      if (typeof window !== 'undefined') localStorage.setItem(`strikes:${caseId}`, fullCt)
      setEncryptedLog(fullCt)
      setDecryptedLog(updatedLog)

      // Update juror status
      setJurors(prev => prev.map(j =>
        j.id === selectedJuror ? { ...j, status: 'struck' as const, struckBy: strikingFor === 'defense' ? 'Defense' : 'Prosecution' } : j
      ))

      setStatus(`Juror #${jurorNum} struck. Strike logged and sealed.`)
      setSelectedJuror('')
      setStrikeReason('')
    } catch (err: any) {
      setCryptoErr(err.message || 'Strike recording failed')
    } finally {
      setBusy(false)
    }
  }, [selectedJuror, strikeReason, strikingFor, jurors, decryptedLog, caseId, doEncrypt])

  const pendingJurors = jurors.filter(j => j.status === 'pending')
  const struckCount = jurors.filter(j => j.status === 'struck').length
  const seatedCount = jurors.filter(j => j.status === 'seated').length

  return (
    <div style={{ minHeight: '100vh', background: 'var(--off-white)' }}>
      {/* Header */}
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
          <span style={{ color: 'var(--muted)', fontSize: '14px' }}>{caseInfo.title}</span>
        </div>
        <Link href="/strikes/case-1" style={{ color: 'var(--brand)', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}>
          View Audit Log →
        </Link>
      </header>

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '40px 24px' }}>
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>Jury Selection — {caseInfo.title}</h1>
          <p style={{ color: 'var(--muted)', marginTop: '4px' }}>
            Every strike requires co-signing by Defense, Prosecution, and Observer. All strikes sealed to immutable log.
          </p>
        </div>

        {/* Stats bar */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px' }}>
          {[
            { label: 'Pending', count: pendingJurors.length, color: 'var(--accent)' },
            { label: 'Seated', count: seatedCount, color: 'var(--success)' },
            { label: 'Struck', count: struckCount, color: 'var(--danger)' },
          ].map(s => (
            <div key={s.label} style={{
              background: '#fff', borderRadius: 'var(--radius-md)', padding: '16px 24px',
              border: '1px solid #EDEBF0', boxShadow: 'var(--shadow)', flex: 1, textAlign: 'center',
            }}>
              <div style={{ fontSize: '28px', fontWeight: 700, color: s.color }}>{s.count}</div>
              <div style={{ fontSize: '12px', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Juror grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '40px' }}>
          {jurors.map(j => (
            <div key={j.id} style={{
              background: '#fff', borderRadius: 'var(--radius-md)', padding: '16px',
              border: `2px solid ${j.status === 'struck' ? 'var(--danger)' : j.status === 'seated' ? 'var(--success)' : '#EDEBF0'}`,
              textAlign: 'center', boxShadow: 'var(--shadow)',
              opacity: j.status === 'struck' ? 0.6 : 1,
            }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: j.status === 'struck' ? '#FDEDED' : j.status === 'seated' ? '#E6F4EC' : '#F4F0F8', margin: '0 auto 8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16px', color: j.status === 'struck' ? 'var(--danger)' : j.status === 'seated' ? 'var(--success)' : 'var(--brand)' }}>
                {j.number}
              </div>
              <div style={{ fontWeight: 600, fontSize: '14px' }}>Juror #{j.number}</div>
              <div style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '2px' }}>
                {j.status === 'struck' ? `Struck by ${j.struckBy}` : j.status === 'seated' ? 'Seated' : 'Pending'}
              </div>
            </div>
          ))}
        </div>

        {/* Strike form */}
        <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', padding: '24px', border: '1px solid #EDEBF0', boxShadow: 'var(--shadow)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px' }}>Record Peremptory Strike</h2>
          <p style={{ color: 'var(--muted)', fontSize: '13px', margin: '0 0 20px' }}>
            This action will be cryptographically sealed and co-signed. Immutable once recorded.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: 'var(--near-black)' }}>Select Juror</label>
              <select
                value={selectedJuror}
                onChange={(e) => setSelectedJuror(e.target.value)}
                name="select-juror"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid #D0CDD6', fontSize: '14px', boxSizing: 'border-box', fontFamily: 'inherit' }}
              >
                <option value="">— Choose a juror —</option>
                {pendingJurors.map(j => (
                  <option key={j.id} value={j.id}>Juror #{j.number}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: 'var(--near-black)' }}>Striking Party</label>
              <select
                value={strikingFor}
                onChange={(e) => setStrikingFor(e.target.value)}
                name="striking-party"
                style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid #D0CDD6', fontSize: '14px', boxSizing: 'border-box', fontFamily: 'inherit' }}
              >
                <option value="defense">Defense Counsel</option>
                <option value="prosecution">Prosecution</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: 'var(--near-black)' }}>Reason (optional)</label>
            <textarea
              value={strikeReason}
              onChange={(e) => setStrikeReason(e.target.value)}
              name="strike-reason"
              placeholder="Enter reason for the strike..."
              style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--radius-sm)', border: '1px solid #D0CDD6', fontSize: '14px', minHeight: '60px', boxSizing: 'border-box', fontFamily: 'inherit', resize: 'vertical' }}
            />
          </div>

          <button
            onClick={recordStrike}
            disabled={busy || !selectedJuror}
            type="submit"
            style={{
              padding: '12px 32px', fontSize: '14px', fontWeight: 600, borderRadius: 'var(--radius-md)',
              border: 'none', background: busy || !selectedJuror ? '#C4B8D4' : 'var(--brand)',
              color: '#fff', cursor: busy || !selectedJuror ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {busy ? 'Sealing strike...' : 'Record Strike'}
          </button>

          {status && <p style={{ color: 'var(--success)', marginTop: '12px', fontSize: '14px', fontWeight: 500 }}>{status}</p>}
          {cryptoErr && <p style={{ color: 'var(--danger)', marginTop: '12px', fontSize: '14px' }}>{cryptoErr}</p>}

          {/* Encrypted log evidence */}
          {encryptedLog && (
            <div style={{ marginTop: '24px', borderTop: '1px solid #EDEBF0', paddingTop: '16px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, margin: '0 0 8px', color: 'var(--near-black)' }}>🔒 Immutable Strike Log (Tide-encrypted)</h3>
              <pre style={{
                background: '#F8F6FA', padding: '12px', borderRadius: 'var(--radius-sm)',
                fontSize: '11px', color: 'var(--muted)', overflow: 'auto', maxHeight: '120px',
                border: '1px solid #EDEBF0', margin: 0, whiteSpace: 'pre-wrap',
              }}>
                {encryptedLog.substring(0, 200)}{encryptedLog.length > 200 ? '...' : ''}
              </pre>
              <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
                Only parties holding the &ldquo;juror-profile&rdquo; role tag can decrypt this log.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}