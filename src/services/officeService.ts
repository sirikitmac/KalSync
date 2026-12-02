import { useCallback, useEffect, useState } from 'react'
import { ORGANIZATIONS, type OfficeKind } from '../data/organizations'
import { supabase } from '../lib/supabase'
import type { OrgId } from '../types/report'

/** Public profile of an office or partner agency (RTM-12). */
export interface OfficeProfile {
  id: OrgId
  short: string
  name: string
  kind: OfficeKind
  handles: string
  address: string | null
  hotline: string | null
  officeHours: string | null
  /** Can verify, close and resolve reports in the personnel app. */
  canVerify: boolean
  updatedAt: string | null
}

/** Fields the office's own staff may change. */
export interface OfficeProfileEdit {
  handles: string
  address: string
  hotline: string
  officeHours: string
}

interface OfficeRow {
  id: OrgId
  short_name: string
  name: string
  kind: OfficeKind
  handles: string
  address: string | null
  hotline: string | null
  office_hours: string | null
  can_verify: boolean
  updated_at: string | null
}

/** Same rule as the database check on offices.hotline. */
export const HOTLINE_PATTERN = /^[0-9+() -]{7,20}$/

const fromRow = (r: OfficeRow): OfficeProfile => ({
  id: r.id,
  short: r.short_name,
  name: r.name,
  kind: r.kind,
  handles: r.handles,
  address: r.address,
  hotline: r.hotline,
  officeHours: r.office_hours,
  canVerify: r.can_verify,
  updatedAt: r.updated_at,
})

/** Without the backend, the profiles come from the built-in office list (no contact details). */
const localOffices = (): OfficeProfile[] =>
  ORGANIZATIONS.map((o) => ({
    id: o.id,
    short: o.short,
    name: o.name,
    kind: o.kind,
    handles: o.handles,
    address: null,
    hotline: null,
    officeHours: null,
    canVerify: o.personnel,
    updatedAt: null,
  }))

const order = (list: OfficeProfile[]) => {
  const rank = new Map(ORGANIZATIONS.map((o, i) => [o.id, i]))
  return [...list].sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99))
}

export const officeService = {
  async list(): Promise<OfficeProfile[]> {
    if (!supabase) return localOffices()
    const cols = 'id, short_name, name, kind, handles, hotline, office_hours, can_verify, updated_at'
    let res = await supabase.from('offices').select(`${cols}, address`)
    // Before the office_profiles migration runs there is no address column yet.
    if (res.error?.message.includes('address')) res = await supabase.from('offices').select(cols)
    if (res.error) throw new Error(res.error.message)
    return order((res.data as OfficeRow[]).map((r) => fromRow({ ...r, address: r.address ?? null })))
  },

  async update(id: OrgId, edit: OfficeProfileEdit): Promise<OfficeProfile> {
    if (!supabase) throw new Error('Editing an office needs the online backend.')
    const clean = (s: string) => s.trim() || null
    const { data, error } = await supabase
      .from('offices')
      .update({ handles: edit.handles.trim(), address: clean(edit.address), hotline: clean(edit.hotline), office_hours: clean(edit.officeHours) })
      .eq('id', id)
      .select('id, short_name, name, kind, handles, address, hotline, office_hours, can_verify, updated_at')
      .maybeSingle()
    if (error) throw new Error(error.message)
    // RLS hides the row from the update when the user may not edit this office.
    if (!data) throw new Error('You can only edit the profile of your own office.')
    return fromRow(data as OfficeRow)
  },
}

/** Loads all office profiles once; `replace` swaps one in after an edit. */
export function useOffices() {
  const [offices, setOffices] = useState<OfficeProfile[]>(localOffices)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    officeService
      .list()
      .then((list) => live && setOffices(list))
      .catch((e: Error) => live && setError(e.message))
      .finally(() => live && setLoading(false))
    return () => {
      live = false
    }
  }, [])

  const replace = useCallback((o: OfficeProfile) => setOffices((list) => list.map((x) => (x.id === o.id ? o : x))), [])
  return { offices, loading, error, replace }
}
