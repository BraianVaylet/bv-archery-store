import { Page } from '../components/Page.tsx';

/** Ocupa el lugar de una pantalla hasta que llega su tarea. */
export const Provisional = ({ title }: { title: string }) => (
  <Page title={title}>
    <p>Esta pantalla todavía no está lista.</p>
  </Page>
);
