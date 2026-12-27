import { io } from "socket.io-client";

const TAB_KEY = "marvel-auction-session-v1";
const ROOM_PREFIX = "marvel-auction-rejoin-v2:";
const LAST_KEY = "marvel-auction-last-room-v2";
const PAGE_ID = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
let claimed = false;
let observed = null;
let memorySession = null;

export const socket = io({
  autoConnect: false,
  transports: ["websocket", "polling"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 10000
});

export function request(event, payload = {}) {
  return new Promise((resolve, reject) => {
    if (!socket.connected) { reject(new Error("You are disconnected from the server.")); return; }
    socket.timeout(8000).emit(event, payload, (error, response) => {
      if (error) { reject(new Error("The server did not respond. Please check your connection.")); return; }
      if (!response?.ok) {
        const failure = new Error(response?.error || "The request could not be completed.");
        failure.serverRejected = true; reject(failure); return;
      }
      resolve(response);
    });
  });
}

function valid(value) {
  return value && /^[A-Z]{4}$/.test(value.roomCode || "") && typeof value.playerId === "string" && /^[0-9a-f]{64}$/.test(value.sessionToken || "");
}
function read(storageName, key) {
  try { return window[storageName].getItem(key); } catch { return null; }
}
function write(storageName, key, value) {
  try { window[storageName].setItem(key, value); return true; } catch { return false; }
}
function remove(storageName, key) {
  try { window[storageName].removeItem(key); } catch { /* Storage may be disabled. */ }
}
function parse(value) { try { return JSON.parse(value || "null"); } catch { return null; } }
function clean(session) { return { roomCode: session.roomCode, playerId: session.playerId, sessionToken: session.sessionToken }; }
function inviteCode() {
  const code = (new URLSearchParams(window.location.search).get("room") || "").trim().toUpperCase();
  return /^[A-Z]{4}$/.test(code) ? code : "";
}

export function loadSession() {
  const invite = inviteCode();
  const tab = memorySession || parse(read("sessionStorage", TAB_KEY));
  if (valid(tab) && (!invite || tab.roomCode === invite)) {
    if (!claimed && !observed) {
      const record = parse(read("localStorage", ROOM_PREFIX + tab.roomCode));
      if (record?.sessionToken === tab.sessionToken) observed = record;
    }
    memorySession = clean(tab);
    return memorySession;
  }
  const code = invite || read("localStorage", LAST_KEY);
  if (!code || !/^[A-Z]{4}$/.test(code)) return null;
  const record = parse(read("localStorage", ROOM_PREFIX + code));
  if (!valid(record) || record.roomCode !== code) return null;
  if (!claimed && !observed) observed = record;
  memorySession = clean(record);
  return memorySession;
}

export function saveSession(session) {
  if (!valid(session)) return false;
  const value = clean(session);
  memorySession = value;
  claimed = true;
  const tabSaved = write("sessionStorage", TAB_KEY, JSON.stringify(value));
  const roomSaved = write("localStorage", ROOM_PREFIX + value.roomCode, JSON.stringify({ ...value, owner: PAGE_ID }));
  if (roomSaved) write("localStorage", LAST_KEY, value.roomCode);
  return tabSaved || roomSaved;
}

export function clearSession() {
  const current = memorySession || parse(read("sessionStorage", TAB_KEY)) || observed;
  remove("sessionStorage", TAB_KEY);
  if (valid(current)) {
    const key = ROOM_PREFIX + current.roomCode;
    const record = parse(read("localStorage", key));
    const ownsRecord = record?.owner === PAGE_ID || (!claimed && observed && record?.owner === observed.owner);
    if (ownsRecord && record?.sessionToken === current.sessionToken) {
      remove("localStorage", key);
      if (read("localStorage", LAST_KEY) === current.roomCode) remove("localStorage", LAST_KEY);
    }
  }
  memorySession = null;
  observed = null;
  claimed = false;
  return true;
}
