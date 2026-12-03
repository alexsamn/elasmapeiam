-- Confirma 3 lugares da região da Paulista com base em visita de ~3 meses atrás.
-- A data é aproximada (início de set/2026); o app mostra só "Confirmado há N meses".
-- Só altera lugares que ainda estão como 'desconhecido' (pode rodar de novo sem efeito).

update public.lugares
set status = 'funcionando',
    confirmacoes = greatest(confirmacoes, 1),
    ultima_confirmacao = timestamptz '2026-09-03 12:00:00-03'
where status = 'desconhecido'
  and nome in (
    'Bicicletario Conjunto nacional',
    'Shopping Frei Caneca',
    'Shopping Cidade São Paulo'
  );
