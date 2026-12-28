import { useState } from 'react'
import { Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { CategoryItem, CountryItem } from '../../types'

interface TaxonomyManagerProps {
  type: 'categories' | 'countries'
  categories?: CategoryItem[]
  countries?: CountryItem[]
  onAddCategory?: (name: string) => Promise<void>
  onUpdateCategory?: (id: string, name: string) => Promise<void>
  onDeleteCategory?: (id: string) => Promise<void>
  onAddCountry?: (name: string, code: string) => Promise<void>
  onUpdateCountry?: (id: string, name: string, code: string) => Promise<void>
  onDeleteCountry?: (id: string) => Promise<void>
}

export function TaxonomyManager({
  type,
  categories = [],
  countries = [],
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddCountry,
  onUpdateCountry,
  onDeleteCountry,
}: TaxonomyManagerProps) {
  const [newName, setNewName] = useState('')
  const [newCode, setNewCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editCode, setEditCode] = useState('')

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (type === 'categories' && onAddCategory) {
        await onAddCategory(newName)
        setNewName('')
      } else if (type === 'countries' && onAddCountry) {
        await onAddCountry(newName, newCode)
        setNewName('')
        setNewCode('')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add item.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSaveEdit = async (id: string) => {
    setError(null)
    setSubmitting(true)
    try {
      if (type === 'categories' && onUpdateCategory) {
        await onUpdateCategory(id, editName)
      } else if (type === 'countries' && onUpdateCountry) {
        await onUpdateCountry(id, editName, editCode)
      }
      setEditingId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update item.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    setError(null)
    setSubmitting(true)
    try {
      if (type === 'categories' && onDeleteCategory) {
        await onDeleteCategory(id)
      } else if (type === 'countries' && onDeleteCountry) {
        await onDeleteCountry(id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete item.')
    } finally {
      setSubmitting(false)
    }
  }

  const heading = type === 'categories' ? 'Manage Categories' : 'Manage Countries'
  const subtitle =
    type === 'categories'
      ? 'Organize channels into groups shown in filters across the customer website.'
      : 'Configure broadcast countries and ISO codes for regional filtering.'

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-white">{heading}</h2>
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>

        <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={type === 'categories' ? 'e.g. Sports or News' : 'e.g. India'}
            className="glass-input h-10 flex-1 rounded-xl px-3.5 text-sm"
            required
          />
          {type === 'countries' && (
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. IN)"
              maxLength={4}
              className="glass-input h-10 w-full rounded-xl px-3.5 text-sm uppercase sm:w-32"
              required
            />
          )}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1d8eff] px-5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(29,142,255,0.35)] hover:bg-[#3ea3ff] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>Add {type === 'categories' ? 'Category' : 'Country'}</span>
          </button>
        </form>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      <div className="glass-panel overflow-hidden rounded-2xl">
        <ul className="divide-y divide-white/[0.06]">
          {type === 'categories'
            ? categories.map((item) => {
                const isEditing = editingId === item.id
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="glass-input h-9 flex-1 rounded-lg px-3 text-sm"
                        autoFocus
                      />
                    ) : (
                      <div>
                        <p className="text-sm font-semibold text-white">{item.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">/{item.slug}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(item.id)}
                            disabled={submitting}
                            className="rounded-lg bg-[#1d8eff]/20 p-2 text-[#63bcff] hover:bg-[#1d8eff]/30"
                            aria-label="Save category"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg bg-white/[0.06] p-2 text-slate-300 hover:bg-white/10"
                            aria-label="Cancel edit"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id)
                              setEditName(item.name)
                            }}
                            className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            disabled={submitting}
                            className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })
            : countries.map((item) => {
                const isEditing = editingId === item.id
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                    {isEditing ? (
                      <div className="flex flex-1 gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="glass-input h-9 flex-1 rounded-lg px-3 text-sm"
                          autoFocus
                        />
                        <input
                          type="text"
                          value={editCode}
                          onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                          maxLength={4}
                          className="glass-input h-9 w-20 rounded-lg px-2.5 text-center text-sm uppercase"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-10 items-center justify-center rounded-lg bg-[#1d8eff]/15 font-mono text-xs font-bold text-[#63bcff] ring-1 ring-[#3ea3ff]/30">
                          {item.code}
                        </span>
                        <p className="text-sm font-semibold text-white">{item.name}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(item.id)}
                            disabled={submitting}
                            className="rounded-lg bg-[#1d8eff]/20 p-2 text-[#63bcff] hover:bg-[#1d8eff]/30"
                            aria-label="Save country"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg bg-white/[0.06] p-2 text-slate-300 hover:bg-white/10"
                            aria-label="Cancel edit"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id)
                              setEditName(item.name)
                              setEditCode(item.code)
                            }}
                            className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            disabled={submitting}
                            className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                            aria-label={`Delete ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
        </ul>
      </div>
    </div>
  )
}
