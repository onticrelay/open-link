export function createMenuLayout(className = ''): HTMLDivElement { const layout = document.createElement('div'); layout.className = `ui-menu-layout ${className}`.trim(); return layout; }
