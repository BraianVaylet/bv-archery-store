import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles/index.css';
import { Gallery } from './Gallery.tsx';

const root = document.getElementById('root');
if (!root) throw new Error('Falta #root en gallery.html');

createRoot(root).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
);
