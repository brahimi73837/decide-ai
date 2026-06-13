import { uid } from "../domain/factory";
import { Decision, DecisionSummary } from "../domain/types";
import { DecisionStore, toSummary } from "./DecisionStore";

const INDEX_KEY = "decideai:index";
const ITEM_PREFIX = "decideai:decision:";

/**
 * localStorage-backed store. SSR-safe (no-ops without `window`) and tolerant of
 * quota/private-mode failures: when persistence is unavailable it keeps an
 * in-memory fallback so the app stays usable (edits just won't survive reload).
 */
export class LocalStorageStore implements DecisionStore {
  private memory = new Map<string, Decision>();
  private memoryOnly = false;

  private ls(): Storage | null {
    if (this.memoryOnly) return null;
    try {
      if (typeof window === "undefined" || !window.localStorage) return null;
      // Probe — Safari private mode throws on setItem.
      const probe = "decideai:probe";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      return window.localStorage;
    } catch {
      this.memoryOnly = true;
      return null;
    }
  }

  private readIndex(ls: Storage): string[] {
    try {
      const raw = ls.getItem(INDEX_KEY);
      const ids = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  }

  private writeIndex(ls: Storage, ids: string[]): void {
    ls.setItem(INDEX_KEY, JSON.stringify(ids));
  }

  async list(): Promise<DecisionSummary[]> {
    const ls = this.ls();
    if (!ls) {
      return [...this.memory.values()]
        .map(toSummary)
        .sort((a, b) => b.updatedAt - a.updatedAt);
    }
    const ids = this.readIndex(ls);
    const out: DecisionSummary[] = [];
    for (const id of ids) {
      const d = await this.get(id);
      if (d) out.push(toSummary(d));
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async get(id: string): Promise<Decision | null> {
    const ls = this.ls();
    if (!ls) return this.memory.get(id) ?? null;
    try {
      const raw = ls.getItem(ITEM_PREFIX + id);
      return raw ? (JSON.parse(raw) as Decision) : null;
    } catch {
      return null;
    }
  }

  async save(decision: Decision): Promise<void> {
    const ls = this.ls();
    if (!ls) {
      this.memory.set(decision.id, decision);
      return;
    }
    try {
      ls.setItem(ITEM_PREFIX + decision.id, JSON.stringify(decision));
      const ids = this.readIndex(ls);
      if (!ids.includes(decision.id)) {
        ids.push(decision.id);
        this.writeIndex(ls, ids);
      }
    } catch {
      // Quota or serialization failure — fall back to memory so the UI survives.
      this.memoryOnly = true;
      this.memory.set(decision.id, decision);
    }
  }

  async remove(id: string): Promise<void> {
    const ls = this.ls();
    if (!ls) {
      this.memory.delete(id);
      return;
    }
    try {
      ls.removeItem(ITEM_PREFIX + id);
      this.writeIndex(ls, this.readIndex(ls).filter((x) => x !== id));
    } catch {
      this.memory.delete(id);
    }
  }

  async duplicate(id: string): Promise<Decision | null> {
    const original = await this.get(id);
    if (!original) return null;
    const now = Date.now();
    // structuredClone for a deep, independent copy (no shared score objects).
    const copy: Decision = {
      ...structuredClone(original),
      id: uid(),
      name: `${original.name} (copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await this.save(copy);
    return copy;
  }
}

/** Default singleton used by the app. */
export const decisionStore: DecisionStore = new LocalStorageStore();
