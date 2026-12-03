export type Role = 'admin' | 'cashier' | 'photographer'

export interface Staff {
  id: string
  username: string
  name: string
  role: Role
  email?: string
}

export type RegStatus = 'submitted' | 'confirmed' | 'shooting' | 'done' | 'claimed' | 'cancelled'

export interface ClientType { id: string; name: string; requires_course: boolean; active: boolean }
export interface Course { id: string; name: string; code: string; active: boolean }
export interface AddOn { id: string; name: string; price: number; active: boolean }
export interface Pkg {
  id: string
  name: string
  description: string
  price: number
  min_downpayment: number
  client_types: string[]
  courses: string[]
  active: boolean
}

export interface Line { kind: 'package' | 'add_on'; id: string; name: string; price: number }

export interface Registration {
  id: string
  pictorial_id: string
  queue_number: number
  queue_day: string
  first_name: string
  last_name: string
  contact: string
  client_type: string
  course: string
  package: string
  add_ons: string[]
  lines: Line[]
  total: number
  paid: number
  balance: number
  status: RegStatus
  consent: boolean
  signature: string
  notes: string
  created: string
  updated: string
  collectionId: string
  collectionName: string
  expand?: { client_type?: ClientType; course?: Course }
}

export type PayKind = 'downpayment' | 'full' | 'final'
export type PayMethod = 'cash' | 'ewallet' | 'other'

export interface Payment {
  id: string
  registration: string
  amount: number
  kind: PayKind
  method: PayMethod
  receipt_no: string
  cashier: string
  remarks: string
  created: string
  collectionId: string
  collectionName: string
  expand?: { cashier?: Staff; registration?: Registration }
}

export interface Settings {
  id: string
  studio_name: string
  wifi_ssid: string
  wifi_password: string
  wifi_security: 'WPA' | 'WEP' | 'nopass'
  base_url: string
}

export type Action = 'call' | 'requeue' | 'complete' | 'claim' | 'cancel' | 'move'
