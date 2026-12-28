import React, { useMemo, useRef, useState } from 'react';
import { Upload, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Repertoire, Side } from '../types';
import { parsePgnToLines, formatLinePreview } from '../utils/pgnParser';

interface ImportModalProps {
  initial?: Repertoire | null;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    name: string;
    side: Side;
    description: string;
    pgn: string;
  }) => void;
}

const SAMPLE_PGN = `[Event "My Custom Line"]
1. d4 d5 2. Bf4 {London System!} Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 *`;

export const ImportModal: React.FC<ImportModalProps> = ({
  initial,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [side, setSide] = useState<Side>(initial?.side ?? 'white');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [pgn, setPgn] = useState(initial?.pgn ?? '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preview = useMemo(() => {
    if (!pgn.trim()) return { lines: [], warnings: [] };
    return parsePgnToLines(pgn, 'preview');
  }, [pgn]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setPgn(text);
      if (!name.trim()) {
        setName(file.name.replace(/\.pgn$/i, ''));
      }
    };
    reader.readAsText(file);
  };

  const canSave = name.trim().length > 0 && preview.lines.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    onSave({
      id: initial?.id,
      name: name.trim(),
      side,
      description: description.trim(),
      pgn: pgn.trim(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{initial ? 'Edit Repertoire' : 'Import Opening Repertoire'}</h2>
            <p className="muted">
              Paste PGN from Lichess Studies, Chess.com, or ChessBase (multi-chapter &amp; nested variations supported).
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-row">
            <label className="field flex-1">
              <span>Repertoire Name</span>
              <input
                type="text"
                placeholder="e.g., Sicilian Najdorf, London System..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>

            <div className="field">
              <span>You Play As</span>
              <div className="segmented">
                <button
                  type="button"
                  className={side === 'white' ? 'active' : ''}
                  onClick={() => setSide('white')}
                >
                  <span className="side-dot side-white" /> White
                </button>
                <button
                  type="button"
                  className={side === 'black' ? 'active' : ''}
                  onClick={() => setSide('black')}
                >
                  <span className="side-dot side-black" /> Black
                </button>
              </div>
            </div>
          </div>

          <label className="field">
            <span>Notes / Description (optional)</span>
            <input
              type="text"
              placeholder="Short reminder about this repertoire..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <div className="field">
            <div className="field-header">
              <span>PGN Moves &amp; Variations</span>
              <div className="field-actions">
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => setPgn(SAMPLE_PGN)}
                >
                  Insert Example
                </button>
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} /> Upload .pgn
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pgn,.txt"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />
              </div>
            </div>
            <textarea
              rows={8}
              placeholder={`[Event "Main Line"]\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 (3... Nf6 4. O-O) 4. Ba4 Nf6 *`}
              value={pgn}
              onChange={(e) => setPgn(e.target.value)}
              spellCheck={false}
            />
          </div>

          {/* Live parse preview */}
          <div className="parse-preview">
            {pgn.trim() === '' ? (
              <span className="muted">Paste or upload a PGN to preview detected lines.</span>
            ) : preview.lines.length > 0 ? (
              <div>
                <div className="preview-status ok">
                  <CheckCircle2 size={15} />
                  <span>
                    Detected <strong>{preview.lines.length}</strong> trainable{' '}
                    {preview.lines.length === 1 ? 'line' : 'lines'}
                  </span>
                </div>
                <ul className="preview-lines">
                  {preview.lines.slice(0, 4).map((line) => (
                    <li key={line.id}>
                      <strong>{line.name}:</strong>{' '}
                      <span className="mono">{formatLinePreview(line.moves, 8)}</span>
                    </li>
                  ))}
                  {preview.lines.length > 4 && (
                    <li className="muted">
                      + {preview.lines.length - 4} more variations...
                    </li>
                  )}
                </ul>
              </div>
            ) : (
              <div className="preview-status err">
                <AlertCircle size={15} />
                <span>No valid chess moves found in PGN yet.</span>
              </div>
            )}

            {preview.warnings.length > 0 && (
              <div className="preview-warnings">
                {preview.warnings.slice(0, 2).map((w, i) => (
                  <div key={i} className="warn-item">
                    ⚠ {w}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!canSave}>
              {initial ? 'Save Changes' : 'Add Repertoire'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
