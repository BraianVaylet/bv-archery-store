import { Link } from 'react-router';
import { buttonStyle } from '../components/buttonStyle.ts';
import { EmptyState } from '../components/States.tsx';

/** El estado 404 lo pone el servidor. */
export const NotFound = () => (
  <EmptyState
    heading="h1"
    title="No encontramos esta página"
    action={
      <Link to="/" className={buttonStyle()}>
        Ir a explorar
      </Link>
    }
  />
);
