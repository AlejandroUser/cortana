import React, { useEffect, useRef, useState } from 'react';
import { IconSearch } from './Icons';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  commands: CommandItem[];
  onClose: () => void;
}

export function CommandPalette({ open, commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? commands.filter((c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q))
    : commands;

  return (
    <div className="cmd-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Paleta de comandos">
      <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-wrap">
          <IconSearch size={16} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Buscar vista o acción SOC (ej. barrido, descargas, benchmark, postura)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div className="muted" style={{ padding: 14 }}>
              Sin comandos coincidentes.
            </div>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                className="cmd-item"
                onClick={() => {
                  onClose();
                  cmd.action();
                }}
              >
                <span>{cmd.label}</span>
                <span className="pill">{cmd.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
