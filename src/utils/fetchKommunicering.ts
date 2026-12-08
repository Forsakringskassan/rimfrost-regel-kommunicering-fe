import { arObehorig, bffFetch, readJson, taskPath } from "./bffClient";
import { useKommuniceringStore } from "../stores/KommuniceringStore";
import { HAMTNING_MISSLYCKADES, OBEHORIG } from "../meddelanden";
import type { GetDataResponse } from "../types";

/**
 * Waits before each new try after a 403, rising, 10 s in all between the tries
 * (the calls themselves come on top) (KOMF-FR-01.8).
 * Right after a tilldelning the rule service has not yet heard of it from OUL
 * (over Kafka) and answers 403 until it has; seconds later the same call goes
 * through. A 403 that outlasts these waits is a real one.
 */
export const VANTETIDER_VID_403_MS = [500, 1000, 2000, 3000, 3500] as const;

/** Resolves after `ms`, or as soon as `signal` aborts. */
function vanta(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", avbryt);
      resolve();
    }, ms);
    function avbryt() {
      clearTimeout(timer);
      resolve();
    }
    signal?.addEventListener("abort", avbryt, { once: true });
  });
}

/**
 * GET /api/task/{handlaggningId} — the BFF's read, which answers with the rule
 * service's GetDataResponse. A GET all the way: frontend → BFF → rule service.
 *
 * Puts the kund in the store and returns the whole response for the component
 * to build its form from, or null when the load failed or was superseded.
 *
 * A 403 is tried again per VANTETIDER_VID_403_MS, with `loading` left on so the
 * loader keeps showing; a 401 (no token, or one not accepted) is reported at
 * once, since waiting does not change it.
 *
 * Pass `signal` when the load can be superseded: the store is the host's Pinia
 * singleton, so an aborted call must leave `loading` and `error` to whoever
 * replaced it.
 */
export async function fetchKommunicering(
  handlaggningId: string,
  signal?: AbortSignal,
): Promise<GetDataResponse | null> {
  const store = useKommuniceringStore();
  store.loading = true;

  try {
    let response = await hamta(handlaggningId, signal);
    for (const vantetid of VANTETIDER_VID_403_MS) {
      if (response.status !== 403 || signal?.aborted) {
        break;
      }
      // The refused body is never read; let it go before trying again.
      response.body?.cancel().catch(() => {});
      await vanta(vantetid, signal);
      if (signal?.aborted) {
        return null;
      }
      response = await hamta(handlaggningId, signal);
    }
    if (arObehorig(response)) {
      if (!signal?.aborted) {
        store.error = OBEHORIG;
      }
      return null;
    }
    const data = await readJson<GetDataResponse>(response);
    if (signal?.aborted) {
      return null;
    }
    if (!data || !Array.isArray(data.ersattningar)) {
      throw new Error("Invalid response format from BFF");
    }
    store.error = null;
    store.kund = data.kund ?? null;
    return data;
  } catch (error) {
    if (signal?.aborted) {
      return null;
    }
    console.error("Error fetching kommunicering:", error);
    store.error = HAMTNING_MISSLYCKADES;
    return null;
  } finally {
    if (!signal?.aborted) {
      store.loading = false;
    }
  }
}

function hamta(handlaggningId: string, signal?: AbortSignal): Promise<Response> {
  return bffFetch(taskPath(handlaggningId), {
    method: "GET",
    headers: { Accept: "application/json" },
    signal,
  });
}
