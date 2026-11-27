import { useLayoutEffect, useRef } from 'react';

const GRID_ROW_HEIGHT = 8;
const GRID_ROW_GAP = 16;

export default function WidgetGrid({ children }) {
  const gridRef = useRef(null);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;

    const updateSpan = element => {
      const height = element.offsetHeight;
      const rows = Math.ceil((height + GRID_ROW_GAP) / (GRID_ROW_HEIGHT + GRID_ROW_GAP));
      element.style.gridRowEnd = `span ${Math.max(1, rows)}`;
    };

    const widgets = [...grid.querySelectorAll('.v2-widget')];
    widgets.forEach(updateSpan);

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(entries => {
      entries.forEach(({ target }) => updateSpan(target));
    });
    widgets.forEach(widget => observer.observe(widget));

    return () => observer.disconnect();
  }, [children]);

  return <div className="v2-widget-grid" ref={gridRef}>{children}</div>;
}
