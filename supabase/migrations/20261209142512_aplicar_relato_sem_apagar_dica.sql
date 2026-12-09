-- 09/12/2026: um relato aprovado não apaga mais o que já estava no lugar.
-- Antes, os critérios novos eram juntados com "||": o texto mais novo substituía o antigo
-- (no Sesc 24 de Maio, "pode ser usado mediante cadastro no Sesc" virou "Bicicletário dentro do Sesc").
-- Agora:
--   * sim / nao / gratuito / pago: o relato mais novo continua valendo (o lugar pode mudar);
--   * textos (dica_de_acesso, valor, horarios_de_lotacao): só entram se o lugar ainda não tiver;
--     para trocar um texto que já existe, a moderação edita o lugar à mão;
--   * o_que_levar (lista): junta os itens, sem repetir.
create or replace function public.aplicar_relato_aprovado()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare novos jsonb := '{}'::jsonb; k text; v jsonb; novo_status text; atual jsonb;
begin
  if new.status_moderacao = 'aprovado' and old.status_moderacao is distinct from 'aprovado'
     and new.lugar_id is not null and (new.ia_json is not null or new.situacao is not null) then
    select coalesce(criterios, '{}'::jsonb) into atual from public.lugares where id = new.lugar_id;
    for k, v in select * from jsonb_each(coalesce(new.ia_json->'criterios', '{}'::jsonb)) loop
      if v is null or v = 'null'::jsonb or v = '"nao_informado"'::jsonb or v = '[]'::jsonb then
        continue;
      end if;
      if jsonb_typeof(v) = 'array' then
        novos := novos || jsonb_build_object(k, (
          select coalesce(jsonb_agg(item order by ordem), '[]'::jsonb)
          from (
            select item, min(ordem) ordem
            from (
              select item, ordem from jsonb_array_elements(coalesce(atual->k, '[]'::jsonb)) with ordinality as a(item, ordem)
              union all
              select item, 1000 + ordem from jsonb_array_elements(v) with ordinality as b(item, ordem)
            ) todos
            group by item
          ) unicos));
      elsif k in ('dica_de_acesso', 'valor', 'horarios_de_lotacao')
            and atual ? k and atual->k <> 'null'::jsonb and coalesce(atual->>k, '') <> '' then
        continue;
      else
        novos := novos || jsonb_build_object(k, v);
      end if;
    end loop;
    novos := novos || coalesce(new.marcadores, '{}'::jsonb);
    if new.origem = 'importacao' then
      update public.lugares set criterios = criterios || novos where id = new.lugar_id;
    else
      novo_status := case
        when new.situacao in ('sim','ressalvas') then 'funcionando'
        when new.situacao in ('fechado','quebrado','nao_existe_mais') then new.situacao
        else new.ia_json->>'status' end;
      update public.lugares
         set criterios = criterios || novos,
             status = case when novo_status in ('funcionando','fechado','quebrado','nao_existe_mais') then novo_status else status end,
             confirmacoes = confirmacoes + 1,
             ultima_confirmacao = new.created_at
       where id = new.lugar_id;
    end if;
  end if;
  return new;
end; $function$;
