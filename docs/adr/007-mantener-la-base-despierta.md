# 007 — Mantener la base despierta

**Contexto.** Supabase pausa los proyectos gratuitos con poca actividad en 7 días. El pedido era un cron gratuito en GitHub Actions cada 2 o 3 días.

**Lo que encontramos**

- La documentación oficial menciona «unas pocas consultas por día» como lo que suele alcanzar. Cada 2 o 3 días queda por debajo.
- Hay un caso reportado de aviso de pausa con una función trivial llamada varias veces por día.
- GitHub desactiva los cron de repos públicos tras 60 días sin actividad.

**Decisión.** GitHub Actions llama dos veces por día a `GET /api/keepalive`, que lee y escribe una tabla real. La API hace lo mismo cada 8 horas por su cuenta.

**Alternativas**

- **Cada 2 o 3 días, como el pedido.** Mismo costo, más riesgo.
- **Que el workflow se conecte directo a la base.** Obliga a guardar una credencial de la base en GitHub. No aporta nada sobre llamar a la API.
- **`pg_cron` dentro de la base.** Es actividad interna; no hay confirmación de que cuente.
- **Plan Pro.** La única garantía. US$ 25 por mes.

**Consecuencias.** Sin secretos en GitHub. El workflow también avisa si la app se cayó. Sigue sin ser una garantía: el procedimiento para reactivar está en [`OPERACIONES.md`](../OPERACIONES.md) §4.
