import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  FolderKanban,
  Globe2,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  Tv2,
  X,
} from 'lucide-react'
import type { Channel, ChannelFormValues, StreamTestResult } from '../types'
import { useAuth } from '../context/AuthContext'
import { useChannels } from '../context/ChannelsContext'
import { useToast } from '../context/ToastContext'
import {
  createCategory,
  createChannel,
  createCountry,
  deleteCategory,
  deleteChannel,
  deleteCountry,
  toggleChannelActive,
  updateCategory,
  updateChannel,
  updateCountry,
} from '../services/channelService'
import { formatStreamHost, isPlaceholderStreamUrl } from '../lib/streamUtils'
import { testHlsStreamUrl } from '../lib/streamTester'
import { NexaLogo } from '../components/common/NexaLogo'
import { ChannelAvatar } from '../components/common/ChannelAvatar'
import { ChannelFormModal } from '../components/admin/ChannelFormModal'
import { TaxonomyManager } from '../components/admin/TaxonomyManager'
import { ConfirmDialog } from '../components/admin/ConfirmDialog'

type AdminTab = 'overview' | 'channels' | 'categories' | 'countries'

const NAV_TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'channels', label: 'Channels', icon: Tv2 },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'countries', label: 'Countries', icon: Globe2 },
]

export function AdminDashboardPage() {
  const { user, signOut } = useAuth()
  const { channels, categories, countries, loading, error, refreshAll } = useChannels()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<AdminTab>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState('All')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'disabled'>('all')

  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create')
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<Channel | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [testingChannelId, setTestingChannelId] = useState<string | null>(null)
  const [streamTestMap, setStreamTestMap] = useState<Record<string, StreamTestResult>>({})

  const handleTestRowStream = async (channel: Channel) => {
    setTestingChannelId(channel.id)
    try {
      const result = await testHlsStreamUrl(channel.stream_url)
      setStreamTestMap((prev) => ({ ...prev, [channel.id]: result }))
      notify(
        `${channel.name}: ${result.label}${result.httpStatus ? ` (HTTP ${result.httpStatus})` : ''}`,
        result.status === 'online' ? 'success' : result.status === 'offline' ? 'error' : 'info'
      )
    } finally {
      setTestingChannelId((current) => (current === channel.id ? null : current))
    }
  }

  const stats = useMemo(() => {
    const total = channels.length
    const active = channels.filter((c) => c.is_active).length
    const liveConfigured = channels.filter((c) => !isPlaceholderStreamUrl(c.stream_url)).length
    return {
      total,
      active,
      disabled: total - active,
      liveConfigured,
      categoriesCount: categories.length,
      countriesCount: countries.length,
    }
  }, [channels, categories.length, countries.length])

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return channels.filter((ch) => {
      if (filterCategory !== 'All' && ch.category !== filterCategory) return false
      if (filterStatus === 'active' && !ch.is_active) return false
      if (filterStatus === 'disabled' && ch.is_active) return false
      if (q) {
        return `${ch.name} ${ch.country} ${ch.category} ${ch.stream_url}`.toLowerCase().includes(q)
      }
      return true
    })
  }, [channels, searchQuery, filterCategory, filterStatus])

  const openCreateModal = () => {
    setModalMode('create')
    setEditingChannel(null)
    setModalOpen(true)
  }

  const openEditModal = (channel: Channel) => {
    setModalMode('edit')
    setEditingChannel(channel)
    setModalOpen(true)
  }

  const handleSaveChannel = async (values: ChannelFormValues) => {
    if (modalMode === 'create') {
      await createChannel(values)
      notify(`Added channel "${values.name}".`, 'success')
    } else if (editingChannel) {
      await updateChannel(editingChannel.id, values)
      setStreamTestMap((prev) => {
        const next = { ...prev }
        delete next[editingChannel.id]
        return next
      })
      notify(`Updated channel "${values.name}".`, 'success')
    }
    await refreshAll()
  }

  const handleToggleActive = async (channel: Channel) => {
    setTogglingId(channel.id)
    try {
      await toggleChannelActive(channel.id, !channel.is_active)
      await refreshAll()
      notify(
        `${channel.name} is now ${!channel.is_active ? 'active' : 'disabled'}.`,
        'info'
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update channel status.', 'error')
    } finally {
      setTogglingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteChannel(deleteTarget.id)
      await refreshAll()
      notify(`Deleted "${deleteTarget.name}".`, 'success')
      setDeleteTarget(null)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete channel.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handleLogout = async () => {
    await signOut()
    notify('Signed out of Admin Console.', 'info')
    navigate('/admin/login', { replace: true })
  }

  const renderChannelTable = () => (
    <div className="glass-panel overflow-hidden rounded-2xl">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search channels..."
              className="glass-input h-9 w-full rounded-xl pr-3 pl-9.5 text-sm"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="glass-input h-9 rounded-xl px-3 text-xs font-medium"
            aria-label="Filter by category"
          >
            <option value="All" className="bg-[#091224]">
              All Categories
            </option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name} className="bg-[#091224]">
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'disabled')}
            className="glass-input h-9 rounded-xl px-3 text-xs font-medium"
            aria-label="Filter by status"
          >
            <option value="all" className="bg-[#091224]">
              All Status
            </option>
            <option value="active" className="bg-[#091224]">
              Active
            </option>
            <option value="disabled" className="bg-[#091224]">
              Disabled
            </option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#1d8eff] px-4 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(29,142,255,0.34)] hover:bg-[#3ea3ff]"
        >
          <Plus className="h-4 w-4" />
          <span>Add Channel</span>
        </button>
      </div>

      {/* Responsive Table */}
      <div className="nexa-scroll overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <th className="px-4 py-3">Channel</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Country</th>
              <th className="px-4 py-3">Stream Source</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filteredChannels.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-400">
                  No channels match your filters.
                </td>
              </tr>
            ) : (
              filteredChannels.map((channel) => {
                const isPlaceholder = isPlaceholderStreamUrl(channel.stream_url)
                return (
                  <tr
                    key={channel.id}
                    className="transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <ChannelAvatar
                          name={channel.name}
                          logoUrl={channel.logo_url}
                          accentColor={channel.accent_color}
                          size="sm"
                          active={channel.is_active}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{channel.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {new Date(channel.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">{channel.category}</td>
                    <td className="px-4 py-3 text-slate-300">{channel.country}</td>
                    <td className="px-4 py-3">
                      {streamTestMap[channel.id] ? (
                        <span
                          title={streamTestMap[channel.id].detail}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
                            streamTestMap[channel.id].status === 'online'
                              ? 'bg-emerald-500/15 text-emerald-200 ring-emerald-400/35'
                              : streamTestMap[channel.id].status === 'offline'
                                ? 'bg-rose-500/15 text-rose-200 ring-rose-400/35'
                                : 'bg-amber-500/15 text-amber-200 ring-amber-400/35'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              streamTestMap[channel.id].status === 'online'
                                ? 'bg-emerald-400'
                                : streamTestMap[channel.id].status === 'offline'
                                  ? 'bg-rose-400'
                                  : 'bg-amber-400'
                            }`}
                          />
                          {streamTestMap[channel.id].label}
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ${
                            isPlaceholder
                              ? 'bg-slate-800/70 text-slate-300 ring-slate-600/40'
                              : 'bg-[#1d8eff]/15 text-[#7cc4ff] ring-[#3ea3ff]/30'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isPlaceholder ? 'bg-slate-400' : 'bg-[#3ea3ff]'
                            }`}
                          />
                          {formatStreamHost(channel.stream_url)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={channel.is_active}
                        disabled={togglingId === channel.id}
                        onClick={() => void handleToggleActive(channel)}
                        aria-label={`Toggle ${channel.name} active state`}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                          channel.is_active ? 'bg-[#1d8eff]' : 'bg-slate-700'
                        }`}
                      >
                        <span
                          className={`h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                            channel.is_active ? 'translate-x-5.5' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleTestRowStream(channel)}
                          disabled={testingChannelId === channel.id}
                          title={`Test ${channel.name} stream URL`}
                          className="rounded-lg p-2 text-[#63bcff] hover:bg-[#1d8eff]/15 hover:text-white disabled:opacity-50"
                          aria-label={`Test stream for ${channel.name}`}
                        >
                          {testingChannelId === channel.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Activity className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(channel)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white"
                          aria-label={`Edit ${channel.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(channel)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                          aria-label={`Delete ${channel.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <div className="nexa-canvas-bg flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#050b16]/90 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center border-b border-white/[0.07] px-5">
          <Link to="/" className="focus:outline-none">
            <NexaLogo subtitle="Admin Console" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Admin sidebar navigation">
          {NAV_TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                  active
                    ? 'bg-[#1d8eff]/18 text-white ring-1 ring-[#3ea3ff]/40'
                    : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#58b8ff]' : ''}`} />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        <div className="space-y-2 border-t border-white/[0.08] p-3">
          <div className="rounded-xl bg-white/[0.03] px-3.5 py-2.5">
            <p className="truncate text-xs font-medium text-white">{user?.email ?? 'Admin'}</p>
            <p className="mt-0.5 text-[10px] font-semibold tracking-wider text-[#58b8ff] uppercase">
              Role: Administrator
            </p>
          </div>
          <Link
            to="/"
            className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white"
          >
            <span>View Customer Site</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-[#060d1b] ring-1 ring-white/10">
            <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
              <NexaLogo subtitle="Admin Console" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close sidebar"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id)
                    setSidebarOpen(false)
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                    activeTab === id
                      ? 'bg-[#1d8eff]/18 text-white ring-1 ring-[#3ea3ff]/40'
                      : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
            <div className="space-y-2 border-t border-white/[0.08] p-3">
              <Link
                to="/"
                className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06]"
              >
                <span>View Customer Site</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#040812]/82 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl bg-white/[0.05] p-2 text-slate-200 ring-1 ring-white/10 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-white capitalize">
                {activeTab === 'overview' ? 'Dashboard Overview' : activeTab}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d8eff] px-4 py-1.5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(29,142,255,0.34)] hover:bg-[#3ea3ff]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add Channel</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-white/10 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          {error && (
            <div
              role="alert"
              className="glass-panel flex flex-col gap-3 rounded-2xl border border-rose-500/35 bg-rose-950/35 px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
                <div>
                  <p className="font-semibold text-white">Database Connection Error</p>
                  <p className="mt-0.5 text-xs text-rose-200/90">
                    Failed to load live data from Supabase: {error}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refreshAll()}
                disabled={loading}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-rose-500/20 px-4 py-1.5 text-xs font-semibold text-rose-100 ring-1 ring-rose-400/40 hover:bg-rose-500/30 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Retry</span>
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {[
                  {
                    label: 'Total Channels',
                    value: stats.total,
                    icon: Tv2,
                    detail: `${stats.disabled} disabled`,
                  },
                  {
                    label: 'Active Channels',
                    value: stats.active,
                    icon: Activity,
                    detail: 'Visible to viewers',
                  },
                  {
                    label: 'Live Feeds Ready',
                    value: stats.liveConfigured,
                    icon: Radio,
                    detail: `${stats.total - stats.liveConfigured} on standby`,
                  },
                  {
                    label: 'Countries',
                    value: stats.countriesCount,
                    icon: Globe2,
                    detail: `${stats.categoriesCount} categories`,
                  },
                ].map(({ label, value, icon: Icon, detail }) => (
                  <div key={label} className="glass-panel rounded-2xl p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-400">{label}</span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1d8eff]/15 text-[#63bcff] ring-1 ring-[#3ea3ff]/25">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 font-display text-3xl font-bold text-white tabular-nums">
                      {value}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">{detail}</p>
                  </div>
                ))}
              </div>

              {renderChannelTable()}
            </>
          )}

          {activeTab === 'channels' && renderChannelTable()}

          {activeTab === 'categories' && (
            <TaxonomyManager
              type="categories"
              categories={categories}
              onAddCategory={async (name) => {
                await createCategory(name)
                await refreshAll()
                notify(`Category "${name}" added.`, 'success')
              }}
              onUpdateCategory={async (id, name) => {
                await updateCategory(id, name)
                await refreshAll()
                notify(`Category updated to "${name}".`, 'success')
              }}
              onDeleteCategory={async (id) => {
                await deleteCategory(id)
                await refreshAll()
                notify('Category deleted.', 'info')
              }}
            />
          )}

          {activeTab === 'countries' && (
            <TaxonomyManager
              type="countries"
              countries={countries}
              onAddCountry={async (name, code) => {
                await createCountry(name, code)
                await refreshAll()
                notify(`Country "${name}" added.`, 'success')
              }}
              onUpdateCountry={async (id, name, code) => {
                await updateCountry(id, name, code)
                await refreshAll()
                notify(`Country updated to "${name}".`, 'success')
              }}
              onDeleteCountry={async (id) => {
                await deleteCountry(id)
                await refreshAll()
                notify('Country deleted.', 'info')
              }}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Channel Modal */}
      <ChannelFormModal
        open={modalOpen}
        mode={modalMode}
        initialChannel={editingChannel}
        categories={categories}
        countries={countries}
        onSubmit={handleSaveChannel}
        onClose={() => setModalOpen(false)}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? 'Channel'}?`}
        description="This will permanently remove the channel from the database and immediately hide it from all viewers on NEXA TV."
        confirmLabel="Delete Channel"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
