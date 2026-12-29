# 009 — Tests de base con PGlite

**Contexto.** Las reglas de acceso viven en la base: probarlas con dobles no prueba nada. Supabase local necesita Docker, que no está instalado en la máquina de desarrollo.

**Decisión.** Los tests aplican las migraciones reales sobre PGlite, que es Postgres corriendo dentro de Node. Un esquema `auth` mínimo reemplaza al de Supabase.

**Alternativas**

- **Docker y Supabase local.** Más fiel, más pesado. Se puede sumar después sin cambiar los tests.
- **Proyecto en la nube para tests.** Lento, compartido y consume el plan gratuito.

**Consecuencias.** Cada archivo de test tiene su propia base y corre en paralelo. No cubre el pooler, Auth ni Storage: eso va en `pnpm test:supabase`, a mano antes de cada versión. PGlite usa una sola conexión, así que las carreras entre dos transacciones también se prueban ahí.

La versión 0.6.3 trae Postgres 19 y Supabase corre 17: no usar en las migraciones nada posterior a 17. Las de `INF-3` se probaron en las dos.
