import { getCurrentMonth } from './format.js';

const state = {
  user: null,
  authChecked: false,
  activeMonth: getCurrentMonth(),
  categories: [],
  txFilters: {
    type: '',
    categoryId: '',
    paymentMethod: '',
    search: '',
    sort: 'date_desc',
    page: 1,
    limit: 15,
  },
  refreshVersion: 0,
};

const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  Object.assign(state, patch);
  for (const listener of listeners) {
    listener(state);
  }
}

export function setTxFilters(patch) {
  state.txFilters = { ...state.txFilters, ...patch };
  for (const listener of listeners) {
    listener(state);
  }
}

export function triggerDataRefresh() {
  setState({ refreshVersion: state.refreshVersion + 1 });
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
