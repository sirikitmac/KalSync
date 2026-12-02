import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ReportGallery, ViewToggle, useReportView } from '../components/app/ReportGallery'
import { Button } from '../components/common/Button'
import { ArrowLeft, ChevronRight, Clock, MapPin, Pencil, Phone, Siren, BadgeCheck } from '../components/common/icons'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useReports } from '../context/ReportsContext'
import { OFFICE_KIND_LABEL, ORG_MAP } from '../data/organizations'
import { cn } from '../lib/cn'
import { formatDateTime } from '../lib/reportUtils'
import { HOTLINE_PATTERN, officeService, useOffices, type OfficeProfile, type OfficeProfileEdit } from '../services/officeService'
import type { OrgId, Report } from '../types/report'

/** Reports an office is involved in: sent to it, verified by it, or posted or closed by it. */
const involves = (r: Report, id: OrgId) =>
  (r.reportedTo ?? []).includes(id) || r.verifiedBy === id || r.postedBy === id || r.roadStatus?.issuedBy === id

const isActive = (r: Report) => r.status === 'pending' || r.status === 'verified'

function OfficeIcon({ id, className }: { id: OrgId; className?: string }) {
  const org = ORG_MAP[id]
  if (!org) return null
  const Icon = org.icon
  return (
    <span className={cn('squircle grid shrink-0 place-items-center rounded-[14px] text-white', className)} style={{ background: org.color }}>
      <Icon className="size-1/2" weight="fill" />
    </span>
  )
}

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full bg-fill px-2.5 py-1 text-[12px] font-semibold text-muted', className)}>{children}</span>
}

function EmergencyNote() {
  return (
    <a href="tel:911" className="card mt-6 flex items-center gap-3 p-4 transition hover:bg-fill">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-red-50 text-danger dark:bg-red-500/15">
        <Siren className="size-5" weight="fill" />
      </span>
      <span className="min-w-0 flex-1 text-[15px]">
        <span className="block font-semibold">In an emergency, call 911</span>
        <span className="block text-muted">The national emergency hotline for police, fire, medical and disaster help.</span>
      </span>
    </a>
  )
}

/* ---------------------------------------------------------------- list */

