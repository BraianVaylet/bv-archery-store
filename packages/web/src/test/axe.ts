import axe from 'axe-core';

/** Lo que axe encuentra mal, en una línea por elemento. Una lista vacía es que está bien. */
export async function axeViolations(root: Element): Promise<string[]> {
  const { violations } = await axe.run(root, {
    rules: {
      // Sin estilos ni página completa no se pueden medir. Se prueban en el navegador.
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  return violations.flatMap(({ id, nodes }) => nodes.map(({ html }) => `${id}: ${html}`));
}
