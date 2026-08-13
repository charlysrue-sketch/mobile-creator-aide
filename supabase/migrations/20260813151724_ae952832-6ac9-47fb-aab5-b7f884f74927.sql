ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS group_key text,
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

UPDATE public.categories SET group_key = 'group.essentials', sort_order = v.ord
FROM (VALUES ('Vivienda',1),('Servicios',2),('Alimentación',3),('Transporte',4),('Salud',5)) AS v(n,ord)
WHERE categories.name = v.n AND categories.type = 'expense';

UPDATE public.categories SET group_key = 'group.lifestyle', sort_order = v.ord
FROM (VALUES ('Restaurantes',1),('Ocio',2),('Compras',3),('Viajes',4)) AS v(n,ord)
WHERE categories.name = v.n AND categories.type = 'expense';

UPDATE public.categories SET group_key = 'group.financial', sort_order = v.ord
FROM (VALUES ('Ahorros',1),('Inversiones gasto',2),('Deudas',3),('Seguros',4)) AS v(n,ord)
WHERE categories.name = v.n AND categories.type = 'expense';