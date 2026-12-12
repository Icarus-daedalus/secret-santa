import type { Fields } from './Modal'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { useNavigate } from 'react-router-dom'
import { showDialog, closeDialog } from '../store'
import { createRoom, drawPairs, finishDraw, generateCode, hasAccess, saveSurvey } from '../store/rooms'
import AuthDialog from './AuthDialog'
import Modal from './Modal'

export default function Dialogs() {
  const { dialog, user } = useAppSelector(state => state.app)
  const rooms = useAppSelector(state => state.rooms)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  if (!dialog) return null
  if (dialog.type === 'auth') return <AuthDialog />
  if (!user) return null
  const { key } = user

  function enter(code: string) {
    dispatch(closeDialog())
    navigate('/rooms/' + code)
  }

  function create({ title, price }: Fields) {
    const code = generateCode(rooms)
    dispatch(createRoom({ code, title, price: Number(price), owner: key }))
    enter(code)
  }

  function join(values: Fields) {
    const code = values.code.toUpperCase()
    const room = rooms[code]
    if (!room) return 'Комната не найдена. Проверь код у организатора.'
    if (hasAccess(room, key)) return enter(code)
    if (room.pairs) return 'Жеребьёвка уже прошла. Попроси код новой комнаты.'
    dispatch(showDialog({ type: 'survey', code }))
  }

  if (dialog.type === 'create') {
    return (
      <Modal key="create" title="Новая комната" submitLabel="Создать комнату" onSubmit={create}>
        <label>Название комнаты<input name="title" maxLength={60} required placeholder="Новый год с друзьями" /></label>
        <label>Бюджет на подарок, ₽<input type="number" min="1" max="9999999" name="price" placeholder="1500" required /></label>
        <small>Код комнаты появится автоматически.</small>
      </Modal>
    )
  }

  if (dialog.type === 'join') {
    return (
      <Modal key="join" title="Войти в комнату" submitLabel="Продолжить" onSubmit={join}>
        <label>Код комнаты<input name="code" maxLength={6} required placeholder="SANTA7" /></label>
        <small>Для примера используй код SANTA7.</small>
      </Modal>
    )
  }

  if (!('code' in dialog)) return null
  const { code } = dialog
  const room = rooms[code]
  if (!room || room.pairs) return null
  const me = room.people.find(p => p.key === key)

  function survey({ name, wish }: Fields) {
    if (room.people.some(p => p.key !== key && p.name.toLowerCase() === name.toLowerCase())) {
      return 'Это имя уже занято. Добавь фамилию или инициал.'
    }
    dispatch(saveSurvey({ code, key, name, wish }))
    if (me || room.owner === key) dispatch(closeDialog())
    else enter(code)
  }

  if (dialog.type === 'survey') {
    return (
      <Modal key="survey" title="Моя анкета" submitLabel={me ? 'Сохранить' : 'Участвовать'} onSubmit={survey}>
        <strong>{room.title}</strong> · до {room.price} ₽
        <label>Твоё имя
          <input required maxLength={48} name="name" defaultValue={me?.name ?? user.name} placeholder="Как тебя зовут?" />
        </label>
        <label>О чём ты мечтаешь?
          <textarea required maxLength={800} name="wish" defaultValue={me?.wish}
            placeholder="Что тебе понравится? Чего лучше избегать?" />
        </label>
      </Modal>
    )
  }

  function draw() {
    dispatch(finishDraw({ code, pairs: drawPairs(room.people) }))
    dispatch(closeDialog())
  }

  if (dialog.type === 'draw' && room.owner === key && room.people.length >= 2) {
    return (
      <Modal key="draw" title="Провести жеребьёвку?" submitLabel="Перемешать имена" onSubmit={draw}
        secondary={<button type="button" onClick={() => dispatch(closeDialog())}>Вернуться</button>}>
        <p>
          Участников — {room.people.length}. {me ? 'Ты участвуешь в обмене.' : 'Ты не заполнил анкету и останешься организатором без подарка.'}
          {' '}После распределения добавить участников или изменить анкеты уже не получится.
        </p>
      </Modal>
    )
  }
  return null
}
