import type { Map as MapLibreMap } from 'maplibre-gl'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AppMap, flyIntoView } from '../components/app/AppMap'
import { BottomSheet, type Detent } from '../components/app/BottomSheet'
import { ReportGallery, ViewToggle, useReportView } from '../components/app/ReportGallery'
import { CategoryChips, FollowCard, PanelHeader, ReportRow, SectionTitle, StatTiles } from '../components/app/PanelParts'
import { NotificationCenter } from '../components/alerts/NotificationCenter'
import { ArrowLeft, Bell, BookOpen, Building2, Download, Car, CheckCircle2, ChevronRight, Clock, Compass, House, Lock, Megaphone, LoaderCircle, LocateFixed, Expand, Menu, Navigation, Shrink, X } from '../components/common/icons'
import { useInstall } from '../lib/installApp'
import { LogoMark } from '../components/common/Logo'
import { PlaceSearch } from '../components/common/PlaceSearch'
import { ThemeToggle } from '../components/common/ThemeToggle'
import { ReportActions, ReportDetailsContent } from '../components/reports/ReportDetails'
import { StaffActions } from '../components/staff/StaffActions'
import { SendAlertModal } from '../components/staff/SendAlertModal'
import { BulkResolveModal } from '../components/staff/BulkResolveModal'
import { WelcomeTour, tourDone } from '../components/guide/WelcomeTour'
import { DriveHeader, DriveHud, DrivePanel } from '../components/drive/DriveUI'
import { useDrive } from '../hooks/useDrive'
import { ROLE_LABEL, useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useReports } from '../context/ReportsContext'
import { getCategory, isActiveStatus } from '../data/categories'
import { SCOPES, distanceKm } from '../data/locations'
import { useLiveLocation } from '../hooks/useGeolocation'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { cn } from '../lib/cn'
import { NEARBY_KM, alertFeed, severityOf, sortReports } from '../lib/reportUtils'
import type { IncidentCategory, Report } from '../types/report'

type QuickFilter = 'all' | 'active' | 'closed' | 'high'

const QUICK_LABEL: Record<QuickFilter, string> = {
  all: 'Active reports',
  active: 'Active reports',
  closed: 'Road closures',
  high: 'High risk',
}

