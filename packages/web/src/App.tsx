import { APP_NAME } from '@bas/shared';

export function App() {
  return (
    <main className="mx-auto max-w-desktop p-4">
      <title>{APP_NAME}</title>
      <h1 className="font-display font-extrabold text-title">{APP_NAME}</h1>
    </main>
  );
}
