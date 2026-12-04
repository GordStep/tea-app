import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Sidebar from './components/Sidebar/Sidebar'
import Favorites from './pages/Favorites/Favorites'
import Library from './pages/Library/Library'
import Profile from './pages/Profile/Profile'
import type { ThemeMode } from './pages/Profile/Profile'
import TeaDetail from './pages/TeaDetail/TeaDetail'
import TeaEdit from './pages/TeaEdit/TeaEdit'
import { teas as initialTeas } from './data/teas'
import type { Tea, TeaType, Teaware } from './types/tea'

function toggleInList<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item]
}

function App() {
  const [teas, setTeas] = useState<Tea[]>(initialTeas)
  const [shops, setShops] = useState<string[]>(() =>
    Array.from(new Set(initialTeas.map((tea) => tea.shop))),
  )
  const [regions, setRegions] = useState<string[]>(() =>
    Array.from(new Set(initialTeas.map((tea) => tea.region))),
  )
  const [selectedTypes, setSelectedTypes] = useState<TeaType[]>([])
  const [selectedVessels, setSelectedVessels] = useState<Teaware[]>([])
  const [theme, setTheme] = useState<ThemeMode>('light')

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

  const toggleFavorite = (id: number) => {
    setTeas((prev) =>
      prev.map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t)),
    )
  }

  const createTea = (tea: Tea) => {
    const id = Math.max(0, ...teas.map((item) => item.id)) + 1
    setTeas((prev) => [...prev, { ...tea, id }])
    return id
  }

  const updateTea = (updatedTea: Tea) => {
    setTeas((prev) =>
      prev.map((tea) => (tea.id === updatedTea.id ? updatedTea : tea)),
    )
    return updatedTea.id
  }

  const addShop = (name: string) => {
    setShops((prev) =>
      prev.some((shop) => shop.toLowerCase() === name.toLowerCase())
        ? prev
        : [...prev, name],
    )
  }

  const addRegion = (name: string) => {
    setRegions((prev) =>
      prev.some((region) => region.toLowerCase() === name.toLowerCase())
        ? prev
        : [...prev, name],
    )
  }

  const deleteTea = (id: number) => {
    setTeas((prev) => prev.filter((tea) => tea.id !== id))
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
