import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(cleanup);

// jsdom no implementa el desplazamiento.
window.scrollTo = () => {};

// jsdom dice medir 1024 px: para los tests es un celular, salvo que se pida con `onDesktop`.
window.matchMedia = () => new EventTarget() as MediaQueryList;

// jsdom no implementa los métodos de <dialog>. El foco y Escape se prueban en el navegador.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};
