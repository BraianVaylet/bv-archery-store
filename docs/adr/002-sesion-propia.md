# 002 — Sesión propia sobre Supabase Auth

**Contexto.** Supabase Auth entrega un token de acceso de corta vida y uno de renovación. El acceso no se puede anular antes de que venza, y renovar con varias pestañas abiertas trae carreras.

**Decisión.** Supabase Auth verifica correo, contraseña y códigos. Cuando dice que sí, la API descarta sus tokens y crea una sesión propia: 32 bytes al azar en una cookie `HttpOnly`, con su SHA-256 en `app.sessions`.

**Alternativas**

- **Tokens de Supabase en cookies.** Menos tablas, pero no se cierra una sesión al instante y hay que manejar la renovación.
- **Autenticación completa propia.** Control total, a cambio de guardar contraseñas. No.

**Consecuencias.** Una consulta más por pedido, por clave primaria. Cerrar sesión y cambiar la contraseña tienen efecto inmediato. La base nunca guarda un valor que sirva para ingresar.
