import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { showDialog, closeDialog } from '../store'
import AuthDialog from './AuthDialog'
import Modal, { type Fields } from './Modal'

export default function Dialogs() {
  const { dialog, user } = useAppSelector(state => state.app)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [createRoom] = api.useCreateRoomMutation()
  const [joinRoom] = api.useJoinMutation()
  const rooms = api.useRoomsQuery(undefined, { skip: !user || dialog?.type !== 'join' })

  async function create({ title, price }: Fields, signal: AbortSignal) {
    const { room } = await createRoom({ name: title, budget: Number(price) }).unwrap()
    if (signal.aborted) return
    dispatch(closeDialog())
    navigate('/rooms/' + room.id)
  }

  async function join(values: Fields, signal: AbortSignal) {
    const code = values.code.toUpperCase()
    const existing = rooms.data?.rooms.find(r => r.invite_code === code)
    const id = existing?.id ?? (await joinRoom({ code }).unwrap()).participant.id_room
    if (signal.aborted) return
    dispatch(closeDialog())
    navigate('/rooms/' + id)
    if (!existing) dispatch(showDialog({ type: 'survey' }))
  }

  if (!dialog) return null
  if (dialog.type === 'auth') return <AuthDialog />
  if (!user) return null
  if (dialog.type === 'create') return (
    <Modal title="Новая комната" submitLabel="Создать комнату" onSubmit={create}>
      <label>Название комнаты<input name="title" maxLength={60} required placeholder="Новый год с друзьями" /></label>
      <label>Бюджет на подарок, ₽<input type="number" min="0" max="9999999" name="price" placeholder="1500" required /></label>
      <small>Укажи 0, если нет ограничения. Код комнаты появится автоматически.</small>
    </Modal>
  )
  if (dialog.type === 'join') return (
    <Modal title="Войти в комнату" submitLabel="Продолжить" onSubmit={join}>
      <label>Код комнаты<input name="code" minLength={6} maxLength={6} required placeholder="ABC234" /></label>
      <small>Введи шесть символов из приглашения организатора.</small>
    </Modal>
  )
  return null
}
