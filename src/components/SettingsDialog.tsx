import type { SaveData } from "../game/save";
import { Modal } from "./Modal";

interface SettingsDialogProps {
  save: SaveData;
  onChange: (next: SaveData) => void;
  onClose: () => void;
}

export function SettingsDialog({ save, onChange, onClose }: SettingsDialogProps) {
  const setVolume = (value: number) => {
    if (!Number.isFinite(value)) return;
    onChange({ ...save, volume: Math.min(100, Math.max(0, Math.round(value))) });
  };
  return (
    <Modal
      title="Réglages"
      titleId="mp-settings-title"
      description="Sons du jeu et ambiance locale."
      descriptionId="mp-settings-desc"
      className="mp-settings-panel"
      onClose={onClose}
    >
      <div className="mp-settings">
        <button
          type="button"
          className="mp-setting-toggle"
          aria-pressed={save.soundEnabled}
          onClick={() => onChange({ ...save, soundEnabled: !save.soundEnabled })}
        >
          Son <span className="mp-setting-state">{save.soundEnabled ? "Activé" : "Désactivé"}</span>
        </button>
        <button
          type="button"
          className="mp-setting-toggle"
          aria-pressed={save.ambienceEnabled}
          onClick={() => onChange({ ...save, ambienceEnabled: !save.ambienceEnabled })}
        >
          Ambiance <span className="mp-setting-state">{save.ambienceEnabled ? "Activé" : "Désactivé"}</span>
        </button>
        <div className="mp-setting-volume">
          <div className="mp-setting-volume-head">
            <label htmlFor="mp-volume-input">Volume</label>
            <span>Volume : {save.volume} %</span>
          </div>
          <input
            id="mp-volume-input"
            type="range"
            min={0}
            max={100}
            step={5}
            value={save.volume}
            onChange={(event) => setVolume(Number(event.currentTarget.value))}
          />
        </div>
      </div>
      <div className="mp-actions mp-modal-actions">
        <button type="button" className="mp-btn" onClick={onClose}>
          Fermer
        </button>
      </div>
    </Modal>
  );
}
