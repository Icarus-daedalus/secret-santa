import { createAction } from '@reduxjs/toolkit'
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { Participant, Room, Survey, User } from './types'

type Credentials = { login: string; password: string }
export type Session = { token: string; user: User; expires_at: string }
export const endSession = createAction('session/end')

export function errorText(error: unknown): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const data = error.data
    if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
      return data.error
    }
  }
  return 'Сервер недоступен. Проверь запуск Go и повтори попытку.'
}

const request = fetchBaseQuery({ baseUrl: '/api/', timeout: 15000 })
const tokenOf = (state: unknown) => (state as { app: { token: string | null } }).app.token
const roomPath = (id: string) => 'rooms/' + encodeURIComponent(id)

export const api = createApi({
  baseQuery: async (args, context, options) => {
    const token = tokenOf(context.getState())
    const query = typeof args === 'string' ? { url: args } : args
    const result = await request({
      ...query, headers: token ? { Authorization: 'Bearer ' + token } : {},
    }, context, options)
    if (result.error?.status === 401 && token && token === tokenOf(context.getState())) {
      context.dispatch(endSession())
    }
    return result
  },
  tagTypes: ['List', 'Rooms', 'Members', 'Survey'],
  refetchOnMountOrArgChange: true,
  endpoints: build => ({
    register: build.mutation<{ user: User }, Credentials>({
      query: body => ({ url: 'register', method: 'POST', body }),
    }),
    login: build.mutation<Session, Credentials>({
      query: body => ({ url: 'login', method: 'POST', body }),
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: 'logout', method: 'POST' }),
    }),
    me: build.query<{ user: User }, void>({ query: () => 'me' }),
    rooms: build.query<{ rooms: Room[] }, void>({
      query: () => 'rooms', providesTags: ['List'],
    }),
    room: build.query<{ room: Room }, string>({
      query: roomPath, providesTags: ['Rooms'],
    }),
    createRoom: build.mutation<{ room: Room }, Pick<Room, 'name' | 'budget'>>({
      query: body => ({ url: 'rooms', method: 'POST', body }),
      invalidatesTags: ['List'],
    }),
    join: build.mutation<{ participant: { id_room: string } }, { code: string } | { id: string }>({
      query: arg => 'code' in arg
        ? { url: 'rooms/join', method: 'POST', body: { invite_code: arg.code } }
        : { url: roomPath(arg.id) + '/join', method: 'POST' },
      invalidatesTags: ['List', 'Members', 'Survey'],
    }),
    members: build.query<{ participants: Participant[] }, string>({
      query: id => roomPath(id) + '/participants', providesTags: ['Members'],
    }),
    leave: build.mutation<void, string>({
      query: id => ({ url: roomPath(id) + '/leave', method: 'DELETE' }),
      invalidatesTags: ['List'],
    }),
    remove: build.mutation<void, { id: string; user: string }>({
      query: ({ id, user }) => ({ url: roomPath(id) + '/participants/' + encodeURIComponent(user), method: 'DELETE' }),
      invalidatesTags: ['Members'],
    }),
    survey: build.query<{ ancet: Survey | null }, string>({
      query: id => roomPath(id) + '/ancet', providesTags: ['Survey'],
    }),
    saveSurvey: build.mutation<{ ancet: Survey }, { id: string; body: Survey }>({
      query: ({ id, body }) => ({ url: roomPath(id) + '/ancet', method: 'PUT', body }),
      invalidatesTags: ['Members', 'Survey'],
    }),
    draw: build.mutation<{ drawn: boolean }, string>({
      query: id => ({ url: roomPath(id) + '/draw', method: 'POST' }),
      invalidatesTags: ['List', 'Rooms', 'Members'],
    }),
    recipient: build.query<{ recipient: Survey }, string>({
      query: id => roomPath(id) + '/recipient', keepUnusedDataFor: 0,
    }),
  }),
})
