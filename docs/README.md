# Documentación

| Documento | Responde |
|---|---|
| [`FUNCIONAL.md`](FUNCIONAL.md) | Qué hace la plataforma, para quién y con qué reglas |
| [`ARQUITECTURA.md`](ARQUITECTURA.md) | Cómo está armada |
| [`MODELO_DE_DATOS.md`](MODELO_DE_DATOS.md) | Tablas, permisos y reglas que cuida la base |
| [`API.md`](API.md) | Endpoints y catálogo de errores |
| [`SEGURIDAD.md`](SEGURIDAD.md) | Amenazas, controles y lista previa a cada versión |
| [`DISENO.md`](DISENO.md) | Tokens, componentes y cambios respecto de la maqueta |
| [`TESTING.md`](TESTING.md) | Qué se prueba, dónde y cómo |
| [`OPERACIONES.md`](OPERACIONES.md) | Entornos, publicación, copias e incidentes |
| [`adr/`](adr/README.md) | Por qué se eligió cada cosa |
| [`ACTION_PLAN.md`](ACTION_PLAN.md) | Qué sigue |
| [`BITACORA.md`](BITACORA.md) | Qué pasó |

Las reglas verificables están en [`../specs/`](../specs/README.md).

**Si dos documentos se contradicen,** el orden es: constitución, spec, `docs/`, código. Se corrige el que está mal en el mismo cambio y se anota en la bitácora.
