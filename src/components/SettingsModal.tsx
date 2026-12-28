import React, { useEffect, useState } from 'react';
import { X, Sun, Moon, RotateCcw, Keyboard, Sliders } from 'lucide-react';

export type ThemeMode = 'dark' | 'light';

export interface Keybinds {
  hint: string;
  showMove: string;
  restart: string;
  nextLine: string;
  flipBoard: string;
  toggleSound: string;
}

export const DEFAULT_KEYBINDS: Keybinds = {
  hint: 'h',
  showMove: 's',
  restart: 'r',
  nextLine: 'Enter',
  flipBoard: 'f',
  toggleSound: 'm',
};

const KEYBIND_LABELS: { key: keyof Keybinds; label: string; desc: string }[] = [
  { key: 'hint', label: 'Hint / Show Arrow', desc: 'Highlight piece, press again for arrow' },
  { key: 'showMove', label: 'Show Move', desc: 'Reveal and play the expected move' },
  { key: 'restart', label: 'Restart Line', desc: 'Reset current line to move 1' },
  { key: 'nextLine', label: 'Next Line', desc: 'Advance to the next line when complete' },
  { key: 'flipBoard', label: 'Flip Board', desc: 'Rotate board perspective' },
  { key: 'toggleSound', label: 'Toggle Sound', desc: 'Mute or unmute board audio' },
];

export function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space';
  if (key === 'ArrowUp') return '↑';
  if (key === 'ArrowDown') return '↓';
  if (key === 'ArrowLeft') return '←';
  if (key === 'ArrowRight') return '→';
  if (key.length === 1) return key.toUpperCase();
  return key;
}

interface SettingsModalProps {
  theme: ThemeMode;
  boardSize: number;
  keybinds: Keybinds;
  onThemeChange: (theme: ThemeMode) => void;
  onBoardSizeChange: (size: number) => void;
  onKeybindsChange: (keybinds: Keybinds) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  theme,
  boardSize,
  keybinds,
  onThemeChange,
  onBoardSizeChange,
  onKeybindsChange,
  onClose,
}) => {
  const [recordingKey, setRecordingKey] = useState<keyof Keybinds | null>(null);

  useEffect(() => {
    if (!recordingKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        setRecordingKey(null);
        return;
      }
      // Ignore bare modifier keys
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
        return;
      }

      const normalized = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      onKeybindsChange({
        ...keybinds,
        [recordingKey]: normalized,
      });
      setRecordingKey(null);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [recordingKey, keybinds, onKeybindsChange]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>Settings</h2>
            <p className="muted">Appearance, board size, and keyboard shortcuts.</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="settings-sections">
          {/* Theme */}
          <div className="settings-section">
            <div className="settings-section-title">
              <Sun size={15} /> Appearance
            </div>
            <div className="settings-row">
              <div>
                <div className="settings-label">Theme</div>
                <div className="settings-desc">Switch between Lichess Dark and Light mode</div>
              </div>
              <div className="segmented">
                <button
                  type="button"
                  className={theme === 'dark' ? 'active' : ''}
                  onClick={() => onThemeChange('dark')}
                >
                  <Moon size={14} /> Dark
                </button>
                <button
                  type="button"
                  className={theme === 'light' ? 'active' : ''}
                  onClick={() => onThemeChange('light')}
                >
                  <Sun size={14} /> Light
                </button>
              </div>
            </div>
          </div>

          {/* Board Size */}
          <div className="settings-section">
            <div className="settings-section-title">
              <Sliders size={15} /> Board Size
            </div>
            <div className="board-size-control">
              <div className="board-size-top">
                <span className="settings-label">Scale (1% – 100%)</span>
                <span className="board-size-value">{boardSize}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                step={1}
                value={boardSize}
                onChange={(e) => onBoardSizeChange(Number(e.target.value))}
                className="range-slider"
                aria-label="Board size percentage"
              />
              <div className="board-size-presets">
                {[25, 50, 75, 85, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`preset-btn ${boardSize === pct ? 'active' : ''}`}
                    onClick={() => onBoardSizeChange(pct)}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Keybinds */}
          <div className="settings-section">
            <div className="settings-section-header">
              <div className="settings-section-title">
                <Keyboard size={15} /> Keybinds
              </div>
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  setRecordingKey(null);
                  onKeybindsChange(DEFAULT_KEYBINDS);
                }}
              >
                <RotateCcw size={12} /> Reset Defaults
              </button>
            </div>
            <div className="keybinds-list">
              {KEYBIND_LABELS.map(({ key, label, desc }) => {
                const isRecording = recordingKey === key;
                return (
                  <div key={key} className="keybind-row">
                    <div>
                      <div className="settings-label">{label}</div>
                      <div className="settings-desc">{desc}</div>
                    </div>
                    <button
                      type="button"
                      className={`keybind-btn ${isRecording ? 'recording' : ''}`}
                      onClick={() => setRecordingKey(isRecording ? null : key)}
                    >
                      {isRecording ? 'Press a key…' : formatKeyLabel(keybinds[key])}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
