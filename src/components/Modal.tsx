import type { ReactNode, FormEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useAppDispatch } from '../store/hooks'
import { errorText } from '../api'
import { X } from 'lucide-react'
import { closeDialog } from '../store'

export type Fields = Record<string, string>
type SubmitResult = string | void
interface ModalProps {
  title: string
  children: ReactNode
  submitLabel: string
  onSubmit: (values: Fields, signal: AbortSignal) => SubmitResult | Promise<SubmitResult>
  secondary?: ReactNode
  pendingLabel?: string
}

export default function Modal({ title, children, submitLabel, onSubmit, secondary, pendingLabel }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController>(null)
  const dispatch = useAppDispatch()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    node.showModal()
    node.querySelector<HTMLElement>('input, textarea, .red')?.focus()
    return () => {
      request.current?.abort()
      node.close()
    }
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const values: Fields = {}
    for (const [field, value] of new FormData(event.currentTarget)) {
      if (typeof value !== 'string') continue
      values[field] = field === 'password' ? value : value.trim()
      if (!values[field]) {
        setError('Заполни поле, используя не только пробелы.')
        return
      }
    }
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    try {
      const problem = await onSubmit(values, controller.signal)
      if (problem) setError(problem)
    } catch (error) {
      setError(errorText(error))
    } finally {
      setBusy(false)
    }
  }

  const close = () => dispatch(closeDialog())
  return (
    <dialog ref={dialog} aria-labelledby="heading" onCancel={event => busy ? event.preventDefault() : close()}>
      <button className="close" disabled={busy} aria-label="Закрыть" onClick={close}><X /></button>
      <h3 id="heading">{title}</h3>
      <form onSubmit={submit}>
        {children}
        <div role="alert" className="error">{error}</div>
        <button className="red" disabled={busy}>{busy && pendingLabel ? pendingLabel : submitLabel}</button>
        {!busy && secondary}
      </form>
    </dialog>
  )
}
