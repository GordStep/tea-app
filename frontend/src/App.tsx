import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { rpc } from './api/client'
import AuthProvider from './auth/AuthProvider'
import { useAuth } from './auth/useAuth'
import Sidebar from './components/Sidebar/Sidebar'
import I18nProvider from './i18n/I18nProvider'
import { useI18n } from './i18n/useI18n'
import AuthPage from './pages/Auth/AuthPage'
import Favorites from './pages/Favorites/Favorites'
import Library from './pages/Library/Library'
import Profile from './pages/Profile/Profile'
import type { ThemeMode } from './pages/Profile/Profile'
import TeaDetail from './pages/TeaDetail/TeaDetail'
import TeaEdit from './pages/TeaEdit/TeaEdit'
import type { DirectoryItem, Tea, TeaList, TeaType, Teaware } from './types/tea'

function toggleInList<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item]
}

function TeaApp() {
  const { user } = useAuth()
  const { t, formatError } = useI18n()
  const userId = user?.id ?? null
  const [teas, setTeas] = useState<Tea[]>([])
  const [shops, setShops] = useState<string[]>([])
  const [regions, setRegions] = useState<string[]>([])
  const [selectedTypes, setSelectedTypes] = useState<TeaType[]>([])
  const [selectedVessels, setSelectedVessels] = useState<Teaware[]>([])
  const [theme, setTheme] = useState<ThemeMode>('light')
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null)
  const [error, setError] = useState<unknown | null>(null)

  const loading = userId !== null && loadedUserId !== userId

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const resolved =
        theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = resolved
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  useEffect(() => {
    if (userId === null) return

    let cancelled = false
    Promise.all([
      rpc<TeaList>('tea.list', {}),
      rpc<{ items: DirectoryItem[]; total: number }>('shop.list', {}),
      rpc<{ items: DirectoryItem[]; total: number }>('region.list', {}),
    ])
      .then(([teaList, shopList, regionList]) => {
        if (cancelled) return
        setTeas(teaList.items)
        setShops(shopList.items.map((item) => item.name))
        setRegions(regionList.items.map((item) => item.name))
        setLoadedUserId(userId)
      })
      .catch((loadError) => {
        if (cancelled) return
        setError(loadError)
        setLoadedUserId(userId)
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  const addShop = async (name: string) => {
    try {
      const created = await rpc<DirectoryItem>('shop.add', { name })
      setShops((prev) =>
        prev.some((shop) => shop.toLowerCase() === created.name.toLowerCase())
          ? prev
          : [...prev, created.name],
      )
    } catch (err) {
      setError(err)
    }
  }

  const addRegion = async (name: string) => {
    try {
      const created = await rpc<DirectoryItem>('region.add', { name })
      setRegions((prev) =>
        prev.some((region) => region.toLowerCase() === created.name.toLowerCase())
          ? prev
          : [...prev, created.name],
      )
    } catch (err) {
      setError(err)
    }
  }

  const toggleFavorite = async (id: number) => {
    try {
      const updated = await rpc<Tea>('tea.toggle_favorite', { id })
      setTeas((prev) => prev.map((tea) => (tea.id === id ? updated : tea)))
    } catch (err) {
      setError(err)
    }
  }

  const createTea = async (tea: Tea): Promise<number> => {
    const created = await rpc<Tea>('tea.add', {
      name: tea.name,
      type: tea.type,
      rating: tea.rating,
      teaware: tea.teaware,
      description: tea.description,
      temperature: tea.temperature,
      region: tea.region,
      shop: tea.shop,
      amount: tea.amount,
      favorite: tea.favorite,
    })
    setTeas((prev) => [...prev, created])
    setShops((prev) =>
      prev.some((shop) => shop.toLowerCase() === created.shop.toLowerCase())
        ? prev
        : [...prev, created.shop],
    )
    setRegions((prev) =>
      prev.some((region) => region.toLowerCase() === created.region.toLowerCase())
        ? prev
        : [...prev, created.region],
    )
    return created.id
  }

  const updateTea = async (tea: Tea): Promise<number> => {
    const updated = await rpc<Tea>('tea.edit', {
      id: tea.id,
      name: tea.name,
      type: tea.type,
      rating: tea.rating,
      teaware: tea.teaware,
      description: tea.description,
      temperature: tea.temperature,
      region: tea.region,
      shop: tea.shop,
      amount: tea.amount,
      favorite: tea.favorite,
    })
    setTeas((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
    setShops((prev) =>
      prev.some((shop) => shop.toLowerCase() === updated.shop.toLowerCase())
        ? prev
        : [...prev, updated.shop],
    )
    setRegions((prev) =>
      prev.some((region) => region.toLowerCase() === updated.region.toLowerCase())
        ? prev
        : [...prev, updated.region],
    )
    return updated.id
  }

  const deleteTea = async (id: number) => {
    await rpc<null>('tea.delete', { id })
    setTeas((prev) => prev.filter((tea) => tea.id !== id))
  }

  if (loading) {
    return <div className="app-loading">{t('common.loading')}</div>
  }

  return (
    <div className="app">
      <Sidebar
        teas={teas}
        selectedTypes={selectedTypes}
        onToggleType={(type) => setSelectedTypes((prev) => toggleInList(prev, type))}
        selectedVessels={selectedVessels}
        onToggleVessel={(vessel) => setSelectedVessels((prev) => toggleInList(prev, vessel))}
      />
      <Routes>
        <Route
          path="/"
          element={
            <Library
              teas={teas}
              selectedTypes={selectedTypes}
              selectedVessels={selectedVessels}
              onAddShop={(name) => {
                void addShop(name)
              }}
              onAddRegion={(name) => {
                void addRegion(name)
              }}
              onToggleFavorite={(id) => {
                void toggleFavorite(id)
              }}
            />
          }
        />
        <Route
          path="/favorites"
          element={
            <Favorites
              teas={teas}
              selectedTypes={selectedTypes}
              selectedVessels={selectedVessels}
              onToggleFavorite={(id) => {
                void toggleFavorite(id)
              }}
            />
          }
        />
        <Route path="/tea/new" element={<TeaEdit teas={teas} shops={shops} regions={regions} onSave={createTea} />} />
        <Route
          path="/tea/:id"
          element={
            <TeaDetail
              teas={teas}
              onToggleFavorite={(id) => {
                void toggleFavorite(id)
              }}
              onDelete={deleteTea}
            />
          }
        />
        <Route
          path="/tea/:id/edit"
          element={<TeaEdit teas={teas} shops={shops} regions={regions} onSave={updateTea} />}
        />
        <Route path="/profile" element={<Profile theme={theme} onThemeChange={setTheme} />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/register" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {error !== null && (
        <div className="app-error" role="alert">
          <span>{formatError(error)}</span>
          <button type="button" aria-label={t('common.close')} onClick={() => setError(null)}>
            ×
          </button>
        </div>
      )}
    </div>
  )
}

function AppContent() {
  const { user, initializing } = useAuth()
  const { t } = useI18n()

  if (initializing) {
    return <div className="app-loading">{t('common.loading')}</div>
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return <TeaApp key={user.id} />
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <I18nProvider>
          <AppContent />
        </I18nProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
