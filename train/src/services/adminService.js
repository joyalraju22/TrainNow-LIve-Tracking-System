import trainService from './trainService';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/** Get admin JWT from localStorage */
function getToken() {
    return localStorage.getItem('adminToken') || '';
}

/** Shared fetch helper with auth header */
async function apiFetch(path, options = {}) {
    const token = getToken();
    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {}),
        },
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({ message: res.statusText }));
        throw new Error(err.message || 'Request failed');
    }
    return res.json();
}

/* ─────────── STATS ─────────── */
export async function getStats() {
    try {
        return await apiFetch('/api/admin/stats');
    } catch {
        // Offline fallback: count from localStorage
        const trains = JSON.parse(localStorage.getItem('adminTrains') || '[]');
        const users = localStorage.getItem('user') ? 1 : 0;
        return { trainCount: trains.length, userCount: users, stationCount: 0 };
    }
}

/* ─────────── TRAINS ─────────── */
export async function getTrains() {
    try {
        return await apiFetch('/api/admin/trains');
    } catch {
        return JSON.parse(localStorage.getItem('adminTrains') || '[]');
    }
}

export async function createTrain(data) {
    try {
        const train = await apiFetch('/api/admin/trains', {
            method: 'POST',
            body: JSON.stringify(data),
        });
        // Mirror to localStorage so trainService can pick it up offline
        _mirrorTrains();
        return train;
    } catch (err) {
        throw err;
    }
}

export async function updateTrain(id, data) {
    try {
        const train = await apiFetch(`/api/admin/trains/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
        _mirrorTrains();
        trainService.invalidateCache();
        return train;
    } catch (err) {
        throw err;
    }
}

export async function deleteTrain(id) {
    try {
        await apiFetch(`/api/admin/trains/${id}`, { method: 'DELETE' });
        _mirrorTrains();
        trainService.invalidateCache();
    } catch (err) {
        throw err;
    }
}

export async function seedTrains() {
    try {
        const result = await apiFetch('/api/admin/trains/seed', { method: 'POST' });
        _mirrorTrains();
        trainService.invalidateCache();
        return result;
    } catch (err) {
        throw err;
    }
}

/* ─────────── STATIONS ─────────── */
export async function getStations() {
    try {
        return await apiFetch('/api/admin/stations');
    } catch {
        return JSON.parse(localStorage.getItem('adminStations') || '[]');
    }
}

export async function createStation(data) {
    const station = await apiFetch('/api/admin/stations', {
        method: 'POST',
        body: JSON.stringify(data),
    });
    _mirrorStations();
    return station;
}

export async function updateStation(id, data) {
    const station = await apiFetch(`/api/admin/stations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    });
    _mirrorStations();
    return station;
}

export async function seedStations() {
    const result = await apiFetch('/api/admin/stations/seed', { method: 'POST' });
    _mirrorStations();
    return result;
}

/* ─────────── USERS ─────────── */
export async function getUsers() {
    return apiFetch('/api/admin/users');
}

/* ─────────────────────────────────────────────
   INTERNAL HELPERS — keep localStorage in sync
   so trainService fallbacks still work offline
───────────────────────────────────────────── */
async function _mirrorTrains() {
    try {
        const trains = await apiFetch('/api/admin/trains');
        // Convert MongoDB docs to the shape trainService expects
        const shaped = trains.map(t => ({
            number: t.number,
            name: t.name,
            currentStation: t.currentStation || '',
            route: t.route || [],
        }));
        localStorage.setItem('adminTrains', JSON.stringify(shaped));
    } catch { /* ignore */ }
}

async function _mirrorStations() {
    try {
        const stations = await apiFetch('/api/admin/stations');
        localStorage.setItem('adminStations', JSON.stringify(stations));
    } catch { /* ignore */ }
}

/* ─────────── TICKETS ─────────── */
export async function verifyTicket(hash) {
    return apiFetch(`/api/booking/verify/${hash}`);
}

const adminService = {
    getStats, getTrains, createTrain, updateTrain, deleteTrain, seedTrains,
    getStations, createStation, updateStation, seedStations, getUsers,
    verifyTicket
};

export default adminService;
