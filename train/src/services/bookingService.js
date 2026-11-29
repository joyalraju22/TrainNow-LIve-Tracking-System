import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function getAuthHeader() {
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
}

const bookingService = {

    async checkAvailability(trainNumber, date, travelClass) {
        const res = await axios.get(`${API_URL}/api/booking/availability`, {
            params: { trainNumber, date, class: travelClass }
        });
        return res.data;
    },

    async bookTicket(bookingData) {
        const res = await axios.post(`${API_URL}/api/booking/book`, bookingData, {
            headers: getAuthHeader()
        });
        return res.data;
    },

    async getMyBookings() {
        const res = await axios.get(`${API_URL}/api/booking/my-bookings`, {
            headers: getAuthHeader()
        });
        return res.data;
    },

    async cancelBooking(bookingId) {
        const res = await axios.put(`${API_URL}/api/booking/cancel/${bookingId}`, {}, {
            headers: getAuthHeader()
        });
        return res.data;
    },

    async getBookingByPnr(pnr) {
        const res = await axios.get(`${API_URL}/api/booking/${pnr}`);
        return res.data;
    }
};

export default bookingService;
