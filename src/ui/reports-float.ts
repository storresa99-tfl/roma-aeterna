// Botones flotantes de la escena: informes (con insignia de no leídos) y objetivos del año.
import { reportText as rt } from '../data/text-campaign'
import type { State } from '../game/types'
import { unreadCount } from '../systems/reports'
import { goalChipHtml } from './campaign-chip'
import { icon } from './icons'

export function floatHtml(state: State, chipOpen: boolean) {
  const unread = unreadCount(state)
  return `${goalChipHtml(state, chipOpen)}
    <button type="button" class="report-fab${unread ? ' has-unread' : ''}" data-action="reports-list" aria-label="${rt.open}${unread ? ` · ${rt.unread(unread)}` : ''}">
      ${icon('scroll')}${unread ? `<span class="fab-badge" aria-hidden="true">${unread > 99 ? '99+' : unread}</span>` : ''}</button>`
}
