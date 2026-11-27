import { useEffect, useState } from 'react';
import './v2.css';
import { DEFAULT_WIDGETS, PAGE_DEFINITIONS } from './config/workspace';
import WidgetShell from './components/WidgetShell';
import WidgetGrid from './components/WidgetGrid';
import Button from './components/ui/Button';
import Dialog from './components/ui/Dialog';
import FormField from './components/ui/FormField';
import CalendarPage from './calendar/CalendarPage';
import TasksPage from './tasks/TasksPage';
import { WIDGETS } from './widgets/registry';

const THEME_PRESETS = [
  { id: 'blue', label: 'Vion Blue', color: '#4f6bff' },
  { id: 'indigo', label: 'Indigo', color: '#6655d9' },
  { id: 'emerald', label: 'Emerald', color: '#159570' },
  { id: 'rose', label: 'Rose', color: '#d85d82' },
  { id: 'amber', label: 'Amber', color: '#d28a25' },
];

function readSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem('vion-state-v1'));
    return saved && typeof saved === 'object' ? saved : {};
  } catch {
    return {};
  }
}

function mergePages(savedPages) {
  if (!Array.isArray(savedPages)) return PAGE_DEFINITIONS;
  const savedById = new Map(savedPages.map(page => [page.id, page]));
  const knownPages = PAGE_DEFINITIONS.map(page => savedById.get(page.id) || page);
  const customPages = savedPages.filter(page => !PAGE_DEFINITIONS.some(defaultPage => defaultPage.id === page.id));
  return [...knownPages, ...customPages];
}

