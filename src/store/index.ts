import type { PayloadAction } from '@reduxjs/toolkit'
import type { User, Dialog } from '../types'
import { configureStore, createSlice } from '@reduxjs/toolkit'
import { api, endSession, type Session } from '../api'

export const landscapes = {
  dusk: 'Закат в Альпах',
  day: 'Зимняя деревня',
  night: 'Северное сияние',
}

export type Theme = keyof typeof landscapes
interface AppState {
  token: string | null
  user: User | null
  theme: Theme
  dialog: Dialog | null
  storageError: boolean
}

const initialState: AppState = {
  user: null, token: null, theme: 'day', dialog: null, storageError: false,
}
try {
  const theme = localStorage.getItem('santaWorld')
  if (theme === 'night' || theme === 'dusk') initialState.theme = theme
  initialState.token = sessionStorage.getItem('santaToken')
} catch {
  initialState.storageError = true
}

const app = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setTheme(state, action: PayloadAction<Theme>) { state.theme = action.payload },
    signedIn(state, { payload }: PayloadAction<Session>) {
      state.user = payload.user
      state.token = payload.token
    },
    showDialog(state, action: PayloadAction<Dialog>) { state.dialog = action.payload },
    closeDialog(state) { state.dialog = null },
    storageFailed(state) { state.storageError = true },
  },
  extraReducers: builder => {
    builder.addCase(endSession, state => {
      state.user = null
      state.token = null
      state.dialog = null
    })
    builder.addMatcher(api.endpoints.me.matchFulfilled, (state, action) => {
      if (state.token) state.user = action.payload.user
    })
  },
})

export const { setTheme, signedIn, showDialog, closeDialog } = app.actions
export const store = configureStore({
  reducer: { app: app.reducer, [api.reducerPath]: api.reducer },
  middleware: getDefault => getDefault().concat(api.middleware),
  devTools: false,
})

let previous = store.getState().app
store.subscribe(() => {
  const current = store.getState().app
  const old = previous
  previous = current
  if (old.token && !current.token) store.dispatch(api.util.resetApiState())
  try {
    if (old.theme !== current.theme) localStorage.setItem('santaWorld', current.theme)
    if (old.token !== current.token) {
      if (current.token) sessionStorage.setItem('santaToken', current.token)
      else sessionStorage.removeItem('santaToken')
    }
  } catch {
    if (!current.storageError) store.dispatch(app.actions.storageFailed())
  }
})
