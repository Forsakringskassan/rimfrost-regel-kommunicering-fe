/*
 * The BFF contract comes from rimfrost-regel-kommunicering-bff-openapi (npm run generate:api) and
 * is exported here with readable names. The FE's own form types follow further down.
 */
import type { components } from "./generated/bff";

type Schemas = components["schemas"];

export type GetTaskResponse = Schemas["GetTaskResponse"];
export type Kund = Schemas["Kund"];
export type Ersattning = Schemas["Ersattning"];
export type UpdateErsattning = Schemas["UpdateErsattning"];
/** Body of PATCH /api/task/{handlaggningId}. */
export type PatchTaskRequest = Schemas["PatchTaskRequest"];
/** Body of PATCH /api/task/{handlaggningId}/kommuniceringsutfall. */
export type PatchKommuniceringsutfallRequest =
  Schemas["PatchKommuniceringsutfallRequest"];
export type GetUppgiftsbeskrivningResponse =
  Schemas["GetUppgiftsbeskrivningResponse"];

// Values for code that needs them at runtime; satisfies keeps them in step with the contract.
export type Beslutsutfall = Schemas["Beslutsutfall"];
export const Beslutsutfall = {
  JA: "JA",
  NEJ: "NEJ",
  FU: "FU",
} as const satisfies Record<Beslutsutfall, Beslutsutfall>;

/**
 * The rule service answers `done` with 422 until one is registered.
 * AccepteratBestridande gives the regel's utfall NEJ, the other two JA.
 */
export type Kommuniceringsutfall = Schemas["Kommuniceringsutfall"];
export const Kommuniceringsutfall = {
  NEKAT_BESTRIDANDE: "NekatBestridande",
  ACCEPTERAT_BESTRIDANDE: "AccepteratBestridande",
  KUND_ACCEPTERAT: "KundAccepterat",
} as const satisfies Record<string, Kommuniceringsutfall>;

/**
 * One ersättning as the form edits it. Numbers and dates are kept as the
 * strings the fields bind, and only parsed when a request is built, so a
 * half-typed value is never coerced into something the handläggare did not
 * write.
 */
export interface ErsattningRad {
  ersattningId: string;
  ersattningstyp: string;
  omfattningProcent: string;
  belopp: string;
  berakningsgrund: string;
  from: string;
  tom: string;
  beslutsutfall: Beslutsutfall;
  avslagsanledning: string;
}

export interface KommuniceringFormular {
  ersattningar: ErsattningRad[];
  motivering: string;
  /**
   * Empty until the handläggare has picked one. GetTaskResponse does not carry
   * it, so it always starts empty.
   */
  kommuniceringsutfall: Kommuniceringsutfall | "";
}

/** Outcome of POST /api/task/{handlaggningId}/done. */
export const KlarmarkeraResultat = {
  /** 204: the task is closed. */
  KLAR: "KLAR",
  /** 401 or 403 on any call, or no token to send in the first place. */
  OBEHORIG: "OBEHORIG",
  /** Rejected by this app's own checks before anything was sent. */
  OGILTIG: "OGILTIG",
  /** Anything else: network failure, upstream error, a failed save. */
  FEL: "FEL",
} as const;

export type KlarmarkeraResultat =
  (typeof KlarmarkeraResultat)[keyof typeof KlarmarkeraResultat];
