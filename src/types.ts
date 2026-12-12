export interface User {
  key: string
  name: string
}

export interface Participant extends User {
  wish: string
  opened?: boolean
}

export interface Room {
  title: string
  price: number
  owner: string
  people: Participant[]
  pairs?: Record<string, string>
}

export type Rooms = Record<string, Room>
export type StartAction = 'create' | 'join'
export type Dialog =
  | { type: 'auth'; next?: StartAction; from?: string }
  | { type: StartAction }
  | { type: 'survey' | 'draw'; code: string }
