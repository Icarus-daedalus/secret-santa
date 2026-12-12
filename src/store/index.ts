import type { PayloadAction } from '@reduxjs/toolkit'
import type { User, Dialog, Rooms } from '../types'
import { configureStore, createSlice } from '@reduxjs/toolkit'
import rooms, { demoRooms } from './rooms'

export const landscapes = {
  dusk: 'Закат в Альпах',
  day: 'Зимняя деревня',
  night: 'Северное сияние',
}

export type Theme = keyof typeof landscapes
interface AppState {
  user: User | null
  theme: Theme
  dialog: Dialog | null
  storageError: boolean
}

function loadState(): { theme: Theme; user: User | null; rooms: Rooms } {
  try {
    const theme = localStorage.getItem('santaWorld')
    return {
      theme: theme === 'night' || theme === 'dusk' ? theme : 'day',
      rooms: JSON.parse(localStorage.getItem('santaDemo') ?? 'null') ?? demoRooms,
      user: JSON.parse(sessionStorage.getItem('santaUser') ?? 'null'),
    }
  } catch {
    return { theme: 'day', rooms: demoRooms, user: null }
  }
}

const saved = loadState()
const initialState: AppState = { user: saved.user, theme: saved.theme, dialog: null, storageError: false }
const app = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setTheme(state, action: PayloadAction<Theme>) { state.theme = action.payload },
    setUser(state, action: PayloadAction<User | null>) { state.user = action.payload },
    showDialog(state, action: PayloadAction<Dialog>) { state.dialog = action.payload },
    closeDialog(state) { state.dialog = null },
    storageFailed(state) { state.storageError = true },
  },
})

export const { setTheme, setUser, showDialog, closeDialog } = app.actions
export const store = configureStore({
  reducer: { app: app.reducer, rooms },
  preloadedState: { rooms: saved.rooms },
})

let previous = store.getState()
store.subscribe(() => {
  const current = store.getState()
  const { theme, user } = current.app
  try {
    if (previous.rooms !== current.rooms) localStorage.setItem('santaDemo', JSON.stringify(current.rooms))
    if (previous.app.theme !== theme) localStorage.setItem('santaWorld', theme)
    if (previous.app.user !== user) sessionStorage.setItem('santaUser', JSON.stringify(user))
  } catch {
    if (!current.app.storageError) store.dispatch(app.actions.storageFailed())
  }
  previous = current
})
