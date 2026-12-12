export interface User { id: string; login: string }
export interface Room {
  id: string
  name: string
  budget: number
  invite_code: string
  id_user_main: string
  drawn: boolean
}
export interface Participant {
  id_user?: string
  login?: string
  name: string
  has_ancet: boolean
}
export interface Survey { name: string; text: string }
export type StartAction = 'create' | 'join'
export type Dialog =
  | { type: 'auth'; next?: StartAction; from?: string }
  | { type: StartAction }
  | { type: 'survey' | 'draw' | 'leave' }
  | { type: 'remove'; id: string; name: string }

export function budgetLabel(value: number) {
  return value ? 'до ' + value.toLocaleString('ru') + ' ₽' : 'Бюджет не задан'
}
