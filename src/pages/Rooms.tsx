import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { ArrowRight, DoorOpen, Plus } from 'lucide-react'
import { showDialog } from '../store'
import { hasAccess } from '../store/rooms'

export default function Rooms() {
  const user = useAppSelector(state => state.app.user)
  const rooms = useAppSelector(state => state.rooms)
  const dispatch = useAppDispatch()
  if (!user) return null
  const list = Object.entries(rooms).filter(([, room]) => hasAccess(room, user.key))

  return (
    <>
      <small>Логин · {user.name}</small>
      <h2>Мои комнаты</h2>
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
        {list.map(([code, room]) => (
          <Link className="room button" key={code} to={code}>
            <span>
              {room.title}
              <small>
                {room.pairs ? 'Жеребьёвка прошла' : 'Сбор участников'} · до {room.price} ₽ · {room.owner === user.key ? 'Организатор' : 'Участник'}
              </small>
            </span>
            <ArrowRight />
          </Link>
        ))}
        {!list.length && (
          <div className="panel">
            Здесь появятся твои комнаты. Для знакомства с игрой войди по коду <strong>SANTA7</strong>.
          </div>
        )}
      </div>
    </>
  )
}
