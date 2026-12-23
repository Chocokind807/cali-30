/* =========================================================================
   CALI—30 SUPABASE CLOUD SYNC ENGINE (SWR Cache, Backoff Retry, Queue)
   ========================================================================= */
import {
  store,
  DEFAULT_ROOM_CODE,
  sanitizeRoom,
  syncRoomToUrl,
  readActiveMemberPref,
  readCachedRoom,
  writeCachedRoom,
  touchRecentRoom,
  serializeSafe,
  createCleanRoom,
  normalizeRoom,
  ensureActiveMember,
  getActiveMember,
  getNextIncompleteDay,
  formatClock,
} from "./state.js";
import { showToast } from "./motion.js";

    const SUPABASE_REST_URL = "https://sladwyuokxqnlymtdhrh.supabase.co/rest/v1".replace(/\/+$/, "");
    const SUPABASE_KEY = "sb_publishable_6KPkY0tEYyQv7I1c8Y5vxQ_Hle9QOpD";
    
    function supabaseHeaders(extra = {}) {
      return {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        ...extra
      };
    }


let _renderAll = () => {};
export function setRenderAllHandler(fn) {
  if (typeof fn === "function") _renderAll = fn;
}
function renderAll() {
  _renderAll();
}

    function clearRetryTimer() {
      if (store.sync.retryTimer) {
        clearTimeout(store.sync.retryTimer);
        store.sync.retryTimer = null;
      }
    }

    function scheduleRetry() {
      if (!store.sync.isOnline) return;
      clearRetryTimer();
      const delay = Math.min(30000, 2000 * Math.pow(2, Math.min(store.sync.retryAttempt, 4)));
      store.sync.retryAttempt++;
      store.sync.retryTimer = setTimeout(() => {
        store.sync.retryTimer = null;
        if (!store.sync.isOnline) return;
        if (store.sync.lastFailedSnapshot && store.sync.lastFailedSnapshot.roomCode === store.prefs.roomCode && !store.sync.writeInFlight) {
          const snap = store.sync.lastFailedSnapshot;
          store.sync.lastFailedSnapshot = null;
          enqueueCloudWrite(snap);
        } else if (!store.sync.isHydrated) {
          loadRoomFromCloud(store.prefs.roomCode, { silent: true });
        }
      }, delay);
    }

    function updateSyncUI(state, errMsg = "") {
      store.sync.syncState = state;
      if (state === "error") store.sync.lastSyncError = errMsg || "Supabase sync error";
      else if (state === "synced") store.sync.lastSyncError = "";

      const labels = {
        synced: "Synced",
        saving: store.sync.isHydrated ? "Saving…" : "Connecting…",
        error: !store.sync.isOnline ? "Offline" : (store.sync.hasUnsavedLocalChanges ? "Unsaved" : "Sync Error")
      };
      const label = labels[state] || "Connecting…";

      const dot = document.getElementById("sync-dot");
      const dDot = document.getElementById("drawer-sync-dot");
      if (dot) dot.className = `status-dot state-${state}`;
      if (dDot) dDot.className = `status-dot state-${state}`;
      const lbl = document.getElementById("sync-label");
      const dTxt = document.getElementById("drawer-sync-text");
      if (lbl) lbl.textContent = label;
      if (dTxt) dTxt.textContent = label;

      const modeEl = document.getElementById("drawer-sync-mode");
      if (modeEl) modeEl.textContent = store.sync.isOnline ? "Supabase Cloud (rooms)" : "Offline (cached)";

      const savedEl = document.getElementById("drawer-last-saved");
      if (savedEl) savedEl.textContent = formatClock(store.sync.lastSavedAt);
      const revEl = document.getElementById("drawer-revision");
      if (revEl) revEl.textContent = `r${store.roomData.revision || 1}`;
      const fbEl = document.getElementById("room-feedback");
      if (fbEl) fbEl.textContent = store.sync.roomStatusNote;
      const errBox = document.getElementById("drawer-sync-error");
      if (errBox) {
        if (store.sync.lastSyncError) {
          errBox.textContent = store.sync.lastSyncError;
          errBox.classList.add("is-visible");
        } else {
          errBox.textContent = "";
          errBox.classList.remove("is-visible");
        }
      }
      if (typeof updateRecoveryBanner === "function") updateRecoveryBanner();
    }

    function updateRecoveryBanner() {
      const banner = document.getElementById("recovery-banner");
      const msgEl = document.getElementById("recovery-banner-msg");
      if (!banner || !msgEl) return;
      if (store.sync.syncState === "error") {
        banner.classList.add("is-visible");
        banner.classList.toggle("is-offline", !store.sync.isOnline);
        msgEl.textContent = !store.sync.isOnline
          ? "You're offline — changes are cached locally and will sync automatically when reconnected."
          : (store.sync.hasUnsavedLocalChanges
              ? `Cloud sync paused — local changes preserved (r${store.roomData.revision}).`
              : (store.sync.lastSyncError || "Unable to reach Supabase right now."));
      } else {
        banner.classList.remove("is-visible", "is-offline");
      }
    }

    async function extractSupabaseError(res) {
      let detail = "";
      try {
        const text = await res.text();
        if (text) {
          try {
            const j = JSON.parse(text);
            detail = j.message || j.error || j.hint || text;
          } catch (_) {
            detail = text;
          }
        }
      } catch (_) {}
      return `HTTP ${res.status}${detail ? ` — ${detail}` : ""}`;
    }

    async function supabaseGetRoom(code) {
      const url = `${SUPABASE_REST_URL}/rooms?id=eq.${encodeURIComponent(sanitizeRoom(code))}&select=id,data,updated_at`;
      const res = await fetch(url, {
        method: "GET",
        headers: supabaseHeaders({ Accept: "application/json" }),
        cache: "no-store"
      });
      if (!res.ok) {
        throw new Error(await extractSupabaseError(res));
      }
      const rows = await res.json();
      return Array.isArray(rows) ? rows : [];
    }

    async function supabaseUpsertRoom(snapshot, { keepalive = false } = {}) {
      const cleanId = sanitizeRoom(snapshot.roomCode);
      const payload = {
        id: cleanId,
        data: serializeSafe(snapshot),
        updated_at: Number(snapshot.updatedAt) || Date.now()
      };
      const url = `${SUPABASE_REST_URL}/rooms?on_conflict=id`;
      const res = await fetch(url, {
        method: "POST",
        headers: supabaseHeaders({
          Prefer: "resolution=merge-duplicates,return=representation"
        }),
        body: JSON.stringify(payload),
        keepalive
      });
      if (!res.ok) {
        throw new Error(await extractSupabaseError(res));
      }
      const rows = await res.json().catch(() => []);
      return Array.isArray(rows) && rows[0] ? rows[0] : payload;
    }

    function enqueueCloudWrite(snapshot, { keepalive = false } = {}) {
      store.sync.queuedSnapshot = serializeSafe(snapshot);
      if (keepalive) {
        // Best-effort keepalive dispatch during pagehide/visibilitychange
        supabaseUpsertRoom(store.sync.queuedSnapshot, { keepalive: true }).catch(() => {});
      }
      if (!store.sync.writeInFlight) {
        drainWriteQueue();
      }
    }

    async function drainWriteQueue() {
      if (store.sync.writeInFlight || !store.sync.queuedSnapshot) return;
      store.sync.writeInFlight = true;

      while (store.sync.queuedSnapshot) {
        const nextSnap = store.sync.queuedSnapshot;
        store.sync.queuedSnapshot = null;
        const isCurrent = nextSnap.roomCode === store.prefs.roomCode;
        if (isCurrent) {
          store.sync.roomStatusNote = `Saving ${nextSnap.roomCode} (r${nextSnap.revision})…`;
          updateSyncUI("saving");
        }

        try {
          await supabaseUpsertRoom(nextSnap);
          store.sync.lastSavedAt = Date.now();
          store.sync.retryAttempt = 0;
          clearRetryTimer();
          touchRecentRoom(nextSnap.roomCode);
          writeCachedRoom(nextSnap.roomCode, nextSnap);
          if (isCurrent && !store.sync.queuedSnapshot) {
            store.sync.lastFailedSnapshot = null;
            store.sync.hasUnsavedLocalChanges = false;
            store.sync.roomStatusNote = `Synced room ${nextSnap.roomCode} (r${nextSnap.revision})`;
            updateSyncUI("synced");
          }
        } catch (err) {
          if (isCurrent) {
            store.sync.lastFailedSnapshot = nextSnap;
            store.sync.hasUnsavedLocalChanges = true;
            writeCachedRoom(nextSnap.roomCode, nextSnap);
            store.sync.roomStatusNote = store.sync.isOnline
              ? `Save failed — auto-retrying (or click Sync Now)`
              : `Offline — changes cached locally until reconnect`;
            updateSyncUI("error", err?.message || "Failed to save to Supabase");
            scheduleRetry();
          }
        }
      }

      store.sync.writeInFlight = false;
    }

    function flushPendingWrite({ keepalive = false } = {}) {
      if (store.sync.noteDebounceTimer) {
        clearTimeout(store.sync.noteDebounceTimer);
        store.sync.noteDebounceTimer = null;
        if (store.sync.isHydrated) {
          enqueueCloudWrite(store.roomData, { keepalive });
          return;
        }
      }
      if (keepalive && store.sync.isHydrated && (store.sync.queuedSnapshot || store.sync.writeInFlight)) {
        supabaseUpsertRoom(store.sync.queuedSnapshot || store.roomData, { keepalive: true }).catch(() => {});
      }
    }

    function commitMutation({ debounceMs = 0 } = {}) {
      store.roomData.revision = (Number(store.roomData.revision) || 1) + 1;
      store.roomData.updatedAt = Date.now();
      writeCachedRoom(store.roomData.roomCode, store.roomData);

      const revEl = document.getElementById("drawer-revision");
      if (revEl) revEl.textContent = `r${store.roomData.revision}`;

      if (!store.sync.isHydrated) {
        store.sync.hasUnsavedLocalChanges = true;
        store.sync.lastFailedSnapshot = serializeSafe(store.roomData);
        store.sync.roomStatusNote = `Saved locally (r${store.roomData.revision}) — waiting to sync with Supabase`;
        updateSyncUI("error", store.sync.isOnline ? "Room not yet synced with Supabase — tap Retry to push local changes" : "You're offline — changes are cached locally");
        scheduleRetry();
        return;
      }

      store.sync.hasUnsavedLocalChanges = true;

      if (store.sync.noteDebounceTimer) {
        clearTimeout(store.sync.noteDebounceTimer);
        store.sync.noteDebounceTimer = null;
      }

      if (!store.sync.isOnline) {
        store.sync.lastFailedSnapshot = serializeSafe(store.roomData);
        store.sync.roomStatusNote = `Offline — cached locally (r${store.roomData.revision})`;
        updateSyncUI("error", "You're offline — changes will sync automatically when reconnected");
        return;
      }

      store.sync.roomStatusNote = `Saving ${store.roomData.roomCode} (r${store.roomData.revision})…`;
      updateSyncUI("saving");

      if (debounceMs > 0) {
        store.sync.noteDebounceTimer = setTimeout(() => {
          store.sync.noteDebounceTimer = null;
          enqueueCloudWrite(store.roomData);
        }, debounceMs);
      } else {
        enqueueCloudWrite(store.roomData);
      }
    }

    async function loadRoomFromCloud(rawCode, { silent = false } = {}) {
      const nextCode = sanitizeRoom(rawCode);
      const token = ++store.sync.activeRoomToken;
      clearRetryTimer();

      // Flush any debounced note on the outgoing room before switching
      if (store.sync.noteDebounceTimer && store.sync.isHydrated && store.roomData.roomCode !== nextCode) {
        clearTimeout(store.sync.noteDebounceTimer);
        store.sync.noteDebounceTimer = null;
        enqueueCloudWrite(store.roomData);
      }

      const switchingRoom = store.roomData.roomCode !== nextCode;
      if (switchingRoom) {
        store.sync.lastFailedSnapshot = null;
        store.sync.hasUnsavedLocalChanges = false;
      }

      store.sync.isHydrated = false;
      store.prefs.roomCode = nextCode;
      store.prefs.activeMemberId = readActiveMemberPref(nextCode);
      store.ui.hiddenMembers.clear();
      syncRoomToUrl(nextCode);

      // SWR instant hydration from local cache while cloud fetch runs
      const cached = readCachedRoom(nextCode);
      if (cached) {
        store.roomData = cached;
        ensureActiveMember();
        store.sync.roomStatusNote = `Showing cached ${nextCode} — revalidating…`;
      } else {
        store.roomData = createCleanRoom(nextCode);
        store.sync.roomStatusNote = `Connecting to Supabase (${nextCode})…`;
      }
      updateSyncUI("saving");
      renderAll();

      try {
        const rows = await supabaseGetRoom(nextCode);
        if (token !== store.sync.activeRoomToken) return;

        if (rows.length > 0 && rows[0].data) {
          const parsedData = typeof rows[0].data === "string" ? JSON.parse(rows[0].data) : rows[0].data;
          const normalized = normalizeRoom(parsedData, nextCode);
          if (!normalized) {
            throw new Error("Row exists in `rooms` table, but `data` JSON is invalid.");
          }
          // Preserve strictly newer local unsaved snapshot if user edited while reconnecting
          if (store.sync.hasUnsavedLocalChanges && store.sync.lastFailedSnapshot && store.sync.lastFailedSnapshot.roomCode === nextCode && store.sync.lastFailedSnapshot.revision > normalized.revision) {
            store.roomData = store.sync.lastFailedSnapshot;
            store.sync.isHydrated = true;
            enqueueCloudWrite(store.roomData);
            renderAll();
            return;
          }
          store.roomData = normalized;
          ensureActiveMember();
          store.prefs.activeDay = getNextIncompleteDay(getActiveMember().id);
          store.sync.isHydrated = true;
          store.sync.hasUnsavedLocalChanges = false;
          store.sync.lastFailedSnapshot = null;
          store.sync.retryAttempt = 0;
          store.sync.lastSavedAt = Number(rows[0].updated_at) || store.roomData.updatedAt || Date.now();
          touchRecentRoom(nextCode);
          writeCachedRoom(nextCode, store.roomData);
          store.sync.roomStatusNote = `Loaded room ${nextCode} (r${store.roomData.revision})`;
          updateSyncUI("synced");
          renderAll();
          if (!silent) showToast(`Loaded room ${nextCode}`);
        } else {
          // Brand new room: create initial clean row in Supabase and verify res.ok
          const fresh = (store.sync.hasUnsavedLocalChanges && store.sync.lastFailedSnapshot && store.sync.lastFailedSnapshot.roomCode === nextCode)
            ? store.sync.lastFailedSnapshot
            : createCleanRoom(nextCode);
          await supabaseUpsertRoom(fresh);
          if (token !== store.sync.activeRoomToken) return;

          store.roomData = fresh;
          ensureActiveMember();
          store.prefs.activeDay = 1;
          store.sync.isHydrated = true;
          store.sync.hasUnsavedLocalChanges = false;
          store.sync.lastFailedSnapshot = null;
          store.sync.retryAttempt = 0;
          store.sync.lastSavedAt = Date.now();
          touchRecentRoom(nextCode);
          writeCachedRoom(nextCode, store.roomData);
          store.sync.roomStatusNote = `Created room ${nextCode} in Supabase (r1)`;
          updateSyncUI("synced");
          renderAll();
          if (!silent) showToast(`Created room ${nextCode}`);
        }
      } catch (err) {
        if (token !== store.sync.activeRoomToken) return;
        store.sync.isHydrated = false;
        store.sync.roomStatusNote = cached
          ? `Offline/error — viewing cached ${nextCode}`
          : `Could not load ${nextCode} — check Sync Error below`;
        updateSyncUI("error", err?.message || "Failed to connect to Supabase");
        renderAll();
        scheduleRetry();
      }
    }

    async function pollRoomUpdates({ force = false } = {}) {
      if (
        (!force && document.visibilityState !== "visible") ||
        !store.sync.isOnline ||
        store.sync.writeInFlight ||
        store.sync.queuedSnapshot ||
        store.sync.noteDebounceTimer
      ) {
        return;
      }
      if (!store.sync.isHydrated) {
        if (force) await loadRoomFromCloud(store.prefs.roomCode, { silent: true });
        return;
      }
      if (store.sync.hasUnsavedLocalChanges && store.sync.lastFailedSnapshot && store.sync.lastFailedSnapshot.roomCode === store.prefs.roomCode) {
        return;
      }
      const polledCode = store.prefs.roomCode;
      const token = store.sync.activeRoomToken;
      try {
        const rows = await supabaseGetRoom(polledCode);
        if (token !== store.sync.activeRoomToken || polledCode !== store.prefs.roomCode) return;
        if (store.sync.writeInFlight || store.sync.queuedSnapshot || store.sync.noteDebounceTimer || store.sync.hasUnsavedLocalChanges) return;

        if (rows.length > 0 && rows[0].data) {
          const parsedData = typeof rows[0].data === "string" ? JSON.parse(rows[0].data) : rows[0].data;
          const incoming = normalizeRoom(parsedData, polledCode);
          if (!incoming) return;

          const isNewer =
            incoming.revision > store.roomData.revision ||
            (incoming.revision === store.roomData.revision && incoming.updatedAt > store.roomData.updatedAt);

          if (isNewer) {
            store.roomData = incoming;
            ensureActiveMember();
            writeCachedRoom(polledCode, store.roomData);
            store.sync.lastSavedAt = Number(rows[0].updated_at) || incoming.updatedAt || Date.now();
            store.sync.roomStatusNote = `Synced update from squad (r${store.roomData.revision})`;
            updateSyncUI("synced");
            renderAll();
          } else if (store.sync.syncState === "error") {
            updateSyncUI("synced");
          }
        }
      } catch (err) {
        if (token === store.sync.activeRoomToken && store.sync.syncState !== "saving") {
          updateSyncUI("error", err?.message || "Polling connection lost");
        }
      }
    }

    function startPolling() {
      if (store.sync.pollTimer) clearInterval(store.sync.pollTimer);
      store.sync.pollTimer = setInterval(pollRoomUpdates, 4000);
    }

export {
  SUPABASE_REST_URL,
  SUPABASE_KEY,
  supabaseHeaders,
  clearRetryTimer,
  scheduleRetry,
  updateSyncUI,
  updateRecoveryBanner,
  extractSupabaseError,
  supabaseGetRoom,
  supabaseUpsertRoom,
  enqueueCloudWrite,
  drainWriteQueue,
  flushPendingWrite,
  commitMutation,
  loadRoomFromCloud,
  pollRoomUpdates,
  startPolling,
};