/** All offices and partner agencies that receive KaDaan reports (RTM-12). */
export function OfficesPage() {
  const { offices, loading, error } = useOffices()
  const { reports } = useReports()

  useEffect(() => {
    document.title = 'Offices and agencies · KaDaan'
  }, [])

  const active = useMemo(() => {
    const counts: Partial<Record<OrgId, number>> = {}
    for (const o of offices) counts[o.id] = reports.filter((r) => isActive(r) && involves(r, o.id)).length
    return counts
  }, [offices, reports])

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <Link to="/map" className="inline-flex items-center gap-1.5 text-[15px] font-medium text-forest dark:text-brand">
        <ArrowLeft className="size-4" weight="bold" /> Back to the map
      </Link>
      <h1 className="mt-4 text-[34px] leading-tight font-bold sm:text-[44px]">Offices and agencies</h1>
      <p className="mt-2 text-[17px] text-muted">
        Every office works from the same live reports. Open an office to see what it handles, how to reach it, and the reports sent to it.
      </p>

      <EmergencyNote />

      {error && <p className="card mt-4 px-4 py-3 text-[15px] text-danger">Could not load the latest office details: {error}</p>}

      <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3">
        {offices.map((o) => (
          <li key={o.id}>
            <Link to={`/offices/${o.id}`} className="card flex items-center gap-4 p-4 transition hover:bg-fill">
              <OfficeIcon id={o.id} className="size-12" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[17px] font-semibold">{o.short}</span>
                  <Chip>{OFFICE_KIND_LABEL[o.kind]}</Chip>
                </span>
                <span className="mt-0.5 block truncate text-[14px] text-muted">{o.name}</span>
                <span className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                  <span className="num">
                    {loading ? '…' : active[o.id] ?? 0} active report{active[o.id] === 1 ? '' : 's'}
                  </span>
                  {o.hotline && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="size-3.5" /> {o.hotline}
                    </span>
                  )}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------------------------------------------------------------- one office */

function ContactRow({ icon, label, value, href }: { icon: ReactNode; label: string; value: string | null; href?: string }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {value ? (
          href ? (
            <a href={href} className="text-[16px] font-semibold text-forest hover:underline dark:text-brand">
              {value}
            </a>
          ) : (
            <p className="text-[16px] font-semibold">{value}</p>
          )
        ) : (
          <p className="text-[15px] text-muted">Not listed yet</p>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card px-4 py-3">
      <p className="num text-[26px] leading-none font-bold">{value}</p>
      <p className="mt-1.5 text-[13px] text-muted">{label}</p>
    </div>
  )
}

function EditForm({ office, onSaved, onCancel }: { office: OfficeProfile; onSaved: (o: OfficeProfile) => void; onCancel: () => void }) {
  const { pushToast } = useApp()
  const [form, setForm] = useState<OfficeProfileEdit>({
    handles: office.handles,
    address: office.address ?? '',
    hotline: office.hotline ?? '',
    officeHours: office.officeHours ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (k: keyof OfficeProfileEdit, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const hotlineBad = form.hotline.trim() !== '' && !HOTLINE_PATTERN.test(form.hotline.trim())

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.handles.trim() || hotlineBad) return
    setSaving(true)
    setErr(null)
    try {
      const saved = await officeService.update(office.id, form)
      pushToast({ tone: 'success', title: 'Office profile saved', description: 'Everyone now sees the new details.' })
      onSaved(saved)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="card mt-6 grid gap-4 p-5">
      <h2 className="text-[20px] font-bold">Edit office profile</h2>
      <div>
        <label className="label" htmlFor="o-handles">What this office handles</label>
        <textarea id="o-handles" className="input min-h-24 py-2.5" required value={form.handles} onChange={(e) => set('handles', e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="o-address">Address</label>
        <input id="o-address" className="input" placeholder="Street, barangay, Iligan City" value={form.address} onChange={(e) => set('address', e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="o-hotline">Hotline</label>
        <input
          id="o-hotline"
          className="input"
          inputMode="tel"
          placeholder="(063) 221-0000 or 0917 123 4567"
          value={form.hotline}
          aria-invalid={hotlineBad}
          aria-describedby="o-hotline-hint"
          onChange={(e) => set('hotline', e.target.value)}
        />
        <p id="o-hotline-hint" className={cn('mt-1.5 text-[13px]', hotlineBad ? 'text-danger' : 'text-muted')}>
          {hotlineBad ? 'Use 7 to 20 digits, spaces, dashes, brackets or +.' : 'One public number the public can call.'}
        </p>
      </div>
      <div>
        <label className="label" htmlFor="o-hours">Office hours</label>
        <input id="o-hours" className="input" placeholder="Mon–Fri, 8:00 AM – 5:00 PM" value={form.officeHours} onChange={(e) => set('officeHours', e.target.value)} />
      </div>
      {err && <p className="text-[14px] text-danger">{err}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={saving || hotlineBad || !form.handles.trim()}>{saving ? 'Saving…' : 'Save'}</Button>
      </div>
    </form>
  )
}

type Tab = 'active' | 'past'

/** Profile page of one office: what it handles, contact details, and its reports. */
export function OfficePage() {
  const { id } = useParams<{ id: string }>()
  const { offices, loading, replace } = useOffices()
  const { reports } = useReports()
  const { openReport } = useApp()
  const { profile } = useAuth()
  const [editing, setEditing] = useState(false)
  const [tab, setTab] = useState<Tab>('active')
  const [view, setView] = useReportView()

  const office = offices.find((o) => o.id === id)

  useEffect(() => {
    document.title = `${office?.short ?? 'Office'} · KaDaan`
  }, [office?.short])

  const mine = useMemo(() => (office ? reports.filter((r) => involves(r, office.id)) : []), [reports, office])
  const stats = useMemo(
    () => ({
      waiting: mine.filter((r) => r.status === 'pending').length,
      verified: mine.filter((r) => r.status === 'verified').length,
      closed: mine.filter((r) => isActive(r) && r.roadStatus?.kind === 'closed').length,
      resolved: mine.filter((r) => r.status === 'resolved').length,
    }),
    [mine],
  )
  const list = useMemo(
    () =>
      mine
        .filter((r) => (tab === 'active' ? isActive(r) : !isActive(r)))
        .sort((a, b) => (b.statusUpdatedAt ?? b.createdAt).localeCompare(a.statusUpdatedAt ?? a.createdAt)),
    [mine, tab],
  )

  if (!office) {
    return (
      <div className="container-page max-w-3xl py-24 text-center">
        <h1 className="text-3xl font-bold">{loading ? 'Loading…' : 'Office not found'}</h1>
        {!loading && (
          <Link to="/offices" className="mt-4 inline-block font-semibold text-forest dark:text-brand">
            See all offices
          </Link>
        )}
      </div>
    )
  }

  const canEdit =
    profile != null && (profile.role === 'admin' || (profile.office_id === office.id && (profile.role === 'personnel' || profile.role === 'partner')))
  const digits = office.hotline?.replace(/[^0-9+]/g, '')

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <Link to="/offices" className="inline-flex items-center gap-1.5 text-[15px] font-medium text-forest dark:text-brand">
        <ArrowLeft className="size-4" weight="bold" /> All offices
      </Link>

      <header className="mt-5 flex items-start gap-4">
        <OfficeIcon id={office.id} className="size-16 rounded-[18px]" />
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-bold sm:text-[36px]">{office.name}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip>{OFFICE_KIND_LABEL[office.kind]}</Chip>
            {office.canVerify && (
              <Chip className="bg-brand/12 text-forest dark:text-brand">
                <BadgeCheck className="size-3.5" weight="fill" /> Verifies reports
              </Chip>
            )}
          </div>
        </div>
      </header>

      <section className="card mt-6 p-5">
        <h2 className="text-[13px] font-semibold tracking-wide text-muted uppercase">What they handle</h2>
        <p className="mt-2 text-[17px] leading-relaxed">{office.handles}</p>
      </section>

      {editing ? (
        <EditForm
          office={office}
          onCancel={() => setEditing(false)}
          onSaved={(o) => {
            replace(o)
            setEditing(false)
          }}
        />
      ) : (
        <section className="card mt-4 px-5 py-2">
          <div className="divide-y divide-line">
            <ContactRow icon={<MapPin className="size-5" />} label="Address" value={office.address} />
            <ContactRow icon={<Phone className="size-5" />} label="Hotline" value={office.hotline} href={digits ? `tel:${digits}` : undefined} />
            <ContactRow icon={<Clock className="size-5" />} label="Office hours" value={office.officeHours} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3">
            <p className="text-[13px] text-muted">
              Contact details are kept up to date by the office’s own staff.
              {office.updatedAt && ` Updated ${formatDateTime(office.updatedAt)}.`}
            </p>
            {canEdit && (
              <Button size="sm" variant="tinted" onClick={() => setEditing(true)}>
                <Pencil className="size-4" /> Edit profile
              </Button>
            )}
          </div>
        </section>
      )}

      <h2 className="mt-10 text-[22px] font-bold">Reports for this office</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Waiting for review" value={stats.waiting} />
        <Stat label="Verified" value={stats.verified} />
        <Stat label="Officially closed" value={stats.closed} />
        <Stat label="Resolved" value={stats.resolved} />
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div className="flex flex-1 gap-2" role="tablist">
          {(['active', 'past'] as Tab[]).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                'inline-flex h-10 cursor-pointer items-center rounded-full px-4 whitespace-nowrap text-[15px] font-semibold transition',
                tab === t ? 'bg-ink text-canvas' : 'bg-surface text-ink shadow-card',
              )}
            >
              {t === 'active' ? 'Active' : 'Past'}
            </button>
          ))}
        </div>
        <ViewToggle value={view} onChange={setView} />
      </div>

      <div className="@container mt-4">
        {list.length === 0 ? (
          <p className="card px-4 py-8 text-center text-muted">No reports here yet.</p>
        ) : (
          <ReportGallery reports={list} view={view} onOpen={(rid) => openReport(rid)} />
        )}
      </div>
    </div>
  )
}