export function MapPage() {
  const desktop = useMediaQuery('(min-width: 1024px)')
  const { selectedReportId, openReport, closeReport, openModal, alertPrefs, setFocus, setUserLocation, pushToast } = useApp()
  const { reports, loading, confirmedIds } = useReports()
  const [categories, setCategories] = useState<IncidentCategory[]>([])
  const [quick, setQuick] = useState<QuickFilter>('all')
  const [detent, setDetent] = useState<Detent>('half')
  // Welcome tour: first visit, or ?tour=1 from the help page.
  const [params, setParams] = useSearchParams()
  const [tourOpen, setTourOpen] = useState(() => !tourDone() || params.get('tour') === '1')
  useEffect(() => {
    if (params.get('tour')) {
      setTourOpen(true)
      setParams({}, { replace: true })
    }
  }, [params, setParams])
  // Map only: hide the sheet / side panel so the whole screen is map. Tapping a pin brings the panel back.
  const [mapOnly, setMapOnly] = useState(false)
  const [sheetH, setSheetH] = useState(0)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [following, setFollowing] = useState(false)
  const followingRef = useRef(false)
  useEffect(() => {
    followingRef.current = following
  }, [following])
  const { isStaff } = useAuth()
  const [view, setView] = useReportView()
  const [panelW, setPanelW] = usePanelWidth()

  useEffect(() => {
    document.title = 'Map · KaDaan'
    return () => {
      document.title = 'KaDaan · Road status for Iligan City'
    }
  }, [])

  const inCity = useMemo(() => reports.filter((r) => r.city === 'Iligan City'), [reports])
  // Resolved and rejected reports leave the map and the list. They live on the History page, where staff can reopen them.
  const active = useMemo(() => inCity.filter((r) => isActiveStatus(r.status)), [inCity])
  const visible = useMemo(() => {
    let list = categories.length ? active.filter((r) => categories.includes(r.category)) : active
    if (quick === 'closed') list = list.filter((r) => r.roadStatus?.kind === 'closed')
    if (quick === 'high') list = list.filter((r) => severityOf(r) === 'high')
    return sortReports(list, 'newest', confirmedIds)
  }, [active, categories, quick, confirmedIds])

  const activeCount = active.length
  const doneCount = inCity.length - active.length
  const [bulkOpen, setBulkOpen] = useState(false)
  const followedAlerts = useMemo(
    () => (alertPrefs.barangays.length ? alertFeed(inCity, 'iligan', alertPrefs.barangays).filter((r) => r.source !== 'user') : []),
    [inCity, alertPrefs.barangays],
  )
  const selected = selectedReportId ? (reports.find((r) => r.id === selectedReportId) ?? null) : null

  const insets = useMemo(
    () => (desktop ? { bottom: 0, left: mapOnly ? 0 : panelW + 32 } : { bottom: sheetH, left: 0 }),
    [desktop, sheetH, panelW, mapOnly],
  )

  const select = useCallback(
    (id: string | null) => {
      if (id) {
        setFollowing(false)
        setMapOnly(false)
        openReport(id)
        if (!desktop) setDetent((d) => (d === 'peek' ? 'half' : d))
      } else closeReport()
    },
    [openReport, closeReport, desktop],
  )

  const insetsRef = useRef(insets)
  useEffect(() => {
    insetsRef.current = insets
  }, [insets])
  const lastFix = useRef<{ lat: number; lng: number } | null>(null)

  // Drive mode (destination, route, 3D follow camera). Only reports on the route are shown.
  const drivingRef = useRef(false)
  const notify = useCallback(
    (title: string, description?: string, tone: 'info' | 'success' | 'alert' = 'info') => pushToast({ tone, title, description }),
    [pushToast],
  )
  const drivePadding = useCallback(() => {
    if (drivingRef.current) return desktop ? { top: 130, bottom: 120, left: 400, right: 40 } : { top: 140, bottom: 150, left: 0, right: 0 }
    return { top: desktop ? 0 : 76, bottom: insetsRef.current.bottom, left: insetsRef.current.left, right: 0 }
  }, [desktop])
  const drive = useDrive({ mapRef, reports: active, setUserLocation, notify, padding: drivePadding })
  drivingRef.current = drive.phase === 'driving'

  const onFix = useCallback(
    (c: { lat: number; lng: number }, first: boolean) => {
      lastFix.current = c
      setUserLocation(c)
      const m = mapRef.current
      if (!m) return
      const pad = { top: 0, bottom: insetsRef.current.bottom, left: insetsRef.current.left, right: 0 }
      if (first) {
        flyIntoView(m, c, 16, insetsRef.current)
        const near = active.filter((r) => r.coordinates && distanceKm(c, r.coordinates) <= NEARBY_KM)
        pushToast({
          tone: near.length ? 'alert' : 'info',
          title: near.length ? `${near.length} active report${near.length > 1 ? 's' : ''} within ${NEARBY_KM} km` : `Nothing reported within ${NEARBY_KM} km`,
          description: 'Following your location. Drag the map to stop.',
        })
      } else if (followingRef.current) {
        m.easeTo({ center: [c.lng, c.lat], padding: pad, duration: 800 })
      }
    },
    [active, setUserLocation, pushToast],
  )
  const live = useLiveLocation(onFix)

  useEffect(() => {
    if (live.message) pushToast({ tone: 'info', title: 'Location not available', description: live.message })
  }, [live.message, pushToast])

  // Button: off → follow me → tap again to stop. Dragging the map pauses follow; tap to resume.
  const locate = () => {
    if (!live.watching) {
      setFollowing(true)
      live.start()
    } else if (following) {
      setFollowing(false)
      live.stop()
      setUserLocation(null)
    } else {
      setFollowing(true)
      const c = lastFix.current
      if (c && mapRef.current) flyIntoView(mapRef.current, c, Math.max(mapRef.current.getZoom(), 15), insets)
    }
  }

  const startDrive = () => {
    setFollowing(false)
    live.stop()
    setMapOnly(false)
    closeReport()
    if (!desktop) setDetent('half')
    drive.start()
  }

  // Shortcuts on the installed app's icon: ?report=1 opens the report form, ?drive=1 starts drive mode.
  const shortcut = params.get('report') ? 'report' : params.get('drive') ? 'drive' : params.get('source') ? 'app' : null
  useEffect(() => {
    if (!shortcut) return
    if (shortcut === 'report') openModal('report')
    if (shortcut === 'drive') startDrive()
    setParams({}, { replace: true })
    // Runs once per shortcut; startDrive is a fresh function each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shortcut])

  const recenter = () => {
    const c = SCOPES.iligan.center
    mapRef.current?.flyTo({ center: [c.lng, c.lat], zoom: SCOPES.iligan.zoom, bearing: 0, pitch: 0, padding: { top: 0, bottom: insets.bottom, left: insets.left, right: 0 }, duration: 800 })
  }

  const pickQuick = (k: QuickFilter) => {
    setQuick((q) => (q === k ? 'all' : k))
    if (!desktop) setDetent('full')
  }

  const planning = drive.phase === 'pick' || drive.phase === 'preview'
  const driving = drive.phase === 'driving'
  const hidePanel = mapOnly || driving

  const header = planning ? (
    <DriveHeader drive={drive} />
  ) : selected ? (
    <DetailHeader report={selected} onBack={() => select(null)} />
  ) : (
    <PanelHeader activeCount={activeCount} onReport={() => openModal('report')} onDrive={startDrive} />
  )

  const body = planning ? (
    <DrivePanel drive={drive} />
  ) : selected ? (
    <div className="pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <ReportDetailsContent report={selected} />
      <div className="px-5 sm:px-6">
        <ReportActions report={selected} />
        {isStaff && <StaffActions report={selected} />}
      </div>
    </div>
  ) : (
    <div className="pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <StatTiles reports={inCity} onPick={pickQuick} />
      <div className="mt-4">
        <FollowCard followed={alertPrefs.barangays} alertCount={followedAlerts.length} />
      </div>
      {followedAlerts.length > 0 && (
        <>
          <SectionTitle>For your barangays</SectionTitle>
          <ul className="squircle mx-4 overflow-hidden rounded-[18px] bg-fill/60">
            {followedAlerts.slice(0, 3).map((r, i, a) => (
              <ReportRow key={r.id} report={r} onOpen={() => select(r.id)} last={i === a.length - 1} />
            ))}
          </ul>
        </>
      )}
      <SectionTitle
        action={
          <div className="flex items-center gap-3">
            {quick !== 'all' && (
              <button onClick={() => setQuick('all')} className="cursor-pointer text-[15px] font-medium text-forest dark:text-brand">
                Show all
              </button>
            )}
            <ViewToggle value={view} onChange={setView} />
          </div>
        }
      >
        {QUICK_LABEL[quick]}
      </SectionTitle>
      <CategoryChips value={categories} onChange={setCategories} />
      <div className="@container mt-3 px-4">
        {loading && <p className="py-6 text-center text-sm text-muted">Loading reports…</p>}
        {!loading && visible.length === 0 && <p className="rounded-[18px] bg-fill/60 py-6 text-center text-sm text-muted">No reports match these filters.</p>}
        {!loading && visible.length > 0 && <ReportGallery reports={visible} view={view} onOpen={(id) => select(id)} />}
      </div>
      <div className="mt-4 flex flex-col gap-2 px-4">
        <Link
          to="/history"
          className="squircle flex items-center gap-3 rounded-[18px] bg-fill/60 px-4 py-3.5 text-[15px] font-medium transition active:scale-[0.99]"
        >
          <Clock className="size-5 text-muted" />
          <span className="flex-1">Resolved &amp; history</span>
          <span className="num text-muted">{doneCount}</span>
          <ChevronRight className="size-4 text-muted" />
        </Link>
        {isStaff && visible.length > 0 && (
          <button
            onClick={() => setBulkOpen(true)}
            className="squircle flex cursor-pointer items-center gap-3 rounded-[18px] bg-fill/60 px-4 py-3.5 text-left text-[15px] font-medium transition active:scale-[0.99]"
          >
            <CheckCircle2 className="size-5 text-forest dark:text-brand" weight="fill" />
            <span className="flex-1">Resolve all shown</span>
            <span className="num text-muted">{visible.filter((r) => r.source !== 'demo').length}</span>
          </button>
        )}
      </div>
      <BulkResolveModal open={bulkOpen} onClose={() => setBulkOpen(false)} reports={visible} label={QUICK_LABEL[quick].toLowerCase()} />
      <p className="mt-4 px-6 text-center text-[12px] leading-relaxed text-muted">
        Reports marked Sample are demonstration data, not real incidents. Map © OpenStreetMap contributors.
      </p>
    </div>
  )

  return (
    <div className="fixed inset-0 overflow-hidden bg-fill">
      <WelcomeTour open={tourOpen} onClose={() => setTourOpen(false)} />
      <AppMap
        reports={drive.route ? drive.hazards.map((h) => h.report) : visible}
        selectedId={drive.active ? null : selectedReportId}
        onSelect={drive.active ? () => {} : select}
        insets={insets}
        route={drive.route?.coords}
        destination={drive.dest?.coordinates}
        onMapClick={drive.phase === 'pick' ? (c) => void drive.choose({ coordinates: c, label: 'Dropped pin' }) : undefined}
        buildings3d={driving && drive.view === '3d'}
        heading={driving ? drive.heading : null}
        onReady={(m) => {
          mapRef.current = m
          m.on('dragstart', () => setFollowing(false))
        }}
      />
      {driving && <DriveHud drive={drive} desktop={desktop} />}

      {/* Top bar (mobile) */}
      {!desktop && !driving && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[650] flex items-center gap-2 px-3 pt-[max(12px,env(safe-area-inset-top))]">
          <div className="glass pointer-events-auto flex h-12 min-w-0 flex-1 items-center rounded-full pl-1 shadow-float">
            <AppMenu />
            <PlaceSearch
              onSelect={(p) => setFocus({ coordinates: p.coordinates, label: p.name, zoom: p.kind === 'city' ? 13 : 15 })}
              placeholder="Search a road or barangay"
              className="min-w-0 flex-1"
              inputClassName="h-12 min-h-0 border-0 bg-transparent pl-9 shadow-none focus:ring-0"
            />
          </div>
          <div className="glass pointer-events-auto rounded-full shadow-float">
            <NotificationCenter />
          </div>
        </div>
      )}

      {/* Map controls */}
      <div
        className={cn(
          'pointer-events-none absolute right-3 z-[640] flex flex-col gap-2 transition-[bottom] duration-500 ease-[var(--ease-ios)]',
          desktop ? 'top-4 right-4' : '',
          (driving || planning) && 'hidden',
        )}
        style={desktop ? undefined : { bottom: mapOnly ? 'max(1.25rem, env(safe-area-inset-bottom))' : Math.min(sheetH, window.innerHeight * 0.52) + 12 }}
      >
        <MapButton
          label={!live.watching ? 'Follow my location' : following ? 'Stop following my location' : 'Follow my location again'}
          onClick={locate}
          active={live.watching && following}
        >
          {live.state === 'locating' ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : live.watching && following ? (
            <Navigation className="size-5" weight="fill" />
          ) : (
            <LocateFixed className="size-5" weight={live.watching ? 'fill' : 'regular'} />
          )}
        </MapButton>
        <MapButton label="Drive to a destination" onClick={startDrive}>
          <Car className="size-5" weight="fill" />
        </MapButton>
        <MapButton label="Back to all of Iligan" onClick={recenter}>
          <Compass className="size-5" />
        </MapButton>
        <MapButton label={mapOnly ? 'Show the panel' : 'Map only'} onClick={() => setMapOnly((v) => !v)} active={mapOnly}>
          {mapOnly ? <Shrink className="size-5" weight="bold" /> : <Expand className="size-5" weight="bold" />}
        </MapButton>
      </div>

      {desktop ? (
        <aside
          className={cn(
            'glass @container absolute top-4 bottom-4 left-4 z-[700] flex flex-col rounded-[28px] shadow-float squircle transition-[translate,opacity] duration-500 ease-[var(--ease-ios)]',
            hidePanel && 'pointer-events-none -translate-x-[calc(100%+2rem)] opacity-0',
          )}
          style={{ width: panelW }}
          aria-hidden={hidePanel || undefined}
          inert={hidePanel || undefined}
        >
          <ResizeHandle width={panelW} onChange={setPanelW} />
          <div className="flex items-center gap-2 px-3 pt-3 pb-2">
            <Link to="/" aria-label="KaDaan home" className="grid size-10 shrink-0 place-items-center rounded-full">
              <LogoMark className="size-8 rounded-[9px]" />
            </Link>
            <PlaceSearch
              onSelect={(p) => setFocus({ coordinates: p.coordinates, label: p.name, zoom: p.kind === 'city' ? 13 : 15 })}
              placeholder="Search a road or barangay"
              className="min-w-0 flex-1"
              inputClassName="h-10 min-h-0 rounded-full border-0 bg-fill pl-9 shadow-none focus:ring-2"
            />
            <NotificationCenter />
            <AppMenu />
          </div>
          <div className="shrink-0 pt-2">{header}</div>
          <div key={planning ? 'drive' : (selected?.id ?? 'list')} className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-b-[28px]">{body}</div>
        </aside>
      ) : (
        <BottomSheet
          detent={detent}
          onDetentChange={setDetent}
          header={header}
          onVisibleHeight={setSheetH}
          resetKey={planning ? `drive-${drive.phase}` : (selected?.id ?? 'list')}
          hidden={hidePanel}
        >
          {body}
        </BottomSheet>
      )}
    </div>
  )
}

const PANEL_KEY = 'kadaan:panel-width'
const PANEL_MIN = 360
const panelMax = () => Math.max(PANEL_MIN, Math.min(820, window.innerWidth - 240))

function usePanelWidth() {
  const [w, setW] = useState(() => {
    const saved = Number(localStorage.getItem(PANEL_KEY))
    return Number.isFinite(saved) && saved >= PANEL_MIN ? Math.min(saved, panelMax()) : 440
  })
  const set = useCallback((next: number) => {
    const clamped = Math.round(Math.min(panelMax(), Math.max(PANEL_MIN, next)))
    setW(clamped)
    try {
      localStorage.setItem(PANEL_KEY, String(clamped))
    } catch {
      /* ignore */
    }
  }, [])
  return [w, set] as const
}

/** Drag the right edge of the side panel to resize it. Arrow keys work too. */
function ResizeHandle({ width, onChange }: { width: number; onChange: (w: number) => void }) {
  const start = useRef<{ x: number; w: number } | null>(null)
  const [active, setActive] = useState(false)
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panel"
      aria-valuenow={width}
      aria-valuemin={PANEL_MIN}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') onChange(width - 24)
        if (e.key === 'ArrowRight') onChange(width + 24)
      }}
      onPointerDown={(e) => {
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        start.current = { x: e.clientX, w: width }
        setActive(true)
      }}
      onPointerMove={(e) => start.current && onChange(start.current.w + e.clientX - start.current.x)}
      onPointerUp={() => {
        start.current = null
        setActive(false)
      }}
      onDoubleClick={() => onChange(440)}
      className="group absolute top-0 -right-3 bottom-0 z-10 flex w-6 cursor-col-resize touch-none items-center justify-center outline-none"
    >
      <span
        className={cn(
          'h-12 w-1.5 rounded-full bg-ink/20 opacity-0 transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100',
          active && 'h-20 bg-ink/40 opacity-100',
        )}
      />
    </div>
  )
}

