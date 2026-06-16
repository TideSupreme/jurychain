'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'

interface CaseItem {
  id: string
  title: string
  court: string
  status: 'selection' | 'selected' | 'completed'
  jurors: number
  strikes: number
  lastUpdated: string
}

const MOCK_ALL_CASES: CaseItem[] = [
  { id: 'case-1', title: 'State v. Morrison', court: '17th Circuit Court', status: 'selection', jurors: 42, strikes: 8, lastUpdated: '2026-06-10T09:23:00Z' },
  { id: 'case-2', title: 'US v. Chen Robotics', court: 'US District Court, ND Cal', status: 'selected', jurors: 12, strikes: 14, lastUpdated: '2026-06-09T14:51:00Z' },
  { id: 'case-3', title: 'In re: ClearView AI Settlement', court: 'Delaware Chancery', status: 'completed', jurors: 8, strikes: 22, lastUpdated: '2026-06-05T11:02:00Z' },
  { id: 'case-4', title: 'People v. James Elliott', court: 'Kings County Supreme Court', status: 'selection', jurors: 55, strikes: 3, lastUpdated: '2026-06-10T07:15:00Z' },
  { id: 'case-5', title: 'Williams v. MetroHealth', court: 'Eastern District of Texas', status: 'completed', jurors: 10, strikes: 31, lastUpdated: '2026-05-28T16:44:00Z' },
]

const statusColors: Record<string, string> = {
  selection: 'var(--accent)',
  selected: 'var(--success)',
  completed: 'var(--muted)',
}

export default function CasesPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const filtered = MOCK_ALL_CASES.filter(c => {
    const matchSearch = !search || c.title.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || c.status === statusFilter
    return matchSearch && matchStatus
  })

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
          <span style={{ color: 'var(--muted)', fontSize: '14px' }}>All Cases</span>
        </div>
      </header>

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '40px 24px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>All Cases</h1>
          <p style={{ color: 'var(--muted)', marginTop: '4px', fontSize: '14px' }}>
            Browse cases with Tide-sealed jury selection records.
          </p>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            name="search-cases"
            placeholder="Search cases..."
            style={{
              flex: 1, padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              border: '1px solid #D0CDD6', fontSize: '14px', fontFamily: 'inherit',
              boxSizing: 'border-box',
            }}
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            name="filter-status"
            style={{
              padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              border: '1px solid #D0CDD6', fontSize: '14px', fontFamily: 'inherit',
              background: '#fff',
            }}
          >
            <option value="all">All Statuses</option>
            <option value="selection">In Selection</option>
            <option value="selected">Jury Selected</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 'var(--radius-md)', padding: '48px 24px', textAlign: 'center', border: '2px dashed #D0CDD6', boxShadow: 'var(--shadow)' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" strokeWidth="1.5" style={{ marginBottom: '16px' }}>
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <p style={{ color: 'var(--muted)', fontWeight: 500, margin: 0 }}>No cases match your search</p>
            <button onClick={() => { setSearch(''); setStatusFilter('all') }} style={{ marginTop: '12px', padding: '8px 20px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--brand)', background: '#fff', color: 'var(--brand)', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filtered.map(c => (
              <Link key={c.id} href={`/selection/${c.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{
                  background: '#fff', borderRadius: 'var(--radius-md)', padding: '16px 20px',
                  border: '1px solid #EDEBF0', boxShadow: 'var(--shadow)',
                  display: 'grid', gridTemplateColumns: '1fr auto', gap: '12px', alignItems: 'center',
                  transition: 'box-shadow 0.15s',
                  cursor: 'pointer',
                }}
                  onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.1)'}
                  onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'var(--shadow)'}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '2px' }}>{c.title}</div>
                    <div style={{ color: 'var(--muted)', fontSize: '12px' }}>{c.court} · Updated {new Date(c.lastUpdated).toLocaleDateString()}</div>
                    <div style={{ display: 'flex', gap: '16px', marginTop: '6px', fontSize: '12px', color: 'var(--muted)' }}>
                      <span>{c.jurors} jurors</span>
                      <span>{c.strikes} strikes</span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      padding: '4px 12px', borderRadius: 'var(--radius-lg)', fontSize: '11px', fontWeight: 600,
                      background: `${statusColors[c.status]}18`, color: statusColors[c.status],
                    }}>{c.status}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}