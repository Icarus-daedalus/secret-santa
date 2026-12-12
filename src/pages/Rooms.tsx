import { Link, useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { ArrowRight, DoorOpen, Plus } from 'lucide-react'
import { showDialog } from '../store'
import { api, errorText } from '../api'
import { budgetLabel } from '../types'

export default function Rooms() {
  const { state } = useLocation()
  const user = useAppSelector(state => state.app.user)
  const { data, isLoading, error, refetch } = api.useRoomsQuery(undefined, { pollingInterval: 10000 })
  const dispatch = useAppDispatch()
  if (!user) return null
  const list = data?.rooms ?? []

  return (
    <>
      <small>Логин · {user.login}</small>
      <h2>Мои комнаты</h2>
      {state?.unavailable && <p role="alert">Комната недоступна. Уточни код у организатора.</p>}
      <p>Организуй обмен подарками или присоединяйся по коду.</p>
      <div className="row">
        <button className="red" onClick={() => dispatch(showDialog({ type: 'create' }))}>
          <Plus />Создать комнату
        </button>
        <button className="outline" onClick={() => dispatch(showDialog({ type: 'join' }))}>
          <DoorOpen />Войти в комнату
        </button>
      </div>
      <div className="rooms">
        {isLoading && <p>Загружаем комнаты…</p>}
        {error && <div role="alert">{errorText(error)}<button onClick={refetch}>Повторить</button></div>}
        {list.map(room => (
          <Link className="room button" key={room.id} to={room.id}>
            <span>
              {room.name}
              <small>
                {room.drawn ? 'Жеребьёвка прошла' : 'Сбор участников'} · {budgetLabel(room.budget)} · {room.id_user_main === user.id ? 'Организатор' : 'Участник'}
              </small>
            </span>
            <ArrowRight />
          </Link>
        ))}
        {data && !list.length && (
          <div className="panel">
            Здесь появятся твои комнаты. Создай первую игру или попроси код у организатора.
          </div>
        )}
      </div>
    </>
  )
}