function DetailHeader({ report, onBack }: { report: Report; onBack: () => void }) {
  const cat = getCategory(report.category)
  return (
    <div className="flex items-center gap-2 px-3 pb-3">
      <button onClick={onBack} className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-full pr-3 pl-2 text-[15px] font-medium text-forest active:bg-fill dark:text-brand">
        <ArrowLeft className="size-4" weight="bold" /> Reports
      </button>
      <p className="min-w-0 flex-1 truncate text-center text-[13px] font-semibold" style={{ color: cat.color }}>
        {cat.label}
      </p>
      <button onClick={onBack} aria-label="Close report" className="grid size-10 cursor-pointer place-items-center rounded-full bg-fill text-muted">
        <X className="size-4" weight="bold" />
      </button>
    </div>
  )
}

function MapButton({ label, onClick, children, active }: { label: string; onClick: () => void; children: ReactNode; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        'squircle pointer-events-auto grid size-12 cursor-pointer place-items-center rounded-[16px] shadow-float transition active:scale-95',
        active ? 'bg-forest text-white' : 'glass text-ink',
      )}
    >
      {children}
    </button>
  )
}

/** Small menu: home, history, alerts, staff tools, appearance. */
function AppMenu() {
  const [open, setOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const { openModal, pushToast } = useApp()
  const { profile, isStaff, demo, signOut } = useAuth()
  const { mode: installMode, install } = useInstall()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const item = 'flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium hover:bg-fill'
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Menu"
        className="relative grid size-10 cursor-pointer place-items-center rounded-full text-ink transition hover:bg-ink/5"
      >
        <Menu className="size-5" />
        {isStaff && <span className="absolute top-2 right-2 size-2 rounded-full bg-brand ring-2 ring-surface" aria-hidden />}
      </button>
      {open && (
        <div className="absolute top-12 left-0 z-[800] w-72 origin-top-left animate-pop rounded-[20px] bg-elevated p-2 shadow-lift squircle lg:right-0 lg:left-auto lg:origin-top-right">
          {profile && (
            <Link to="/login" className="mb-1 flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-fill">
              <span className="grid size-9 place-items-center rounded-full bg-forest text-[14px] font-bold text-white">
                {profile.full_name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold">{profile.full_name}</span>
                <span className="block text-[12px] text-muted">{ROLE_LABEL[profile.role]}</span>
              </span>
            </Link>
          )}
          <Link to="/" className={item}>
            <House className="size-5 text-muted" /> Home
          </Link>
          <Link to="/history" className={item}>
            <Clock className="size-5 text-muted" /> Report history
          </Link>
          <Link to="/offices" className={item}>
            <Building2 className="size-5 text-muted" /> Offices and agencies
          </Link>
          <Link to="/help" className={item}>
            <BookOpen className="size-5 text-muted" /> How to use KaDaan
          </Link>
          {installMode && (
            <button
              onClick={async () => {
                setOpen(false)
                if (installMode === 'prompt') {
                  if (await install()) pushToast({ tone: 'success', title: 'KaDaan installed', description: 'Open it from its icon on your home screen.' })
                } else {
                  pushToast({ tone: 'info', title: 'Install on iPhone', description: 'Tap the Share button in Safari, then Add to Home Screen.' })
                }
              }}
              className={item}
            >
              <Download className="size-5 text-muted" /> Install the app
            </button>
          )}
          <button
            onClick={() => {
              setOpen(false)
              openModal('alerts')
            }}
            className={item}
          >
            <Bell className="size-5 text-muted" /> Barangay alerts
          </button>
          {isStaff && (
            <button
              onClick={() => {
                setOpen(false)
                setAlertOpen(true)
              }}
              className={item}
            >
              <Megaphone className="size-5 text-muted" /> Send barangay alert
            </button>
          )}
          {profile ? (
              <button
                onClick={() => {
                  setOpen(false)
                  void signOut()
                }}
                className={item}
              >
                <Lock className="size-5 text-muted" /> Sign out
              </button>
            ) : (
              <Link to="/login" className={item}>
                <Lock className="size-5 text-muted" /> Staff sign in
              </Link>
            )}
          {demo && (
            <p className="mx-3 mt-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[12px] font-medium text-amber-800">
              Demo mode: anyone can manage reports
            </p>
          )}
          <div className="my-1.5 h-px bg-line" />
          <div className="flex items-center justify-between gap-3 px-3 py-1.5">
            <span className="text-[15px] font-medium">Appearance</span>
            <ThemeToggle />
          </div>
        </div>
      )}
      {alertOpen && <SendAlertModal open onClose={() => setAlertOpen(false)} />}
    </div>
  )
}
