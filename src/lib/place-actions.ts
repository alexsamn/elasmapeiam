export interface ShareablePlace {
  title: string;
  address: string;
  position: [number, number];
}

export function directionsUrl(place: ShareablePlace): string {
  const [lat, lng] = place.position;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=bicycling`;
}

type SharingBrowser = Pick<Navigator, "share" | "clipboard">;

export async function sharePlace(place: ShareablePlace, browser: SharingBrowser): Promise<"shared" | "copied" | "cancelled"> {
  const url = directionsUrl(place);
  const text = `${place.title}\n${place.address}`;
  if (typeof browser.share === "function") {
    try {
      await browser.share({ title: place.title, text, url });
      return "shared";
    } catch (error) {
      if (typeof error === "object" && error !== null && "name" in error && error.name === "AbortError") return "cancelled";
    }
  }
  if (!browser.clipboard?.writeText) throw new Error("Clipboard unavailable");
  await browser.clipboard.writeText(`${text}\n${url}`);
  return "copied";
}
/** Texto copiado pelo botão "Copiar" do card: nome, endereço e link de rota (Google Maps). */
export function placeShareText(place: ShareablePlace): string {
  return `${place.title}\n${place.address}\n${directionsUrl(place)}`;
}

/**
 * (09/12) "Copiar" substitui o "Enviar" pelo WhatsApp: copia nome, endereço e link de rota,
 * e a pessoa cola onde quiser (WhatsApp, Telegram, nota). Devolve false se o navegador não deixar copiar.
 */
export async function copyPlace(place: ShareablePlace, clipboard: Pick<Clipboard, "writeText"> | undefined): Promise<boolean> {
  if (!clipboard?.writeText) return false;
  try {
    await clipboard.writeText(placeShareText(place));
    return true;
  } catch {
    return false;
  }
}
