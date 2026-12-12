import { endingUi as ui } from '../data/text-ending'
import { btn } from './format'

/** Botones de la pantalla de final y del dock cuando la partida ha terminado. */
export const endButtons = (defeat: boolean, dock = false) => defeat
  ? `${btn(ui.load, 'ending-load', '', 'primary', 'save')}${btn(ui.fresh, 'ending-new', '', 'quiet', 'laurel')}${btn(ui.chronicle, 'ending-chronicle', '', 'quiet', 'journal')}`
  : `${btn(ui.fresh, 'ending-new', '', 'primary', 'laurel')}${dock ? btn(ui.epilogue, 'ending-view', '', 'quiet', 'journal') : btn(ui.load, 'ending-load', '', 'quiet', 'save')}${btn(ui.chronicle, 'ending-chronicle', '', 'quiet', 'journal')}`
export const gameOverDock = (defeat: boolean) =>
  `<div class="game-over" role="status"><p><strong>${defeat ? ui.over.defeatTitle : ui.over.victoryTitle}.</strong> ${defeat ? ui.over.defeatNote : ui.over.victoryNote}</p>
    <div class="game-over-buttons">${endButtons(defeat,true)}</div></div>`

