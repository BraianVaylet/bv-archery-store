/** Todo código de área argentino empieza con 11, 2 o 3. */
const NATIONAL_NUMBER = /^(?:11|[23]\d)\d{8}$/;

/**
 * De lo que escribe la gente a `+549` y 10 dígitos, que es lo que necesita WhatsApp.
 * Devuelve `null` si no se puede saber con certeza qué número es.
 *
 * Un fijo no se distingue de un celular: el plan de numeración usa la misma forma para los dos.
 */
export function normalizePhone(input: string): string | null {
  const typed = input.replace(/\p{Cf}/gu, '').trim();
  if (!/^\+?[\d\s().\p{Pd}]+$/u.test(typed)) return null;

  const digits = typed.replace(/\D/g, '');
  const international = typed.startsWith('+') || digits.startsWith('00');
  const withCountry = digits.replace(/^00/, '');
  if (international && !withCountry.startsWith('54')) return null;

  // Ningún código de área empieza con 5, 9 o 0: acá solo pueden ser el país, el 9 y el 0 de larga distancia.
  const national = withoutMobilePrefix(
    withCountry.replace(/^54/, '').replace(/^9/, '').replace(/^0/, ''),
  );
  return national && NATIONAL_NUMBER.test(national) ? `+549${national}` : null;
}

/**
 * Saca el 15 que se intercala entre el código de área y el número.
 *
 * Recibe solo dígitos, ya sin país, 9 ni 0. Con código de área de 2, 3 o 4 dígitos, área y número
 * suman siempre 10; con el 15 en el medio, 12.
 *
 *   291 15 4567890  →  2914567890
 *
 * Devuelve `null` si no hay certeza de dónde está el 15.
 */
function withoutMobilePrefix(digits: string): string | null {
  if (digits.length === 10) return digits;
  if (digits.length !== 12) return null;

  // El 11 es el único código de área de 2 dígitos. Los de 3 y 4 no se confunden: un 15 después del
  // tercer dígito deja un 5 en el lugar donde tendría que empezar el otro.
  const areaLength = digits.startsWith('11') ? 2 : digits.startsWith('15', 3) ? 3 : 4;
  if (!digits.startsWith('15', areaLength)) return null;
  return digits.slice(0, areaLength) + digits.slice(areaLength + 2);
}
