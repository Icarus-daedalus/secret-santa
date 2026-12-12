import type { PayloadAction } from '@reduxjs/toolkit'
import type { Participant, Room, Rooms } from '../types'
import { createSlice } from '@reduxjs/toolkit'

const guests = [
  { key: 'a', name: 'Аня', wish: 'Хочу большой керамический стакан для кофе. Люблю всё зелёное.' },
  { key: 'b', name: 'Миша', wish: 'Карточную игру для компании или тёплые носки с оленями.' },
  { key: 'c', name: 'Соня', wish: 'Блокнот без линовки и набор цветных ручек.' },
]

export const demoRooms: Rooms = {
  SANTA7: { title: 'Новогодний квартирник', price: 1500, owner: 'a', people: guests },
}

export function hasAccess(room: Room | undefined, key: string) {
  return room?.people && (room.owner === key || room.people.some(person => person.key === key))
}

export function generateCode(rooms: Rooms) {
  let code
  do {
    code = crypto.randomUUID().slice(0, 6).toUpperCase()
  } while (rooms[code])
  return code
}

// Замыкаем перемешанный список в круг, чтобы никто не дарил себе.
export function drawPairs(people: Participant[]) {
  const keys = people.map(person => person.key)
  for (let i = keys.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[keys[i], keys[j]] = [keys[j], keys[i]]
  }
  return Object.fromEntries(keys.map((key, i) => [key, keys[(i + 1) % keys.length]]))
}

const rooms = createSlice({
  name: 'rooms',
  initialState: demoRooms,
  reducers: {
    createRoom(state, { payload: { code, title, price, owner } }: PayloadAction<Omit<Room, 'people' | 'pairs'> & { code: string }>) {
      state[code] = { title, price, owner, people: [] }
    },
    saveSurvey(state, { payload: { code, key, name, wish } }: PayloadAction<Omit<Participant, 'opened'> & { code: string }>) {
      const room = state[code]
      if (room.pairs) return
      const person = room.people.find(p => p.key === key)
      if (person) Object.assign(person, { name, wish })
      else room.people.push({ key, name, wish })
    },
    addGuests(state, { payload: code }: PayloadAction<string>) {
      const room = state[code]
      if (room.pairs) return
      for (const guest of guests) {
        if (room.people.some(p => p.key === guest.key)) continue
        let name = guest.name
        while (room.people.some(p => p.name.toLowerCase() === name.toLowerCase())) {
          name += ' (демо)'
        }
        room.people.push({ ...guest, name })
      }
    },
    finishDraw(state, { payload: { code, pairs } }: PayloadAction<{ code: string; pairs: Record<string, string> }>) {
      const room = state[code]
      if (!room.pairs && room.people.length >= 2) room.pairs = pairs
    },
    openGift(state, { payload: { code, key } }: PayloadAction<{ code: string; key: string }>) {
      const person = state[code].people.find(p => p.key === key)
      if (person && state[code].pairs) person.opened = true
    },
  },
})

export const { createRoom, saveSurvey, addGuests, finishDraw, openGift } = rooms.actions
export default rooms.reducer
