import { describe, expect, it } from 'vitest';
import { contactLink, ratingRequestLink, shareListingLink } from './whatsapp.ts';

const url = 'https://ejemplo.test/p/aB3dE6gH9j/mira';
const encodedText = (link: string) => link.split('?text=')[1] ?? '';
const textOf = (link: string) => decodeURIComponent(encodedText(link));

describe('DET-A5: escribirle al vendedor', () => {
  const link = contactLink({
    phone: '+5492914567890',
    sellerName: 'Martín',
    title: 'Mira Shibuya',
    url,
  });

  it('va al número sin el +', () => {
    expect(link.startsWith('https://wa.me/5492914567890?text=')).toBe(true);
  });

  it('lleva el texto literal de la spec', () => {
    expect(textOf(link)).toBe(
      `Hola Martín, vi tu publicación "Mira Shibuya". ¿Sigue disponible? ${url}`,
    );
  });
});

describe('DET-A8: compartir una publicación', () => {
  it('no tiene destinatario y lleva título, precio y link', () => {
    const link = shareListingLink({
      title: 'Mira Shibuya',
      price: { amount: 285_000, currency: 'ARS' },
      url,
    });
    expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(textOf(link)).toBe(`Mira Shibuya · $ 285.000\n${url}`);
  });
});

describe('MIS-A11: pedir una calificación', () => {
  it('lleva el texto literal de la spec', () => {
    const link = ratingRequestLink({ title: 'Mira Shibuya', url });
    expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(textOf(link)).toBe(
      `¡Gracias por tu compra! ¿Me dejás una calificación por "Mira Shibuya"? ${url}`,
    );
  });
});

describe('títulos difíciles', () => {
  it.each([
    ['Arco 68" 40#'],
    ['Bolso & rest'],
    ['50% off + envío?'],
    ['Flechas 🏹 x12'],
    ['a&text=otro mensaje'],
  ])('%s llega igual y no agrega parámetros', (title) => {
    const link = ratingRequestLink({ title, url });
    expect(textOf(link)).toContain(`"${title}"`);
    expect(encodedText(link)).not.toMatch(/[&#+]/);
  });

  it('un emoji cortado a la mitad no rompe el link', () => {
    expect(() => ratingRequestLink({ title: 'Flechas \ud83c', url })).not.toThrow();
  });
});
