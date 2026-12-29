# 010 — Dos monedas sin conversión

**Contexto.** Se publica en pesos o en dólares. Ordenar o filtrar por precio mezclando las dos no tiene sentido sin una cotización.

**Decisión.** No se convierte. Usar rango u orden de precio elige una moneda, pesos por defecto, y la pantalla avisa cuántas publicaciones quedaron afuera, con un toque para cambiar.

**Alternativas**

- **Convertir con una cotización.** En Argentina hay varias y elegir una es tomar partido por el vendedor. Suma una dependencia externa que puede fallar.
- **Mezclar los números.** US$ 350 aparecería como más barato que $ 285.000.

**Consecuencias.** Nadie ve un precio que el vendedor no puso. Comparar entre monedas queda a cargo del comprador.
