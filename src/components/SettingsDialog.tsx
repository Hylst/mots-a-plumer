import { useEffect, useRef, useState } from "react";
import type { SaveData } from "../game/save";
import { Modal } from "./Modal";

interface SettingsDialogProps {
  save: SaveData;
  onChange: (next: SaveData) => void;
  onReset: () => void;
  onClose: () => void;
}

export function SettingsDialog({ save, onChange, onReset, onClose }: SettingsDialogProps) {
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [status, setStatus] = useState("");
  const mountedRef = useRef(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const initialResetRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (resetStep === 0) {
      initialResetRef.current?.focus();
      return;
    }
    confirmRef.current?.focus();
  }, [resetStep]);

  const setVolume = (value: number) => {
    if (!Number.isFinite(value)) return;
    onChange({ ...save, volume: Math.min(100, Math.max(0, Math.round(value))) });
  };

  const finishReset = () => {
    onReset();
    setResetStep(0);
    setStatus("Statistiques réinitialisées.");
  };

  return (
    <Modal
      title="Réglages"
      titleId="mp-settings-title"
      description="Sons, ambiance, affichage du chrono et statistiques."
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
        <button
          type="button"
          className="mp-setting-toggle"
          aria-pressed={save.showTimer}
          onClick={() => onChange({ ...save, showTimer: !save.showTimer })}
        >
          Afficher le chrono <span className="mp-setting-state">{save.showTimer ? "Activé" : "Désactivé"}</span>
        </button>
        <section className="mp-setting-reset" aria-labelledby="mp-setting-reset-title">
          <h3 id="mp-setting-reset-title">Réinitialisation</h3>
          {resetStep === 0 && (
            <>
              <p className="mp-setting-note">
                Efface les statistiques, les séries, les trophées, l'historique et le carnet de mots. Les réglages sont
                conservés.
              </p>
              <button
                ref={initialResetRef}
                type="button"
                className="mp-btn small mp-setting-danger"
                onClick={() => {
                  setStatus("");
                  setResetStep(1);
                }}
              >
                Réinitialiser les statistiques
              </button>
            </>
          )}
          {resetStep === 1 && (
            <>
              <p className="mp-setting-note">
                Première confirmation : toutes les statistiques, les trophées, les séries, l'historique et le carnet
                seront effacés.
              </p>
              <div className="mp-setting-confirm-actions">
                <button
                  ref={confirmRef}
                  type="button"
                  className="mp-btn small mp-setting-danger"
                  onClick={() => setResetStep(2)}
                >
                  Confirmer la réinitialisation
                </button>
                <button type="button" className="mp-btn small" onClick={() => setResetStep(0)}>
                  Annuler
                </button>
              </div>
            </>
          )}
          {resetStep === 2 && (
            <>
              <p className="mp-setting-note">
                Dernière confirmation : cette action est définitive et efface les statistiques, les séries, les
                trophées, l'historique et le carnet de mots.
              </p>
              <div className="mp-setting-confirm-actions">
                <button
                  ref={confirmRef}
                  type="button"
                  className="mp-btn small mp-setting-danger"
                  onClick={finishReset}
                >
                  Effacer définitivement les statistiques
                </button>
                <button type="button" className="mp-btn small" onClick={() => setResetStep(0)}>
                  Annuler
                </button>
              </div>
            </>
          )}
        </section>
        <p className="mp-setting-motion">
          Les animations respectent le réglage de mouvement réduit de votre appareil.
        </p>
        <p className="mp-settings-status" role="status" aria-live="polite">
          {status}
        </p>
      </div>
      <div className="mp-actions mp-modal-actions">
        <button type="button" className="mp-btn" onClick={onClose}>
          Fermer
        </button>
      </div>
    </Modal>
  );
}
