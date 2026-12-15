import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Sidebar from './components/Sidebar/Sidebar'
import Favorites from './pages/Favorites/Favorites'
import Library from './pages/Library/Library'
import Profile from './pages/Profile/Profile'
import type { ThemeMode } from './pages/Profile/Profile'
import TeaDetail from './pages/TeaDetail/TeaDetail'
import TeaEdit from './pages/TeaEdit/TeaEdit'
import {
  createTea as apiCreateTea,
  deleteTea as apiDeleteTea,
  listTeas,
  updateTea as apiUpdateTea,
} from './api/tea'
import type { Tea, TeaType, Teaware } from './types/tea'

function toggleInList<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((t) => t !== item) : [...list, item]
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Неизвестная ошибка.'
}

function App() {
  const [teas, setTeas] = useState<Tea[]>([])
  const [customShops, setCustomShops] = useState<string[]>([])
  const [customRegions, setCustomRegions] = useState<string[]>([])
  const [selectedTypes, setSelectedTypes] = useState<TeaType[]>([])
  const [selectedVessels, setSelectedVessels] = useState<Teaware[]>([])
  const [theme, setTheme] = useState<ThemeMode>('light')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')

  const shops = useMemo(
    () => Array.from(new Set([...teas.map((tea) => tea.shop), ...customShops])),
    [teas, customShops],
  )
  const regions = useMemo(
    () => Array.from(new Set([...teas.map((tea) => tea.region), ...customRegions])),
    [teas, customRegions],
  )

  const loadTeas = async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      setTeas(await listTeas())
    } catch (error) {
      setLoadError(errorMessage(error))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let ignore = false
    listTeas()
      .then((items) => {
        if (!ignore) setTeas(items)
      })
      .catch((error: unknown) => {
        if (!ignore) setLoadError(errorMessage(error))
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = resolved
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])

  const toggleFavorite = async (id: number) => {
    const tea = teas.find((item) => item.id === id)
    if (!tea) return

    setActionError('')
    try {
      const updated = await apiUpdateTea({ ...tea, favorite: !tea.favorite })
      setTeas((current) => current.map((item) => (item.id === id ? updated : item)))
    } catch (error) {
      setActionError(errorMessage(error))
    }
  }

  const createTea = async (tea: Tea) => {
    const created = await apiCreateTea(tea)
    setTeas((current) => [...current, created])
    return created.id
  }

  const updateTea = async (tea: Tea) => {
    const updated = await apiUpdateTea(tea)
    setTeas((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    return updated.id
  }

  const addShop = (name: string) => {
    setCustomShops((current) =>
      current.some((shop) => shop.toLowerCase() === name.toLowerCase())
        ? current
        : [...current, name],
    )
  }

  const addRegion = (name: string) => {
    setCustomRegions((current) =>
      current.some((region) => region.toLowerCase() === name.toLowerCase())
        ? current
        : [...current, name],
    )
  }

  const deleteTea = async (id: number) => {
    await apiDeleteTea(id)
    setTeas((current) => current.filter((tea) => tea.id !== id))
  }

  if (isLoading) {
    return <div className="app-status">Загрузка библиотеки чая…</div>
  }

  if (loadError) {
    return (
      <div className="app-status" role="alert">
        <p>{loadError}</p>
        <button type="button" className="app-status-retry" onClick={() => void loadTeas()}>
          Повторить
        </button>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <div className="app">
        <Sidebar
          teas={teas}
          selectedTypes={selectedTypes}
          onToggleType={(t) => setSelectedTypes((prev) => toggleInList(prev, t))}
          selectedVessels={selectedVessels}
          onToggleVessel={(v) =>
            setSelectedVessels((prev) => toggleInList(prev, v))
          }
        />
        {actionError && (
          <div className="app-action-error" role="alert">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError('')} aria-label="Закрыть ошибку">
              ×
            </button>
          </div>
        )}
        <Routes>
          <Route
            path="/"
            element={
              <Library
                teas={teas}
                selectedTypes={selectedTypes}
                selectedVessels={selectedVessels}
                onAddShop={addShop}
                onAddRegion={addRegion}
                onToggleFavorite={toggleFavorite}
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
                onToggleFavorite={toggleFavorite}
              />
            }
          />
          <Route
            path="/tea/new"
            element={
              <TeaEdit
                teas={teas}
                shops={shops}
                regions={regions}
                onSave={createTea}
              />
            }
          />
          <Route
            path="/tea/:id"
            element={
              <TeaDetail
                teas={teas}
                onToggleFavorite={toggleFavorite}
                onDelete={deleteTea}
              />
            }
          />
          <Route
            path="/tea/:id/edit"
            element={
              <TeaEdit
                teas={teas}
                shops={shops}
                regions={regions}
                onSave={updateTea}
              />
            }
          />
          <Route
            path="/profile"
            element={<Profile theme={theme} onThemeChange={setTheme} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App
