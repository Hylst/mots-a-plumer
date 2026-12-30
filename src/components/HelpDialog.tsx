import { illustrationThumbUrl, THEMES } from "../game/content";
import { Modal } from "./Modal";

interface HelpDialogProps {
  onClose: () => void;
}

export function HelpDialog({ onClose }: HelpDialogProps) {
  return (
    <Modal
      title="Aide"
      titleId="mp-help-title"
      description="Règles, gestes et repères du jeu."
      descriptionId="mp-help-desc"
      className="mp-help-dialog"
      initialFocus="panel"
      onClose={onClose}
    >
      <section className="mp-help-section">
        <h3>Règles du jeu</h3>
        <ul>
          <li>Choisissez un thème et une difficulté, puis trouvez tous les mots cachés dans la grille.</li>
          <li>Facile : grille 7 x 7, 6 mots, sans diagonale, 3 indices.</li>
          <li>Moyen : grille 7 x 7, 6 mots, tous les sens, 2 indices.</li>
          <li>Difficile : grille 8 x 8, 8 mots, tous les sens, 1 indice.</li>
          <li>Les mots se lisent dans le sens de l'écriture : horizontal, vertical, et en diagonale selon la difficulté.</li>
        </ul>
      </section>
      <section className="mp-help-section">
        <h3>Gestes</h3>
        <ul>
          <li>Glisser du doigt de la première lettre à la dernière pour tracer un mot, ou maintenir le clic à la souris.</li>
          <li>Tap-tap : touchez le début puis la fin du mot.</li>
          <li>Au clavier, déplacez-vous dans la grille avec les flèches et validez avec Entrée ou Espace.</li>
        </ul>
      </section>
      <section className="mp-help-section">
        <h3>Étoiles et indices</h3>
        <ul>
          <li>3 étoiles : aucun indice et aucune erreur.</li>
          <li>2 étoiles : au plus un indice et deux erreurs.</li>
          <li>1 étoile : sinon.</li>
          <li>Le bouton Indice dévoile la direction d'un mot restant et consomme un indice.</li>
        </ul>
      </section>
      <section className="mp-help-section">
        <h3>Grille du jour et série</h3>
        <ul>
          <li>La grille du jour change de thème chaque jour et reste la même pour toute la journée.</li>
          <li>Elle n'est comptée qu'une seule fois par date ; rejouer une grille du jour terminée se fait en entraînement, sans compter dans les statistiques.</li>
          <li>La série progresse d'un jour chaque jour consécutif où la grille du jour est terminée.</li>
        </ul>
      </section>
      <section className="mp-help-section">
        <h3>Carnet de mots</h3>
        <ul>
          <li>Chaque mot trouvé dévoile sa définition dans le carnet de mots.</li>
          <li>Douze thèmes réunissent cent vingt définitions courtes, conservées sur cet appareil.</li>
        </ul>
      </section>
      <section className="mp-help-section">
        <h3>Raccourcis clavier</h3>
        <ul>
          <li>Flèches : déplacer le focus dans la grille, bordures comprises.</li>
          <li>Entrée ou Espace : sélectionner la case sous le focus.</li>
          <li>H : demander un indice quand le focus est dans la grille.</li>
          <li>Échap : annuler la sélection en cours ou fermer un dialogue.</li>
        </ul>
      </section>
      <section className="mp-help-section">
        <h3>Crédits</h3>
        <p>
          Créé par Geoffroy Streit (Hylst), avec l'assistance d'une IA. Graphismes générés par IA. Illustrations générées par IA. Sons synthétisés en Web Audio. Ambiances générées par IA et orchestrées localement.
        </p>
        <p>Code publié sous licence AGPL-3.0-or-later.</p>
      </section>
      <section className="mp-help-section mp-help-themes">
        <h3>Les thèmes</h3>
        <div className="mp-help-gallery">
          {THEMES.map((theme) => (
            <figure key={theme.id}>
              <img
                src={illustrationThumbUrl(theme)}
                alt={theme.title}
                width={72}
                height={72}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{theme.title}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <div className="mp-actions mp-modal-actions">
        <button type="button" className="mp-btn" onClick={onClose}>
          Fermer
        </button>
      </div>
    </Modal>
  );
}
