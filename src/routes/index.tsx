import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { SearchBar, BottomSheet, Modal, PlaceCard, PlaceDetails, PlaceMeta, PlaceSummary, Button, Icon, Skeleton, InfoBanner, EmptyState, Toast, FixedNotice } from "@/design-system/elasmapeiam-library-4342f4";
import { START_CENTER, statusForKind, placeSubtitle, distanceMeters, formatDistance, type Place } from "@/data/mock-places";
import { placesInArea, type Area } from "@/lib/area";
import { fetchPlaces } from "@/data/places";
import { APP_DESCRIPTION, pageTitle } from "@/config/app";
import { directionsUrl, copyPlace, type ShareablePlace } from "@/lib/place-actions";
import { searchAddress, type GeoResult } from "@/lib/geocode";
import { AvaliarForm } from "@/components/avaliar/AvaliarForm";
import { LocateFixed } from "lucide-react";

const PlacesMap = lazy(() => import("@/components/map/PlacesMap"));

// Filtros saíram do mapa (21/11): sem oficinas no mapa, "Oficinas" não filtrava nada. Voltam quando houver oficinas.
const active: Filter[] = ["parking"];

/** Marca, neste navegador, que o aviso sobre as informações já apareceu uma vez. */

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: pageTitle("Mapa") },
      { name: "description", content: APP_DESCRIPTION },
      { property: "og:title", content: pageTitle("Mapa") },
      { property: "og:description", content: APP_DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

// Oficinas saíram do mapa (16/11): a validação não confirmou a dor. O filtro fica como "Em breve".
type Filter = "parking";
const kindsFor: Record<Filter, string[]> = { parking: ["safe", "unconfirmed", "closed"] };

function Index() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Área do mapa que a pessoa está vendo; com um lugar aberto, a lista fica congelada na área de antes.
  const [mapArea, setMapArea] = useState<Area | null>(null);
  const [frozenArea, setFrozenArea] = useState<Area | null>(null);
  const [fitAllKey] = useState(0); // "Ver todos" saiu em 08/12; o mapa ainda aceita o sinal, sem uso por enquanto.
  const [snap, setSnap] = useState<"peek" | "half" | "full">("peek");
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [geoDenied, setGeoDenied] = useState(false);
  const [showRelatosNotice, setShowRelatosNotice] = useState(false);
  const [center, setCenter] = useState({ position: START_CENTER, key: 0 });
  const [query, setQuery] = useState("");
  // Busca de endereço (Enter): resultados do Nominatim e o ponto escolhido.
  const [addr, setAddr] = useState<{ status: "idle" | "loading" | "done" | "error"; results: GeoResult[] }>({ status: "idle", results: [] });
  const [point, setPoint] = useState<GeoResult | null>(null);
  const addrAbort = useRef<AbortController | null>(null);
  const [user, setUser] = useState<[number, number] | null>(null);
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const [allPlaces, setAllPlaces] = useState<Place[]>([]);
  const [loadError, setLoadError] = useState(false);
  // "Contribuir" abre um painel (modal) com o lugar já escolhido; "Sugerir lugar" abre o mesmo painel sem lugar.
  const [avaliar, setAvaliar] = useState<{ lugar: Place | null; key: number } | null>(null);
  const openSuggest = () => setAvaliar(a => ({ lugar: null, key: (a?.key ?? 0) + 1 }));
  const avaliarButton = (p: Place) => <Button variant="primary" className="w-full border-0" onClick={() => setAvaliar(a => ({ lugar: p, key: (a?.key ?? 0) + 1 }))}>Contribuir</Button>;
  function notify(message: string) { setToast(previous => ({ message, key: (previous?.key ?? 0) + 1 })); }
  function routeTo(place: ShareablePlace) { window.open(directionsUrl(place), "_blank", "noopener,noreferrer"); }
  async function share(place: ShareablePlace) { notify(await copyPlace(place, navigator.clipboard) ? "Link copiado" : "Não deu para copiar. Tente de novo."); }
  const [desktop, setDesktop] = useState(false);
  useEffect(() => { const mq = window.matchMedia("(min-width: 992px)"); const on = () => setDesktop(mq.matches); on(); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); }, []);
  const cardRefs = useRef(new Map<string, HTMLDivElement>());
  useEffect(() => { if (desktop && selectedId) cardRefs.current.get(selectedId)?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [desktop, selectedId]);
  const sheetRef = useRef<HTMLDivElement>(null);
  // (09/12) Altura da busca no topo: o painel aberto por inteiro para logo abaixo dela.
  const topBarRef = useRef<HTMLDivElement>(null);
  const [topBarH, setTopBarH] = useState(76);
  useEffect(() => {
    const el = topBarRef.current; if (!el) return;
    const measure = () => setTopBarH(Math.ceil(el.getBoundingClientRect().height) + 8);
    measure(); const ro = new ResizeObserver(measure); ro.observe(el); return () => ro.disconnect();
  }, [desktop]);
  // (10/12) O painel avisa a altura final assim que começa a se mexer: o mapa e o "Sugerir lugar" andam junto com ele,
  // em vez de esperar o painel parar e pular depois.
  const [sheetH, setSheetH] = useState(136);

  useEffect(() => { let alive = true; fetchPlaces().then(r => { if (!alive) return; setAllPlaces(r.places); setLoadError(r.source === "error"); setLoading(false); }); return () => { alive = false; }; }, []);

  const places = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("pt-BR");
    return allPlaces.filter(p => (active.some(f => kindsFor[f].includes(p.kind))) && (!q || `${p.title} ${p.subtitle} ${p.address}`.toLocaleLowerCase("pt-BR").includes(q)));
  }, [allPlaces, query]);

  // Ordena pela distância até a usuária (se ela liberou a localização) ou até o centro inicial (Av. Paulista).
  const origin = point?.position ?? user ?? START_CENTER;
  const near: [number, number] | null = point?.position ?? user;
  const nearSuffix = point ? "daqui" : "de você";
  const subtitleFor = (p: Place) => placeSubtitle(p, near, nearSuffix);
  const sorted = useMemo(() => [...places].sort((a, b) => distanceMeters(origin, a.position) - distanceMeters(origin, b.position)), [places, origin]);
  // (17/12) Na lista, sem tipo de vaga: só a distância, quando houver ponto de partida. O tipo aparece no card aberto.
  const listSubtitleFor = (p: Place) => (near ? `${formatDistance(distanceMeters(near, p.position))} ${nearSuffix}` : "");
  const byName = query.trim().length > 0;
  const area = selectedId ? frozenArea : mapArea;
  const filteringByArea = !byName && area !== null;
  const visible = useMemo(() => placesInArea(sorted, area, { byName, selectedId }), [sorted, area, byName, selectedId]);
  const ordered = useMemo(() => { const s = visible.find(p => p.id === selectedId); return s ? [s, ...visible.filter(p => p !== s)] : visible; }, [visible, selectedId]);

  // Como no Google Maps: tocar no pin abre o lugar na metade da tela; tocar no mapa baixa o painel.
  function select(id: string) { if (!selectedId) setFrozenArea(mapArea); setSelectedId(id); setSnap("half"); }
  function closePlace() { setSelectedId(null); setSnap("peek"); }
  // (09/12) X pequeno no canto do painel: círculo de 32px, área de toque de 44px.
  const closeButton = <Button variant="icon" aria-label="Fechar e voltar à lista" title="Fechar" onClick={closePlace} className="relative size-8! bg-nevoa hover:bg-tinta/8 [&_svg]:size-4! after:absolute after:-inset-1.5 after:content-['']"><Icon name="X" /></Button>;
  const selected = !desktop && selectedId ? places.find(p => p.id === selectedId) ?? null : null;

  function locate() {
    const fallback = () => { setGeoDenied(true); setCenter(c => ({ position: START_CENTER, key: c.key + 1 })); setLocating(false); };
    if (!navigator.geolocation) return fallback();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => { setGeoDenied(false); setPoint(null); setUser([pos.coords.latitude, pos.coords.longitude]); setCenter(c => ({ position: [pos.coords.latitude, pos.coords.longitude], key: c.key + 1 })); setLocating(false); },
      fallback, { timeout: 8000 },
    );
  }

  function changeQuery(value: string) {
    setQuery(value);
    addrAbort.current?.abort();
    setAddr({ status: "idle", results: [] });
  }
  async function submitSearch() {
    const q = query.trim();
    if (q.length < 3) return;
    addrAbort.current?.abort();
    const controller = new AbortController();
    addrAbort.current = controller;
    setAddr({ status: "loading", results: [] });
    try {
      const results = await searchAddress(q, controller.signal);
      if (!controller.signal.aborted) setAddr({ status: "done", results });
    } catch {
      if (!controller.signal.aborted) setAddr({ status: "error", results: [] });
    }
  }
  function chooseAddress(r: GeoResult) {
    (document.activeElement as HTMLElement | null)?.blur(); // fecha o teclado no celular
    setPoint(r);
    setQuery("");
    setAddr({ status: "idle", results: [] });
    setSelectedId(null);
    setSnap("peek");
    setCenter(c => ({ position: r.position, key: c.key + 1 }));
  }
  function clearPoint() { setPoint(null); }

  const resultRow = "flex min-h-11 w-full flex-col items-start justify-center gap-1 px-4 py-2 text-left font-sans hover:bg-nevoa focus-visible:bg-nevoa focus-visible:outline-none";
  // (07/12) "Minha localização" fica ao lado da busca: as duas ações respondem "onde estou / para onde vou".
  // (17/12) Ativo = tinta (invertido), como o seu ponto no mapa. Sem lilás: só 5 cores.
  const usingLocation = locating || (user !== null && point === null);
  const locateButton = (
    <Button variant="icon" aria-label="Minha localização" title="Minha localização" aria-pressed={usingLocation} aria-busy={locating || undefined} onClick={locate}
      className={`size-12! shrink-0 shadow-location transition-colors [&_svg]:size-5 ${usingLocation ? "bg-tinta text-papel hover:bg-tinta/90" : "bg-papel"}`}>
      <LocateFixed size={20} strokeWidth={2} aria-hidden="true" />
    </Button>
  );
  const searchBox = (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <form role="search" className="min-w-0 flex-1" onSubmit={e => { e.preventDefault(); void submitSearch(); }}>
          <SearchBar value={query} enterKeyHint="search" onChange={e => changeQuery(e.target.value)} className="h-11!" />
        </form>
        {locateButton}
      </div>
      {addr.status === "idle" && query.trim().length >= 3 && (
        // Testadora buscou "Pedroso" e não viu nada: buscar endereço só acontecia com Enter.
        <div className="overflow-hidden rounded-input border border-nevoa bg-papel shadow-map-chip">
          <button type="button" className={resultRow} onClick={() => void submitSearch()}>
            <span className="flex items-center gap-2 text-body leading-body font-medium text-tinta"><Icon name="Search" className="size-4 shrink-0" />Buscar endereço “{query.trim()}”</span>
          </button>
        </div>
      )}
      {addr.status !== "idle" && (
        <div className="overflow-hidden rounded-input border border-nevoa bg-papel shadow-search" aria-live="polite">
          {addr.status === "loading" && <p className="px-4 py-3 font-sans text-subtitle leading-subtitle text-cinza">Procurando endereço…</p>}
          {addr.status === "error" && <p className="px-4 py-3 font-sans text-subtitle leading-subtitle text-cinza">Sem conexão com a busca de endereços. Tente de novo.</p>}
          {addr.status === "done" && addr.results.length === 0 && <p className="px-4 py-3 font-sans text-subtitle leading-subtitle text-cinza">Não achei esse endereço em São Paulo. Tente o nome completo da rua, ex.: Rua Pedroso de Morais.</p>}
          {addr.status === "done" && addr.results.length > 0 && (
            <ul aria-label="Endereços encontrados" className="divide-y divide-nevoa">
              {addr.results.map(r => (
                <li key={r.id}>
                  <button type="button" className={resultRow} onClick={() => chooseAddress(r)}>
                    <span className="flex items-center gap-2 text-body leading-body font-medium text-tinta"><Icon name="MapPin" className="size-4 shrink-0" />{r.label}</span>
                    {r.detail && <span className="pl-6 text-chip leading-chip text-cinza">{r.detail}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {point && addr.status === "idle" && (
        <div className="flex items-center gap-2 self-start rounded-pill border border-nevoa bg-papel py-1 pl-3 pr-1 font-sans text-chip leading-chip text-tinta">
          <Icon name="MapPin" className="size-4 shrink-0" /><span className="max-w-60 truncate">{point.label}</span>
          <button type="button" aria-label="Limpar endereço buscado" onClick={clearPoint} className="flex size-8 items-center justify-center rounded-pill transition-transform duration-160 ease-out-strong active:scale-[0.97] hover:bg-nevoa"><Icon name="X" className="size-4" /></button>
        </div>
      )}
    </div>
  );

  const label = loading ? "Carregando lugares" : loadError ? "Não conseguimos carregar os lugares"
    : filteringByArea ? (visible.length === 1 ? "1 nesta área" : `${visible.length} nesta área`)
    : places.length === 1 ? "1 lugar por aqui" : `${places.length} lugares por aqui`;
  const list = (<>
        {loading ? (
          [0, 1, 2].map(i => <PlaceCard key={i} loading title="" subtitle="" onExpandedChange={() => {}} />)
        ) : loadError ? (
          <EmptyState title="Não conseguimos carregar os lugares" action={<></>}>Confira sua internet e tente de novo em instantes.</EmptyState>
        ) : ordered.length === 0 && filteringByArea && places.length > 0 ? (
          <EmptyState title="Nenhum bicicletário nesta área" action={<></>}>Afaste o mapa ou busque outro endereço.</EmptyState>
        ) : ordered.length === 0 ? (
          <EmptyState title="Nada por aqui" action={<></>}>{query.trim().length >= 3 ? "Nenhum bicicletário com esse nome. Para ir até um endereço, aperte Enter (ou Buscar no teclado)." : "Nenhum lugar corresponde aos filtros. Tente mudar a busca ou os filtros."}</EmptyState>
        ) : (
          // (08/12) Sem "Ver todos": a ciclista procura o destino dela, não a lista inteira.
          // (17/12) Linhas com divisória numa superfície só, no lugar de um cartão por lugar.
          <div className="divide-y divide-nevoa">{ordered.map(p => (
            <PlaceCard key={p.id} ref={el => { if (el) cardRefs.current.set(p.id, el); else cardRefs.current.delete(p.id); }} title={p.title} subtitle={p.id === selectedId ? subtitleFor(p) : listSubtitleFor(p)} status={p.status ?? statusForKind[p.kind]} {...(p.statusLabel ? { statusLabel: p.statusLabel } : {})} address={p.address} {...(p.access ? { access: p.access } : {})} {...(p.bring ? { bring: p.bring } : {})} {...(p.hours ? { hours: p.hours } : {})}
              criteria={p.criteria} attention={p.attention ?? []}
              confirmations={p.confirmations} {...(p.lastConfirmed ? { lastConfirmed: p.lastConfirmed } : {})}
              onRoute={() => routeTo(p)} onShare={() => share(p)} actions={avaliarButton(p)}
              expanded={p.id === selectedId} onExpandedChange={open => (open ? select(p.id) : setSelectedId(null))} />
          ))}</div>
        )}
  </>);
  const mapFallback = <Skeleton className="absolute inset-0 h-full rounded-none" />;

  const map = (
    <ClientOnly fallback={mapFallback}>
      <Suspense fallback={mapFallback}>
        <PlacesMap places={places} selectedId={selectedId} onSelect={select} onMapClick={() => setSelectedId(null)} center={center} searchPoint={point?.position ?? null} userPoint={user} bottomPadding={desktop ? 0 : sheetH} topPadding={76} onAreaChange={setMapArea} fitAllKey={fitAllKey} />
      </Suspense>
    </ClientOnly>
  );
  const toastEl = (<>
    {toast && <Toast key={toast.key} open onOpenChange={open => { if (!open) setToast(null); }}>{toast.message}</Toast>}
    {/* (10/12) Janela estreita (568px) no computador e título como o nome do lugar no card. */}
    <Modal open={avaliar !== null} onOpenChange={open => { if (!open) setAvaliar(null); }} size="small" titleVariant="place"
      title={avaliar?.lugar ? avaliar.lugar.title : "Sugerir lugar"}>
      {avaliar && <AvaliarForm key={avaliar.key} lugar={avaliar.lugar}
        onSent={() => { setAvaliar(null); notify("Recebido! Sua contribuição aparece depois da revisão."); }} />}
    </Modal>
  </>);
  // "Sugerir lugar" (antes era um + sem texto, que parecia "adicionar ponto"). A localização foi para perto da busca (07/12).
  const mapActions = (className: string, style?: CSSProperties) => (
    <div role="group" aria-label="Ações do mapa" className={`flex flex-col items-end gap-3 ${className}`} style={style}>
      <Button variant="primary" onClick={openSuggest} className="h-10! gap-2 rounded-pill border-0 bg-tinta px-4 font-sans text-subtitle leading-subtitle font-semibold text-papel shadow-fab hover:bg-tinta/90">
        <Icon name="Plus" className="size-4" />Sugerir lugar
      </Button>
    </div>
  );
  // (17/12) Aviso "informações enviadas por ciclistas" só pelo ⓘ ao lado do título (não abre sozinho).
  const relatosInfoButton = (
    <button type="button" aria-label="Sobre as informações do mapa" title="Sobre as informações do mapa" aria-expanded={showRelatosNotice} aria-controls="aviso-relatos"
      onClick={() => setShowRelatosNotice(v => !v)}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-pill text-cinza transition-transform duration-160 ease-out-strong active:scale-[0.97] hover:bg-nevoa focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta">
      <Icon name="Info" className="size-4" />
    </button>
  );
  const relatosNotice = showRelatosNotice && <FixedNotice id="aviso-relatos" variant="info">Informações enviadas por ciclistas, com a data do último relato. Confira no local.</FixedNotice>;
  const banners = (<>
    {geoDenied && <InfoBanner title="Não conseguimos sua localização" onDismiss={() => setGeoDenied(false)}>Mostrando a região da Av. Paulista. Libere a localização no navegador para ver lugares perto de você.</InfoBanner>}
  </>);

  if (desktop) {
    // (07/12) Sem o menu lateral (rail): "Explorar" era a única tela e "Sugerir lugar" já está no mapa.
    return (
      <div className="relative flex h-dvh w-full overflow-hidden bg-nevoa text-tinta">
        <section aria-label={label} className="flex w-100 shrink-0 flex-col overflow-y-auto border-r border-nevoa bg-papel px-6 py-6">
          <header className="mb-2 flex flex-wrap items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-1"><h2 className="font-sans text-subtitle leading-subtitle font-semibold text-cinza">{label}</h2>{relatosInfoButton}</div></header>
          <div className="flex flex-col gap-3 [&>*]:shrink-0">
            {relatosNotice}
            {list}
          </div>
        </section>
        <main className="relative min-w-0 flex-1">
          {map}
          <div className="absolute left-4 right-4 top-4 z-10 flex max-w-130 flex-col gap-3 pointer-events-none [&>*]:pointer-events-auto">
            {searchBox}
            {banners}
          </div>
          {mapActions("absolute bottom-6 right-6 z-10")}
        </main>
        {toastEl}
      </div>
    );
  }

  return (
    <main className="relative mx-auto h-dvh w-full max-w-md md:max-w-none overflow-hidden bg-nevoa">
      <ClientOnly fallback={mapFallback}>
        <Suspense fallback={mapFallback}>
          <PlacesMap places={places} selectedId={selectedId} onSelect={select} onMapClick={() => setSnap("peek")} center={center} searchPoint={point?.position ?? null} userPoint={user} bottomPadding={sheetH} topPadding={76} onAreaChange={setMapArea} fitAllKey={fitAllKey} />
        </Suspense>
      </ClientOnly>

      {/* (10/12) No app instalado no iPhone, a busca fica abaixo do entalhe/relógio. */}
      <div ref={topBarRef} className="absolute inset-x-0 top-0 z-10 flex flex-col gap-3 pt-[max(16px,env(safe-area-inset-top))] pointer-events-none [&>*]:pointer-events-auto">
        <div className="px-4">{searchBox}</div>
        {geoDenied && (
          <div className="px-4">
            <InfoBanner title="Não conseguimos sua localização" onDismiss={() => setGeoDenied(false)}>
              Mostrando a região da Av. Paulista. Libere a localização no navegador para ver lugares perto de você.
            </InfoBanner>
          </div>
        )}
      </div>

      {/* (10/12) Sobe e desce junto com o painel (mesma curva e tempo), por transform. */}
      {mapActions(`absolute bottom-0 right-4 z-10 transition-transform duration-400 ease-drawer motion-reduce:transition-none ${snap === "full" ? "invisible" : ""}`, { transform: `translateY(${-(sheetH + 16)}px)` })}

      <BottomSheet ref={sheetRef} placement="static" snap={snap} onSnapChange={setSnap} onHeightChange={setSheetH} label={selected ? selected.title : label} scrollResetKey={selectedId} topInset={topBarH} headerGap={selected ? "tight" : "default"} className="z-20 md:mx-auto md:max-w-120"
        {...(selected ? { header: (
          <PlaceSummary title={selected.title} subtitle={subtitleFor(selected)} status={selected.status ?? statusForKind[selected.kind]} {...(selected.statusLabel ? { statusLabel: selected.statusLabel } : {})}
            confirmations={selected.confirmations} {...(selected.lastConfirmed ? { lastConfirmed: selected.lastConfirmed } : {})} showMeta={false}
            actions={closeButton} />
        ) } : { header: (
          // (17/12) Só o título e o ⓘ: sem "Perto da Av. Paulista".
          <header className="flex items-center gap-1">
            <h2 className="min-w-0 truncate font-sans text-subtitle leading-subtitle font-semibold text-cinza">{label}</h2>{relatosInfoButton}
          </header>
        ) })}>
        {selected ? (<>
          {/* (09/12) Só o nome fica fixo; tipo e confirmação rolam com o conteúdo, como numa página. */}
          <PlaceMeta subtitle={subtitleFor(selected)} status={selected.status ?? statusForKind[selected.kind]} {...(selected.statusLabel ? { statusLabel: selected.statusLabel } : {})} confirmations={selected.confirmations} {...(selected.lastConfirmed ? { lastConfirmed: selected.lastConfirmed } : {})} />
          <PlaceDetails criteria={selected.criteria} attention={selected.attention ?? []} address={selected.address} {...(selected.access ? { access: selected.access } : {})} {...(selected.bring ? { bring: selected.bring } : {})} {...(selected.hours ? { hours: selected.hours } : {})} confirmations={selected.confirmations}
            onRoute={() => routeTo(selected)} onShare={() => share(selected)} actions={avaliarButton(selected)} />
          {/* (17/12) Sem "Outros nesta área": uma faixa separa o lugar aberto da lista. */}
          {visible.length > 1 && <hr aria-hidden="true" className="-mx-4 mt-2 border-0 border-t-8 border-nevoa" />}
          <div className="divide-y divide-nevoa">{visible.filter(p => p.id !== selected.id).map(p => (
            <PlaceCard key={p.id} title={p.title} subtitle={listSubtitleFor(p)} status={p.status ?? statusForKind[p.kind]} {...(p.statusLabel ? { statusLabel: p.statusLabel } : {})}
              confirmations={p.confirmations} {...(p.lastConfirmed ? { lastConfirmed: p.lastConfirmed } : {})}
              expanded={false} onExpandedChange={open => { if (open) select(p.id); }} />
          ))}</div>
        </>) : (<>
          {relatosNotice}
          {list}
        </>)}
      </BottomSheet>
      {toastEl}
    </main>
  );
}

