import { formatPrice, type Price } from './money.ts';

/** `toWellFormed`: un emoji cortado a la mitad hace que `encodeURIComponent` tire un error. */
const waLink = (phone: string, text: string) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(text.toWellFormed())}`;

/** DET-A5. Lo arma solo el servidor: el teléfono no llega al navegador antes de tocar el botón. */
export const contactLink = (listing: {
  /** Normalizado, `+549…`. */
  phone: string;
  sellerName: string;
  title: string;
  url: string;
}) =>
  waLink(
    listing.phone.replace('+', ''),
    `Hola ${listing.sellerName}, vi tu publicación "${listing.title}". ¿Sigue disponible? ${listing.url}`,
  );

/** DET-A8. Sin número: WhatsApp pregunta a quién. */
export const shareListingLink = (listing: { title: string; price: Price; url: string }) =>
  waLink('', `${listing.title} · ${formatPrice(listing.price)}\n${listing.url}`);

/** MIS-A11. */
export const ratingRequestLink = (sale: { title: string; url: string }) =>
  waLink('', `¡Gracias por tu compra! ¿Me dejás una calificación por "${sale.title}"? ${sale.url}`);
