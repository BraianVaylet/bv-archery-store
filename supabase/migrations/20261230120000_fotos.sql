-- Bucket privado de las fotos (ADR-004). Va acá y no en el panel para que los dos proyectos sean
-- iguales. `storage.objects` queda sin políticas: solo entra la API, con la clave secreta.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/webp', 'image/jpeg']);
