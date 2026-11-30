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
  /** Filename of the owner's original audio clip in DATA_DIR/audio, if recorded. */
  audio?: string;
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

export interface RelayMessage {
  id: string;
  createdAt: string;
  visitorLang: LangCode;
  /** What the visitor said, in their language. */
  question: string;
  /** The question translated into the owner's language. */
  questionOwner: string;
  questionEn: string;
  audio?: string;
  reply?: {
    createdAt: string;
    /** Owner's reply in the owner's language. */
    text: string;
    /** Reply translated into the visitor's language. */
    textVisitor: string;
    audio?: string;
  };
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
  relay: RelayMessage[];
  visitorLog: VisitorLogEntry[];
  emergency: EmergencyState;
  isDemo?: boolean;
}

/** The subset of a home that is safe to send to an anonymous visitor. */
export type PublicHome = Omit<Home, "relay" | "visitorLog" | "emergency"> & {
  emergencyActive: boolean;
};

export function toPublicHome(h: Home): PublicHome {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { relay, visitorLog, emergency, ...rest } = h;
  return { ...rest, emergencyActive: emergency.active };
}
