-- =====================================================================
-- Postproducción: archivar piezas terminadas o canceladas
--
-- Una pieza archivada sale del tablero y pasa a "Archivados", desde donde
-- se puede restaurar o eliminar. Las piezas aprobadas o canceladas hace más
-- de 30 días cuentan como archivadas aunque nadie lo haya hecho a mano.
-- Archivar no cambia lo que ve el cliente en Mis reservas.
-- =====================================================================

alter table trabajos add column if not exists archivado_en timestamptz;
