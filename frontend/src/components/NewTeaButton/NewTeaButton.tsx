import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronUp, MapPin, Store } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import './NewTeaButton.css';

type EntityType = 'shop' | 'region';

interface NewTeaButtonProps {
  onAddShop: (name: string) => void;
  onAddRegion: (name: string) => void;
}

export default function NewTeaButton({ onAddShop, onAddRegion }: NewTeaButtonProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [entityType, setEntityType] = useState<EntityType | null>(null);
  const [name, setName] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLFormElement>(null);
  const dialogWasOpen = useRef(false);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  useEffect(() => {
    if (entityType) {
      dialogWasOpen.current = true;
      return;
    }
    if (dialogWasOpen.current) {
      dialogWasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [entityType]);

  useEffect(() => {
    if (!entityType) return;
    const dialog = dialogRef.current;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setEntityType(null);
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [entityType]);

  const openDialog = (type: EntityType) => {
    setName('');
    setEntityType(type);
    setMenuOpen(false);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || !entityType) return;
    if (entityType === 'shop') {
      onAddShop(trimmedName);
    } else {
      onAddRegion(trimmedName);
    }
    setEntityType(null);
  };

  return (
    <>
      <div className="new-tea-control" ref={menuRef}>
        <div className="new-tea-button">
          <button
            type="button"
            className="new-tea-main"
            onClick={() => navigate('/tea/new')}
          >
            {t('newTea.button')}
          </button>
          <span className="new-tea-divider" />
          <button
            ref={triggerRef}
            type="button"
            className="new-tea-caret"
            aria-label={t('newTea.moreOptions')}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <ChevronUp size={12} />
          </button>
        </div>

        {menuOpen && (
          <div className="new-tea-menu" role="menu">
            <button
              type="button"
              className="new-tea-menu-item"
              role="menuitem"
              onClick={() => openDialog('shop')}
            >
              <Store size={13} />
              <span>{t('newTea.newShop')}</span>
            </button>
            <button
              type="button"
              className="new-tea-menu-item"
              role="menuitem"
              onClick={() => openDialog('region')}
            >
              <MapPin size={13} />
              <span>{t('newTea.newRegion')}</span>
            </button>
          </div>
        )}
      </div>

      {entityType && (
        <div
          className="entity-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEntityType(null);
          }}
        >
          <form
            ref={dialogRef}
            className="entity-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="entity-dialog-title"
            onSubmit={handleSubmit}
          >
            <h2 id="entity-dialog-title">
              {entityType === 'shop' ? t('newTea.newShop') : t('newTea.newRegion')}
            </h2>
            <label className="entity-dialog-field">
              <span>{t('newTea.name')}</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoFocus
                required
              />
            </label>
            <div className="entity-dialog-actions">
              <button
                type="button"
                className="entity-dialog-button"
                onClick={() => setEntityType(null)}
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="entity-dialog-button entity-dialog-save"
                disabled={!name.trim()}
              >
                {t('common.save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