export default function AppV2() {
  const [saved] = useState(readSavedState);
  const [activePage, setActivePage] = useState(saved.activePage || 'overview');
  const [pages, setPages] = useState(() => mergePages(saved.pages));
  const [widgetsByPage, setWidgetsByPage] = useState(saved.widgetsByPage || DEFAULT_WIDGETS);
  const [widgetSizesByPage, setWidgetSizesByPage] = useState(saved.widgetSizesByPage || {});
  const [isEditing, setIsEditing] = useState(false);
  const [showAddWidget, setShowAddWidget] = useState(false);
  const [themeMode, setThemeMode] = useState(saved.themeMode || 'system');
  const [accent, setAccent] = useState(saved.accent || '#4f6bff');
  const [scale, setScale] = useState(saved.scale || 100);
  const [fontFamily, setFontFamily] = useState(saved.fontFamily || 'Poppins');
  const [newPageName, setNewPageName] = useState('');
  const [pageNameError, setPageNameError] = useState('');
  const [today, setToday] = useState(() => new Date());

  const activePageInfo = pages.find(page => page.id === activePage) || PAGE_DEFINITIONS[0];
  const activeWidgets = widgetsByPage[activePage] || [];
  const formattedDate = `${new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(today)} · ${new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(today)}`;

  const persist = (next) => {
    localStorage.setItem('vion-state-v1', JSON.stringify({
      ...next,
      themeMode,
      accent,
      scale,
      fontFamily,
      widgetSizesByPage: next.widgetSizesByPage ?? widgetSizesByPage,
    }));
  };

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.themeMode = themeMode;
    root.style.setProperty('--v2-accent', accent);
    root.style.setProperty('--v2-accent-soft', `${accent}20`);
    root.style.setProperty('--v2-accent-pale', `${accent}12`);
    root.style.setProperty('--v2-ui-scale', String(scale / 100));
    root.style.setProperty('--v2-font-family', fontFamily === 'System' ? 'system-ui, sans-serif' : `${fontFamily}, system-ui, sans-serif`);
    persist({ activePage, pages, widgetsByPage, themeMode, accent });
  }, [activePage, pages, widgetsByPage, themeMode, accent, scale, fontFamily, widgetSizesByPage]);

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const updateWidgets = (nextWidgets) => {
    const next = { ...widgetsByPage, [activePage]: nextWidgets };
    setWidgetsByPage(next);
    persist({ activePage, pages, widgetsByPage: next });
  };

  const updateWidgetSize = (widgetId, changes) => {
    const pageSizes = widgetSizesByPage[activePage] || {};
    const nextSizes = {
      ...widgetSizesByPage,
      [activePage]: {
        ...pageSizes,
        [widgetId]: { ...pageSizes[widgetId], ...changes },
      },
    };
    setWidgetSizesByPage(nextSizes);
    persist({ activePage, pages, widgetsByPage, widgetSizesByPage: nextSizes });
  };

  const addWidget = (widgetId) => {
    if (!activeWidgets.includes(widgetId)) updateWidgets([...activeWidgets, widgetId]);
    setShowAddWidget(false);
  };

  const removeWidget = (widgetId) => updateWidgets(activeWidgets.filter(id => id !== widgetId));

  const addPage = (event) => {
    event.preventDefault();
    const label = newPageName.trim();
    if (!label) {
      setPageNameError('Sayfa adı boş bırakılamaz.');
      return;
    }
    const id = `page-${Date.now()}`;
    const nextPages = [...pages, { id, label, icon: '＋' }];
    setPages(nextPages);
    setNewPageName('');
    setPageNameError('');
    persist({ activePage: id, pages: nextPages, widgetsByPage });
    setActivePage(id);
  };

  return (
    <div className="v2-shell">
      <aside className="v2-sidebar">
        <div className="v2-brand">
          <span className="v2-brand-mark">V</span>
          <div><strong>Vion<span>.</span></strong><small>Planla · Takip Et · Başar</small></div>
        </div>
        <div className="v2-sidebar-label">Çalışma alanları</div>
        <nav className="v2-nav" aria-label="Ana navigasyon">
          {pages.map(page => (
            <button
              type="button"
              key={page.id}
              className={activePage === page.id ? 'active' : ''}
              onClick={() => {
                setActivePage(page.id);
                persist({ activePage: page.id, pages, widgetsByPage });
              }}
            >
              <span>{page.icon}</span>{page.label}
            </button>
          ))}
        </nav>
        <form className="v2-new-page" onSubmit={addPage}>
          <FormField
            label="Yeni sayfa"
            aria-label="Yeni sayfa adı"
            value={newPageName}
            onChange={event => {
              setNewPageName(event.target.value);
              if (pageNameError) setPageNameError('');
            }}
            placeholder="Yeni sayfa..."
            error={pageNameError}
          />
          <Button type="submit" variant="icon" aria-label="Sayfa ekle">＋</Button>
        </form>
        <div className="v2-sidebar-footer">
          <span className="v2-avatar">V</span>
          <div><strong>Benim alanım</strong><small>Vion. çalışma alanı</small></div>
        </div>
      </aside>

      <main className="v2-main">
        <header className="v2-topbar">
          <div className="v2-breadcrumb">Çalışma alanı <span>/</span> {activePageInfo.label}</div>
          <div className="v2-top-actions">
            <Button type="button" onClick={() => {
              setActivePage('overview');
              persist({ activePage: 'overview', pages, widgetsByPage });
            }}>Bugün</Button>
            {activePage !== 'settings' && activePage !== 'tasks' && activePage !== 'calendar' && (
              <Button type="button" variant="primary" className={isEditing ? 'active' : ''} onClick={() => setIsEditing(value => !value)}>
                {isEditing ? 'Düzenlemeyi bitir' : 'Düzenle'}
              </Button>
            )}
          </div>
        </header>

        <section className="v2-content">
          <div className="v2-page-heading">
            <div><p className="v2-eyebrow">{formattedDate}</p><h1>{activePageInfo.label}</h1><p className="v2-subtitle">{activePageInfo.description}</p></div>
            {isEditing && activePage !== 'settings' && activePage !== 'tasks' && activePage !== 'calendar' && <Button type="button" variant="primary" className="v2-add" onClick={() => setShowAddWidget(true)}>＋ Widget ekle</Button>}
          </div>

          {activePage === 'calendar' ? (
            <CalendarPage />
          ) : activePage === 'tasks' ? (
            <TasksPage />
          ) : activePage === 'settings' ? (
            <section className="v2-settings-page">
              <div className="v2-settings-card">
                <div className="v2-settings-card-heading">
                  <div><p className="v2-eyebrow">Görünüm</p><h2>Tema ayarları</h2><p>Vion. görünümünü açık, koyu veya sistem tercihinle kullan.</p></div>
                  <span className="v2-settings-preview" style={{ background: accent }} />
                </div>
                <div className="v2-theme-modes">
                  {['system', 'light', 'dark'].map(mode => <button type="button" key={mode} className={themeMode === mode ? 'active' : ''} onClick={() => setThemeMode(mode)}>{mode === 'system' ? 'Sistem' : mode === 'light' ? 'Açık' : 'Koyu'}</button>)}
                </div>
                <p className="v2-theme-label">Vurgu rengi</p>
                <div className="v2-theme-swatches">{THEME_PRESETS.map(theme => <button type="button" key={theme.id} aria-label={theme.label} className={accent === theme.color ? 'selected' : ''} style={{ '--swatch': theme.color }} onClick={() => setAccent(theme.color)} />)}</div>
                <label className="v2-custom-color">
                  <span>Özel renk</span>
                  <span className="v2-color-control" style={{ '--selected-color': accent }}>
                    <span className="v2-color-preview" />
                    <span>{accent.toUpperCase()}</span>
                    <input type="color" value={accent} onChange={event => setAccent(event.target.value)} aria-label="Özel vurgu rengi seç" />
                  </span>
                </label>
                <div className="v2-settings-divider" />
                <div className="v2-setting-row">
                  <div><strong>Arayüz ölçeği</strong><small>Paneli ekranına göre büyüt veya küçült.</small></div>
                  <div className="v2-scale-control">
                    <input type="range" min="80" max="120" step="5" value={scale} onChange={event => setScale(Number(event.target.value))} aria-label="Arayüz ölçeği" />
                    <input className="v2-number-input" type="number" min="80" max="120" step="5" value={scale} onChange={event => setScale(Math.min(120, Math.max(80, Number(event.target.value) || 80)))} aria-label="Arayüz ölçeği yüzde" />
                    <span>%</span>
                  </div>
                </div>
                <label className="v2-font-setting">
                  <span><strong>Yazı tipi</strong><small>Uygulama genelindeki metin görünümünü seç.</small></span>
                  <span className="v2-select-wrap">
                    <select value={fontFamily} onChange={event => setFontFamily(event.target.value)} aria-label="Yazı tipi">
                      <option value="Poppins">Poppins</option>
                      <option value="Inter">Inter</option>
                      <option value="System">Sistem yazı tipi</option>
                    </select>
                  </span>
                </label>
              </div>
            </section>
          ) : <WidgetGrid>
            {activeWidgets.map(widgetId => {
              const widget = WIDGETS[widgetId];
              if (!widget) return null;
              const WidgetComponent = widget.Component;
              return (
                <WidgetShell
                  widget={widget}
                  isEditing={isEditing}
                  size={widgetSizesByPage[activePage]?.[widgetId]}
                  onSizeChange={changes => updateWidgetSize(widgetId, changes)}
                  onRemove={() => removeWidget(widgetId)}
                  key={widgetId}
                >
                  <WidgetComponent />
                </WidgetShell>
              );
            })}
          </WidgetGrid>}
        </section>
      </main>

      {showAddWidget && (
        <Dialog
          title="Widget ekle"
          description="Sayfana eklemek istediğin widgetı seç."
          onClose={() => setShowAddWidget(false)}
        >
            <div className="v2-widget-options">
              {Object.entries(WIDGETS).map(([id, widget]) => <Button variant="option" type="button" key={id} onClick={() => addWidget(id)} disabled={activeWidgets.includes(id)}><span>{widget.icon}</span>{widget.title}<small>{activeWidgets.includes(id) ? 'Ekli' : 'Ekle'}</small></Button>)}
            </div>
        </Dialog>
      )}
    </div>
  );
}
