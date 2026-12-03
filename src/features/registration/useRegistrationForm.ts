import { useEffect, useMemo, useState } from 'react'
import { errorMessage, pb } from '../../db/pocketbase'
import type { AddOn, ClientType, Course, Pkg, Registration } from '../../types'

export interface Catalog { clientTypes: ClientType[]; courses: Course[]; packages: Pkg[]; addOns: AddOn[] }

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    const get = <T extends object>(name: string, sort: string) =>
      pb.collection(name).getFullList<T & { id: string }>({ filter: 'active = true', sort })
    Promise.all([
      get<ClientType>('client_types', 'created'),
      get<Course>('courses', 'name'),
      get<Pkg>('packages', 'price'),
      get<AddOn>('add_ons', 'name'),
    ]).then(([clientTypes, courses, packages, addOns]) => {
      if (alive) setCatalog({ clientTypes, courses, packages, addOns })
    }).catch((e) => { if (alive) setError(errorMessage(e)) })
    return () => { alive = false }
  }, [])

  return { catalog, error }
}

export function useRegistrationForm(catalog: Catalog | null) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [contact, setContact] = useState('')
  const [clientTypeId, setClientTypeId] = useState('')
  const [courseId, setCourseId] = useState('')
  const [packageId, setPackageId] = useState('')
  const [addOnIds, setAddOnIds] = useState<string[]>([])
  const [agreed, setAgreed] = useState(false)
  const [signature, setSignature] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const clientType = catalog?.clientTypes.find((c) => c.id === clientTypeId)
  const needsCourse = !!clientType?.requires_course

  // Only packages open to this client type and course.
  const packages = useMemo(() => {
    if (!catalog || !clientType) return []
    return catalog.packages.filter((p) =>
      (!p.client_types.length || p.client_types.includes(clientType.id)) &&
      (!p.courses.length || !needsCourse || p.courses.includes(courseId)))
  }, [catalog, clientType, needsCourse, courseId])

  const selectedPackage = packages.find((p) => p.id === packageId)
  const chosenAddOns = (catalog?.addOns ?? []).filter((a) => addOnIds.includes(a.id))
  const total = (selectedPackage?.price ?? 0) + chosenAddOns.reduce((s, a) => s + a.price, 0)

  const missing: string[] = []
  if (!firstName.trim() || !lastName.trim()) missing.push('your name')
  if (contact.replace(/\D/g, '').length < 7) missing.push('a contact number')
  if (!clientType) missing.push('client type')
  else if (needsCourse && !courseId) missing.push('your course')
  if (!selectedPackage) missing.push('a package')
  if (!agreed) missing.push('agreement to the terms')
  if (!signature) missing.push('your signature')

  const pickClientType = (id: string) => {
    setClientTypeId(id)
    setCourseId('')
    setPackageId('')
  }
  const pickCourse = (id: string) => {
    setCourseId(id)
    setPackageId('')
  }
  const toggleAddOn = (id: string) =>
    setAddOnIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  const submit = async (): Promise<Registration | null> => {
    if (missing.length || !signature) return null
    setBusy(true)
    setError('')
    try {
      const body = new FormData()
      body.set('first_name', firstName)
      body.set('last_name', lastName)
      body.set('contact', contact)
      body.set('client_type', clientTypeId)
      if (needsCourse) body.set('course', courseId)
      body.set('package', packageId)
      addOnIds.forEach((id) => body.append('add_ons', id))
      body.set('consent', 'true')
      body.set('signature', new File([signature], 'signature.png', { type: 'image/png' }))
      return await pb.collection('registrations').create<Registration>(body)
    } catch (e) {
      setError(errorMessage(e))
      return null
    } finally {
      setBusy(false)
    }
  }

  return {
    values: { firstName, lastName, contact, clientTypeId, courseId, packageId, addOnIds, agreed },
    set: { setFirstName, setLastName, setContact, pickClientType, pickCourse, setPackageId, toggleAddOn, setAgreed, setSignature },
    packages, selectedPackage, needsCourse, total, missing, busy, error, submit,
  }
}
