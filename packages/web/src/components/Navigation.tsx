import { NavLink } from 'react-router';
import { ExploreIcon, PlusIcon, TagIcon, UserIcon } from './icons.tsx';

const EXPLORE = { to: '/', label: 'Explorar', Icon: ExploreIcon };
const SELL = { to: '/vender', label: 'Vender', Icon: PlusIcon };
const MY_SALES = { to: '/mis-ventas', label: 'Mis ventas', Icon: TagIcon };
const ACCOUNT = { to: '/cuenta', label: 'Cuenta', Icon: UserIcon };

/** En el celular, al alcance del pulgar. */
export const BottomNav = () => (
  <nav
    aria-label="Principal"
    className="fixed inset-x-0 bottom-0 z-10 border-line border-t bg-surface pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
  >
    <ul className="mx-auto grid max-w-phone grid-cols-4 gap-1 px-3 pt-2 pb-3">
      {[EXPLORE, SELL, MY_SALES, ACCOUNT].map(({ to, label, Icon }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={to === '/'}
            className="group flex min-h-button flex-col items-center gap-1 text-center font-medium text-label text-text-muted aria-[current=page]:font-bold aria-[current=page]:text-text"
          >
            <span className="flex h-8 w-13 items-center justify-center rounded-pill group-aria-[current=page]:bg-accent">
              <Icon />
            </span>
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  </nav>
);

/** En escritorio, en el encabezado. */
export const TopNav = () => (
  <nav aria-label="Principal" className="hidden md:block">
    <ul className="flex items-center gap-1">
      {[EXPLORE, MY_SALES, ACCOUNT].map(({ to, label }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={to === '/'}
            className="flex min-h-control items-center rounded-pill px-4 font-medium hover:bg-surface-2 aria-[current=page]:bg-selected aria-[current=page]:font-bold"
          >
            {label}
          </NavLink>
        </li>
      ))}
      <li className="ml-3">
        <NavLink
          to={SELL.to}
          className="flex min-h-control items-center gap-2 rounded-pill bg-accent px-5 font-bold text-on-accent transition-[filter] duration-150 hover:brightness-90"
        >
          <PlusIcon className="size-5" />
          {SELL.label}
        </NavLink>
      </li>
    </ul>
  </nav>
);
