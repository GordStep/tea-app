import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Check, ChevronDown, Coffee, Heart, Leaf, Settings } from 'lucide-react';
import type { Tea, TeaType, Teaware } from '../../types/tea';
import {
  teaTypeLabels,
  teaTypeOrder,
  teawareLabels,
  teawareOrder,
} from '../../types/tea';
import './Sidebar.css';

interface SidebarProps {
  teas: Tea[];
  selectedTypes: TeaType[];
  onToggleType: (type: TeaType) => void;
  selectedVessels: Teaware[];
  onToggleVessel: (vessel: Teaware) => void;
}

interface FilterRowProps {
  label: string;
  count: number;
  checked: boolean;
  onToggle: () => void;
}

function FilterRow({ label, count, checked, onToggle }: FilterRowProps) {
  return (
    <button
      type="button"
      className={`sidebar-filter-row${checked ? ' is-checked' : ''}`}
      onClick={onToggle}
      aria-pressed={checked}
    >
      <span className="sidebar-filter-left">
        <span className={`sidebar-checkbox${checked ? ' is-checked' : ''}`}>
          {checked && <Check size={10} strokeWidth={3} />}
        </span>
        <span className="sidebar-filter-label">{label}</span>
      </span>
      <span className="sidebar-filter-count">{count}</span>
    </button>
  );
}

export default function Sidebar({
  teas,
  selectedTypes,
  onToggleType,
  selectedVessels,
  onToggleVessel,
}: SidebarProps) {
  const allTypesSelected = selectedTypes.length === 0;
  const [filtersOpen, setFiltersOpen] = useState(false);

  const typeCount = (type: TeaType) => teas.filter((t) => t.type === type).length;
  const vesselCount = (vessel: Teaware) =>
    teas.filter((t) => t.teaware === vessel).length;

  return (
    <aside className="sidebar">
      <NavLink to="/" className="sidebar-logo">
        <Coffee size={20} className="sidebar-logo-icon" />
        <span className="sidebar-logo-text">Tea App</span>
      </NavLink>

      <nav className="sidebar-nav">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `sidebar-nav-item${isActive ? ' is-active' : ''}`
          }
        >
          <Leaf size={15} className="sidebar-nav-icon" />
          <span>Чаи</span>
        </NavLink>
        <NavLink
          to="/favorites"
          className={({ isActive }) =>
            `sidebar-nav-item${isActive ? ' is-active' : ''}`
          }
        >
          <Heart size={15} className="sidebar-nav-icon" />
          <span>Избранное</span>
        </NavLink>
      </nav>

      <div className="sidebar-divider" />

      <button
        type="button"
        className={`sidebar-filter-toggle${filtersOpen ? ' is-open' : ''}`}
        aria-expanded={filtersOpen}
        onClick={() => setFiltersOpen((open) => !open)}
      >
        <span>Фильтры</span>
        <ChevronDown size={14} className="sidebar-filter-icon" />
      </button>

      <div className={`sidebar-filters${filtersOpen ? ' is-open' : ''}`}>
        <p className="sidebar-caption">Тип чая</p>
        <FilterRow
          label="Все типы"
          count={teas.length}
          checked={allTypesSelected}
          onToggle={() => {
            if (!allTypesSelected) {
              selectedTypes.forEach((t) => onToggleType(t));
            }
          }}
        />
        {teaTypeOrder.map((type) => (
          <FilterRow
            key={type}
            label={teaTypeLabels[type]}
            count={typeCount(type)}
            checked={selectedTypes.includes(type)}
            onToggle={() => onToggleType(type)}
          />
        ))}

        <div className="sidebar-divider" />

        <p className="sidebar-caption">Посуда</p>
        {teawareOrder.map((vessel) => (
          <FilterRow
            key={vessel}
            label={teawareLabels[vessel]}
            count={vesselCount(vessel)}
            checked={selectedVessels.includes(vessel)}
            onToggle={() => onToggleVessel(vessel)}
          />
        ))}
      </div>

      <NavLink
        to="/profile"
        className={({ isActive }) =>
          `sidebar-nav-item sidebar-settings${isActive ? ' is-active' : ''}`
        }
      >
        <Settings size={15} className="sidebar-nav-icon" />
        <span>Настройки</span>
      </NavLink>
    </aside>
  );
}
