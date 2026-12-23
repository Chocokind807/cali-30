/* =========================================================================
   CALI—30 STATE & DOMAIN HELPERS (Zero Circular Dependencies)
   ========================================================================= */
import { PALETTE, CURRICULUM, dayKey } from "./data.js";

export const DEFAULT_ROOM_CODE = "SQUAD-067";

    const RECENT_ROOMS_KEY = "cali30_recent_rooms";

    function sanitizeRoom(raw) {
      const cleaned = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 22);
      return cleaned || DEFAULT_ROOM_CODE;
    }

    function resolveInitialRoomCode() {
      try {
        const params = new URLSearchParams(window.location.search);
        const q = params.get("room");
        if (q && q.trim()) return sanitizeRoom(q);
      } catch (_) {}
      try {
        const m = window.location.hash.match(/room=([A-Za-z0-9_-]+)/i);
        if (m && m[1]) return sanitizeRoom(m[1]);
      } catch (_) {}
      return DEFAULT_ROOM_CODE;
    }

    function syncRoomToUrl(code) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("room", code);
        url.hash = "";
        if (window.history && typeof window.history.replaceState === "function") {
          window.history.replaceState(null, "", url.toString());
        }
      } catch (_) {
        try {
          window.location.hash = `room=${encodeURIComponent(code)}`;
        } catch (__) {}
      }
    }

    function readActiveMemberPref(code) {
      try {
        return window.localStorage.getItem(`cali30_active_member_${sanitizeRoom(code)}`) || "m1";
      } catch (_) {
        return "m1";
      }
    }

    function writeActiveMemberPref(code, memberId) {
      try {
        window.localStorage.setItem(`cali30_active_member_${sanitizeRoom(code)}`, String(memberId));
      } catch (_) {}
    }

    function readRecentRooms() {
      try {
        const raw = window.localStorage.getItem(RECENT_ROOMS_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        if (Array.isArray(arr)) return [...new Set(arr.map(sanitizeRoom))];
      } catch (_) {}
      return [];
    }

    function roomCacheKey(code) {
      return `cali30_cache_${sanitizeRoom(code)}`;
    }

    function readCachedRoom(code) {
      try {
        const raw = window.localStorage.getItem(roomCacheKey(code));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return normalizeRoom(parsed, code);
      } catch (_) {
        return null;
      }
    }

    function writeCachedRoom(code, snapshot) {
      try {
        if (!snapshot) return;
        const clean = sanitizeRoom(code);
        window.localStorage.setItem(roomCacheKey(clean), JSON.stringify(serializeSafe(snapshot)));
      } catch (_) {}
    }

    function touchRecentRoom(code) {
      const clean = sanitizeRoom(code);
      try {
        const list = readRecentRooms().filter(c => c !== clean);
        list.unshift(clean);
        window.localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(list.slice(0, 8)));
      } catch (_) {}
    }

    function serializeSafe(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    function createCleanRoom(code) {
      const now = Date.now();
      return {
        roomCode: sanitizeRoom(code),
        createdAt: now,
        updatedAt: now,
        revision: 1,
        members: [
          { id: "m1", name: "Me", color: PALETTE[0] }
        ],
        progress: {},
        dayOverrides: {}
      };
    }

    function createSampleRoom(code) {
      const now = Date.now();
      return {
        roomCode: sanitizeRoom(code),
        createdAt: now,
        updatedAt: now,
        revision: 1,
        members: [
          { id: "m1", name: "Me", color: PALETTE[0] },
          { id: "m2", name: "Alex", color: PALETTE[1] },
          { id: "m3", name: "Sam", color: PALETTE[2] }
        ],
        progress: {
          m1: {
            d1: { completedIds: ["d1_1", "d1_2", "d1_3", "d1_4"], difficulty: "Breeze", note: "Clean baseline. Push-ups felt crisp, paced the Russian twists.", noteUpdatedAt: now - 172800000 },
            d2: { completedIds: ["d2_1", "d2_2", "d2_3", "d2_4"], difficulty: "Solid", note: "Sumo squats opened up the hips nicely; 1s pause adds real tension.", noteUpdatedAt: now - 86400000 },
            d3: { completedIds: ["d3_1", "d3_2"], difficulty: "Tough", note: "3s negatives burning already — finishing core sets tonight.", noteUpdatedAt: now - 3600000 }
          },
          m2: {
            d1: { completedIds: ["d1_1", "d1_2", "d1_3", "d1_4"], difficulty: "Solid", note: "Done before work. Leg raises were the toughest part.", noteUpdatedAt: now - 170000000 },
            d2: { completedIds: ["d2_1", "d2_2", "d2_3", "d2_4"], difficulty: "Solid", note: "Kept rests strictly at 45s across all four movements.", noteUpdatedAt: now - 82000000 },
            d3: { completedIds: ["d3_1", "d3_2", "d3_3", "d3_4"], difficulty: "Brutal", note: "Pulse squats cooked my quads. 3/3 days locked in.", noteUpdatedAt: now - 1800000 }
          },
          m3: {
            d1: { completedIds: ["d1_1", "d1_2", "d1_3", "d1_4"], difficulty: "Breeze", note: "Great start squad, see you tomorrow.", noteUpdatedAt: now - 168000000 },
            d2: { completedIds: ["d2_1", "d2_2", "d2_3"], difficulty: "Tough", note: "Three down, hitting the last Russian twists after dinner.", noteUpdatedAt: now - 78000000 }
          }
        },
        dayOverrides: {}
      };
    }

    function normalizeRoom(raw, fallbackCode) {
      if (!raw || typeof raw !== "object" || !Array.isArray(raw.members) || raw.members.length === 0) {
        return null;
      }
      const now = Date.now();
      const members = raw.members
        .filter(m => m && m.id && m.name)
        .map((m, i) => ({
          id: String(m.id),
          name: String(m.name).slice(0, 24),
          color: typeof m.color === "string" && m.color ? m.color : PALETTE[i % PALETTE.length]
        }));
      if (members.length === 0) return null;

      const progress = {};
      if (raw.progress && typeof raw.progress === "object") {
        for (const [mid, days] of Object.entries(raw.progress)) {
          if (!days || typeof days !== "object") continue;
          progress[mid] = {};
          for (const [dk, entry] of Object.entries(days)) {
            if (!entry || typeof entry !== "object") continue;
            progress[mid][dk] = {
              completedIds: Array.isArray(entry.completedIds) ? [...new Set(entry.completedIds.map(String))] : [],
              difficulty: typeof entry.difficulty === "string" ? entry.difficulty : "",
              note: typeof entry.note === "string" ? entry.note : "",
              noteUpdatedAt: Number(entry.noteUpdatedAt) || 0
            };
          }
        }
      }

      const dayOverrides = {};
      if (raw.dayOverrides && typeof raw.dayOverrides === "object") {
        for (const [dk, ov] of Object.entries(raw.dayOverrides)) {
          if (!ov || typeof ov !== "object") continue;
          dayOverrides[dk] = {
            order: Array.isArray(ov.order) ? ov.order.map(String) : [],
            removedIds: Array.isArray(ov.removedIds) ? [...new Set(ov.removedIds.map(String))] : [],
            added: Array.isArray(ov.added)
              ? ov.added
                  .filter(a => a && a.id && a.name)
                  .map(a => ({ id: String(a.id), name: String(a.name), reps: String(a.reps || "") }))
              : []
          };
        }
      }

      return {
        roomCode: sanitizeRoom(raw.roomCode || fallbackCode),
        createdAt: Number(raw.createdAt) || now,
        updatedAt: Number(raw.updatedAt) || now,
        revision: Math.max(1, Number(raw.revision) || 1),
        members,
        progress,
        dayOverrides
      };
    }

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatClock(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

const initialRoomCode = resolveInitialRoomCode();

export const store = {
  prefs: {
    roomCode: initialRoomCode,
    activeMemberId: readActiveMemberPref(initialRoomCode),
    activeDay: 1,
    activeTab: "today",
    scheduleFilter: "all",
    libraryCategory: "all",
    libraryQuery: "",
    skilltreeCategory: "all",
    skilltreeTier: "all",
    skilltreeQuery: "",
    addTaskMode: "library",
    pickerCategory: "all",
    pickerQuery: "",
    chartMode: "cumulative",
    sortKey: "pct",
    sortDir: "desc"
  },
  roomData: createCleanRoom(initialRoomCode),
  sync: {
    roomStatusNote: `Connecting to Supabase (${initialRoomCode})…`,
    isHydrated: false,
    writeInFlight: false,
    queuedSnapshot: null,
    lastFailedSnapshot: null,
    hasUnsavedLocalChanges: false,
    noteDebounceTimer: null,
    pollTimer: null,
    retryTimer: null,
    retryAttempt: 0,
    lastFocusRevalidateAt: 0,
    lastSavedAt: null,
    lastSyncError: "",
    syncState: "saving",
    activeRoomToken: 0,
    isOnline: (typeof navigator === "undefined" || navigator.onLine !== false),
  },
  ui: {
    expandedDay: null,
    hiddenMembers: new Set(),
    pickedFriendColor: PALETTE[1],
    restoreHighlightId: null,
    stActiveNodeId: null,
    stCloseTimer: null,
  }
};

    function ensureActiveMember() {
      if (!Array.isArray(store.roomData.members) || store.roomData.members.length === 0) {
        store.roomData.members = [{ id: "m1", name: "Me", color: PALETTE[0] }];
      }
      const exists = store.roomData.members.some(m => m.id === store.prefs.activeMemberId);
      if (!exists) {
        store.prefs.activeMemberId = store.roomData.members[0].id;
        writeActiveMemberPref(store.prefs.roomCode, store.prefs.activeMemberId);
      }
    }

    function getActiveMember() {
      ensureActiveMember();
      return store.roomData.members.find(m => m.id === store.prefs.activeMemberId) || store.roomData.members[0];
    }

    function getDayTasks(dayNum) {
      const base = (CURRICULUM[dayNum - 1]?.tasks || []).map(t => ({ ...t, custom: false }));
      const ov = store.roomData.dayOverrides?.[dayKey(dayNum)];
      if (!ov) return base;

      const removed = new Set(Array.isArray(ov.removedIds) ? ov.removedIds : []);
      const map = new Map();
      base.forEach(t => { if (!removed.has(t.id)) map.set(t.id, t); });
      (Array.isArray(ov.added) ? ov.added : []).forEach(a => {
        if (a && a.id && !removed.has(a.id)) {
          map.set(a.id, { id: a.id, name: a.name, reps: a.reps || "", custom: true });
        }
      });

      const ordered = [];
      (Array.isArray(ov.order) ? ov.order : []).forEach(id => {
        if (map.has(id)) {
          ordered.push(map.get(id));
          map.delete(id);
        }
      });
      map.forEach(t => ordered.push(t));
      return ordered;
    }

    function ensureMutableOverride(dayNum) {
      if (!store.roomData.dayOverrides || typeof store.roomData.dayOverrides !== "object") {
        store.roomData.dayOverrides = {};
      }
      const dk = dayKey(dayNum);
      if (!store.roomData.dayOverrides[dk] || typeof store.roomData.dayOverrides[dk] !== "object") {
        store.roomData.dayOverrides[dk] = { order: [], removedIds: [], added: [] };
      }
      const ov = store.roomData.dayOverrides[dk];
      if (!Array.isArray(ov.order)) ov.order = [];
      if (!Array.isArray(ov.removedIds)) ov.removedIds = [];
      if (!Array.isArray(ov.added)) ov.added = [];
      return ov;
    }

    function getEntry(memberId, dayNum) {
      const raw = store.roomData.progress?.[memberId]?.[dayKey(dayNum)];
      if (!raw || typeof raw !== "object") {
        return { completedIds: [], difficulty: "", note: "", noteUpdatedAt: 0 };
      }
      return {
        completedIds: Array.isArray(raw.completedIds) ? raw.completedIds : [],
        difficulty: typeof raw.difficulty === "string" ? raw.difficulty : "",
        note: typeof raw.note === "string" ? raw.note : "",
        noteUpdatedAt: Number(raw.noteUpdatedAt) || 0
      };
    }

    function ensureMutableEntry(memberId, dayNum) {
      if (!store.roomData.progress || typeof store.roomData.progress !== "object") {
        store.roomData.progress = {};
      }
      if (!store.roomData.progress[memberId] || typeof store.roomData.progress[memberId] !== "object") {
        store.roomData.progress[memberId] = {};
      }
      const dk = dayKey(dayNum);
      if (!store.roomData.progress[memberId][dk] || typeof store.roomData.progress[memberId][dk] !== "object") {
        store.roomData.progress[memberId][dk] = { completedIds: [], difficulty: "", note: "", noteUpdatedAt: 0 };
      }
      const entry = store.roomData.progress[memberId][dk];
      if (!Array.isArray(entry.completedIds)) entry.completedIds = [];
      if (typeof entry.difficulty !== "string") entry.difficulty = "";
      if (typeof entry.note !== "string") entry.note = "";
      if (typeof entry.noteUpdatedAt !== "number") entry.noteUpdatedAt = Number(entry.noteUpdatedAt) || 0;
      return entry;
    }

    function getDayProgress(memberId, dayNum) {
      const tasks = getDayTasks(dayNum);
      const total = tasks.length;
      const doneSet = new Set(getEntry(memberId, dayNum).completedIds);
      const done = tasks.filter(t => doneSet.has(t.id)).length;
      return {
        done,
        total,
        ratio: total > 0 ? done / total : 0,
        complete: total > 0 && done === total
      };
    }

    function getMemberStats(member) {
      let doneTasks = 0;
      let totalTasks = 0;
      let latestCompleteDay = 0;
      let latestVibe = "";
      let latestVibeScore = -1;
      const completedFlags = new Array(31).fill(false);

      for (let d = 1; d <= 30; d++) {
        const p = getDayProgress(member.id, d);
        doneTasks += p.done;
        totalTasks += p.total;
        if (p.complete) {
          completedFlags[d] = true;
          latestCompleteDay = d;
        }
        const entry = getEntry(member.id, d);
        if (entry.difficulty) {
          const score = entry.noteUpdatedAt > 0 ? entry.noteUpdatedAt : d;
          if (score >= latestVibeScore) {
            latestVibeScore = score;
            latestVibe = entry.difficulty;
          }
        }
      }

      let currentStreak = 0;
      for (let d = latestCompleteDay; d >= 1; d--) {
        if (completedFlags[d]) currentStreak++;
        else break;
      }

      return {
        doneTasks,
        totalTasks,
        pct: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
        currentStreak,
        latestVibe
      };
    }

    function getNextIncompleteDay(memberId) {
      for (let d = 1; d <= 30; d++) {
        if (!getDayProgress(memberId, d).complete) return d;
      }
      return 30;
    }


export {
  RECENT_ROOMS_KEY,
  sanitizeRoom,
  resolveInitialRoomCode,
  syncRoomToUrl,
  readActiveMemberPref,
  writeActiveMemberPref,
  readRecentRooms,
  roomCacheKey,
  readCachedRoom,
  writeCachedRoom,
  touchRecentRoom,
  serializeSafe,
  createCleanRoom,
  createSampleRoom,
  normalizeRoom,
  ensureActiveMember,
  getActiveMember,
  getDayTasks,
  ensureMutableOverride,
  getEntry,
  ensureMutableEntry,
  getDayProgress,
  getMemberStats,
  getNextIncompleteDay,
};
