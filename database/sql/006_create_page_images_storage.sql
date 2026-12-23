-- Aplicada no Supabase em 2026-12-23, com aprovação da Fundadora.
-- Armazenamento privado das imagens das páginas.
-- Caminho de cada arquivo: <usuária>/<página>/<imagem>
-- Não altera nem apaga nenhum registro existente.
begin;

-- 1. Espaço privado: até 5 MiB por arquivo; somente PNG, JPEG e WebP.
insert into storage.buckets
    (id, name, public, file_size_limit, allowed_mime_types)
values (
    'page-images',
    'page-images',
    false,
    5242880,
    array['image/png', 'image/jpeg', 'image/webp']
);

-- 2. Cada conta enxerga somente os próprios arquivos.
--    auth.uid() fica fora de subconsulta de propósito: a política de
--    envio consulta esta mesma tabela para contar os arquivos.
create policy "page_images_select_own"
    on storage.objects for select to authenticated
    using (
        bucket_id = 'page-images'
        and (storage.foldername(name))[1] = auth.uid()::text
    );

-- 3. Envio somente para uma página da própria conta, até 200 imagens
--    por conta (no máximo cerca de 1 GB).
create policy "page_images_insert_own"
    on storage.objects for insert to authenticated
    with check (
        bucket_id = 'page-images'
        and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        and (storage.foldername(name))[1] = auth.uid()::text
        and exists (
            select 1
            from public.pages as pagina
            where pagina.id::text = (storage.foldername(objects.name))[2]
              and pagina.user_id = auth.uid()
        )
        and (
            select count(*)
            from storage.objects as existente
            where existente.bucket_id = 'page-images'
              and (storage.foldername(existente.name))[1] = auth.uid()::text
        ) < 200
    );

-- Sem políticas de UPDATE e DELETE: pela aplicação, uma imagem guardada
-- não pode ser substituída nem apagada.

commit;
