// Cuatro destinos en una sola barra de cristal. El indicador compartido se desplaza con la selección.
import { motion } from 'motion/react'
import { useTheme } from '@renderer/design/theme'
import { useTranslation } from 'react-i18next'
import { AulaMark, cx, Icon, IconButton, Menu, type IconName } from '@renderer/design'
import { useAulaMarkState } from '@renderer/screens/chat/liveStatus'
import { navigate, useNav, type Route } from '../router'
import { TABS } from './CompactTabs'
import { useInboxCount } from './inboxCount'

function editorialPlace(route: Route): 'home' | 'chat' | 'courses' | 'calendar' | null {
  if (route.name === 'home') return 'home'
  if (route.name === 'chat') return 'chat'
  if (route.name === 'calendar') return 'calendar'
  if (route.name === 'courses' || route.name === 'course' || route.name === 'study' || route.name === 'run') return 'courses'
  return null
}

export function EditorialPlaces() {
  const { t } = useTranslation()
  const active = useNav((s) => editorialPlace(s.route))
  const mark = useAulaMarkState()
  const { reducedMotion } = useTheme()
  return (
    <nav aria-label="Aula" className="aula-places no-drag flex shrink-0 items-center gap-0.5">
      {TABS.map(({ route, label, icon }) => {
        const on = active === route.name
        return (
          <button
            type="button"
            key={route.name}
            aria-current={on ? 'page' : undefined}
            onClick={() => navigate(route)}
            className={cx(
              'aula-place relative isolate flex h-8 items-center gap-1.5 rounded-full px-3 text-[calc(13rem/15)] leading-none transition-colors focus-visible:outline-offset-2',
              on ? 'text-text' : 'text-text2 hover:bg-fill1 hover:text-text'
            )}
          >
            <span className={cx('flex items-center', on ? 'text-text' : 'text-text2')}>
              {route.name === 'chat' ? <AulaMark size={18} state={mark} alive /> : <Icon name={icon} size={17} />}
            </span>
            <span>{t(label)}</span>
            {on && <motion.span aria-hidden className="aula-place-mark" layoutId={reducedMotion ? undefined : 'aula-place'} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} />}
          </button>
        )
      })}
    </nav>
  )
}

const DESTINATIONS: { route: Route; icon: IconName; label: string }[] = [
  { route: { name: 'inbox' }, icon: 'inbox', label: 'nav.inbox' },
  { route: { name: 'documents' }, icon: 'file-text', label: 'nav.documents' },
  { route: { name: 'tools' }, icon: 'code', label: 'nav.tools' },
  { route: { name: 'stats' }, icon: 'chart', label: 'nav.stats' },
  { route: { name: 'settings' }, icon: 'settings', label: 'nav.settings' }
]

export function EditorialMore({ compact, sidebarOpen, toggleSidebar }: { compact?: boolean; sidebarOpen?: boolean; toggleSidebar?: () => void }) {
  const { t } = useTranslation()
  const unread = useInboxCount()
  return (
    <Menu
      items={[
        ...DESTINATIONS.map(({ route, icon, label }) => ({
          label: `${t(label)}${route.name === 'inbox' && unread ? ` (${unread > 99 ? '99+' : unread})` : ''}`,
          icon: <Icon name={icon} size={16} />,
          onSelect: () => navigate(route)
        })),
        ...(toggleSidebar
          ? [
              {
                label: t(sidebarOpen ? 'nav.collapse' : 'nav.expand'),
                icon: <Icon name="inspector" size={16} />,
                separatorBefore: true,
                onSelect: toggleSidebar
              }
            ]
          : [])
      ]}
      trigger={(open, expanded) => (
        <IconButton className="no-drag" label={t('nav.moreMenu')} size={compact ? 'lg' : 'sm'} onClick={open} aria-haspopup="menu" aria-expanded={expanded}>
          <span aria-hidden className="relative flex items-center justify-center">
            <Icon name="more" size={compact ? 20 : 17} />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-accent" />}
          </span>
        </IconButton>
      )}
    />
  )
}
