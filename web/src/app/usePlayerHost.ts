import { useState } from 'react';

// The player's DOM lives in one detached element that is MOVED between the watch page's slot and
// the miniplayer, never re-created: a <video> keeps playing when it is moved synchronously, and
// React calls a ref with null BEFORE it removes the slot, so the element is re-parked in time.
function createHost() {
  const host = Object.assign(document.createElement('div'), { className: 'player-host' });
  let parking: HTMLElement | null = null;
  let docked = false;
  return {
    host,
    dock(slot: HTMLElement | null) {
      docked = !!slot;
      (slot ?? parking)?.appendChild(host);
    },
    park(slot: HTMLElement | null) {
      parking = slot;
      if (slot && !docked) slot.appendChild(host);
    },
  };
}

// One host for the app's lifetime; `dock` and `park` are stable ref callbacks.
export const usePlayerHost = () => useState(createHost)[0];
