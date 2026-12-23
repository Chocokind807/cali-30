/* =========================================================================
   CALI—30 DRAG AND DROP REORDERING (Live Pointer + Sibling FLIP)
   ========================================================================= */
import { store, ensureMutableOverride } from "./state.js";
import { reducedMotion } from "./motion.js";
import { commitMutation } from "./supabase-sync.js";
import { renderToday } from "./renderers.js";

    /* =========================================================================
       7. DRAG AND DROP REORDERING (#11 — Live Pointer + Sibling FLIP)
       ========================================================================= */
    function initChecklistDrag() {
      const list = document.getElementById("today-task-list");

      list.addEventListener("pointerdown", (e) => {
        const handle = e.target.closest(".drag-handle");
        if (!handle) return;
        const item = handle.closest(".task-item");
        if (!item) return;

        e.preventDefault();
        const rect = item.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const offsetY = e.clientY - rect.top;

        const ghost = item.cloneNode(true);
        ghost.classList.add("drag-ghost");
        ghost.style.width = `${rect.width}px`;
        ghost.style.left = `${rect.left}px`;
        ghost.style.top = `${rect.top}px`;
        document.body.appendChild(ghost);

        item.classList.add("is-dragging-placeholder");
        const prevOrder = [...list.querySelectorAll(".task-item")].map(el => el.dataset.taskId);
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}

        const moveSiblingsWithFlip = (clientY) => {
          const siblings = [...list.querySelectorAll(".task-item:not(.is-dragging-placeholder)")];
          const before = new Map(siblings.map(s => [s, s.getBoundingClientRect().top]));

          let inserted = false;
          for (const sib of siblings) {
            const r = sib.getBoundingClientRect();
            if (clientY < r.top + r.height / 2) {
              if (item.nextElementSibling !== sib) list.insertBefore(item, sib);
              inserted = true;
              break;
            }
          }
          if (!inserted && list.lastElementChild !== item) list.appendChild(item);

          if (reducedMotion()) return;
          siblings.forEach(sib => {
            const dy = before.get(sib) - sib.getBoundingClientRect().top;
            if (Math.abs(dy) > 0.5) {
              sib.style.transition = "none";
              sib.style.transform = `translate3d(0, ${dy}px, 0)`;
              requestAnimationFrame(() => {
                sib.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
                sib.style.transform = "translate3d(0, 0, 0)";
              });
            }
          });
        };

        const cleanupDrag = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          window.removeEventListener("blur", onCancel);
          document.removeEventListener("keydown", onEscCancel);
          ghost.remove();
          item.classList.remove("is-dragging-placeholder");
        };

        const onMove = (ev) => {
          ghost.style.left = `${ev.clientX - offsetX}px`;
          ghost.style.top = `${ev.clientY - offsetY}px`;
          moveSiblingsWithFlip(ev.clientY);
        };

        const onCancel = () => {
          cleanupDrag();
          renderToday();
        };

        const onEscCancel = (ev) => {
          if (ev.key === "Escape") {
            ev.stopPropagation();
            onCancel();
          }
        };

        const onUp = () => {
          cleanupDrag();
          const newOrder = [...list.querySelectorAll(".task-item")].map(el => el.dataset.taskId);
          const changed = newOrder.length !== prevOrder.length || newOrder.some((id, idx) => id !== prevOrder[idx]);
          if (!changed) return;
          const ov = ensureMutableOverride(store.prefs.activeDay);
          ov.order = newOrder;
          commitMutation(); // immediate 0ms flush
        };

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
        window.addEventListener("blur", onCancel);
        document.addEventListener("keydown", onEscCancel);
      });
    }


export { initChecklistDrag };
