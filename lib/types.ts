import type { LangCode } from "./languages";

export type VisitorTag = "delivery" | "house_help" | "all";

/** Text keyed by language code. Always contains the owner's language. */
export type Localized = Partial<Record<LangCode, string>>;

export interface Step {
  step_no: number;
  /** Landmark exactly as the owner said it (proper noun, never "corrected"). */
  landmark: string;
  action: string;
  distance_hint: string;
  /** Full spoken sentence for this step, keyed by language (owner's language + cached translations). */
  text: Localized;
  /** Filename of the owner's original recording in DATA_DIR/audio, if recorded. */
  audio?: string;
  /** Approximate span (seconds) of this step inside the owner's recording. */
  audioStart?: number;
  audioEnd?: number;
  /** Exact words from the transcript this step came from (used to locate the audio span). */
  quote?: string;
}

export interface Door {
  gate: string;
  floor: string;
  flat: string;
  notes: string;
}

export interface Rule {
  id: string;
  text: Localized;
  important: boolean;
  tags: VisitorTag[];
  audio?: string;
}

/**
 * One push-to-talk message between a visitor and the owner. Messages are grouped
 * into a thread per visitorId. Each is stored in both languages so either side
 * can read and hear it.
 */
export interface RelayMessage {
  id: string;
  visitorId: string;
  from: "visitor" | "owner";
  /** "question" = the assistant was unsure and asked the owner; "talk" = direct talk to owner. */
  kind: "question" | "talk";
  createdAt: string;
  visitorLang: LangCode;
  /** Text in the speaker's own language. */
  text: string;
  textOwner: string;
  textVisitor: string;
  /** Speaker's original audio clip, if recorded. */
  audio?: string;
}

export type RuleCheckResult = "understood" | "not_confirmed";

export interface VisitorLogEntry {
  id: string;
  at: string;
  visitorLang: LangCode;
  mode: "normal" | "emergency";
  event: "opened" | "arrived" | "rule_check";
  ruleId?: string;
  result?: RuleCheckResult;
  note?: string;
}

export interface EmergencyState {
  active: boolean;
  startedAt?: string;
  /** Last reported driver position once within 200 m. */
  near?: { distanceM: number; at: string };
}

export interface Home {
  id: string;
  createdAt: string;
  ownerName: string;
  ownerLang: LangCode;
  label: string;
  pin: { lat: number; lng: number } | null;
  steps: Step[];
  door: Door;
  rules: Rule[];
  /** One-line door summary ("2nd floor, flat 204. Lift on the left.") by language. */
  doorText: Localized;
  relay: RelayMessage[];
  visitorLog: VisitorLogEntry[];
  emergency: EmergencyState;
  isDemo?: boolean;
  /** Secret that unlocks the owner dashboard and owner-only API calls. Never sent to visitors. */
  ownerKey?: string;
}

/** The subset of a home that is safe to send to an anonymous visitor. */
export type PublicHome = Omit<Home, "relay" | "visitorLog" | "emergency" | "ownerKey"> & {
  emergencyActive: boolean;
};

export function toPublicHome(h: Home): PublicHome {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { relay, visitorLog, emergency, ownerKey, ...rest } = h;
  return { ...rest, emergencyActive: emergency.active };
}

/** The full home for the owner's own dashboard, minus the secret itself. */
export type OwnerHome = Omit<Home, "ownerKey">;

export function toOwnerHome(h: Home): OwnerHome {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { ownerKey, ...rest } = h;
  return rest;
}
