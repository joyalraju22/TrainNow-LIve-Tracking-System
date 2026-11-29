import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { MdQrCodeScanner, MdCheckCircle, MdError, MdPerson, MdTrain, MdClose } from 'react-icons/md';
import adminService from '../services/adminService';
import './AdminScanner.css';

const AdminScanner = ({ onClose }) => {
    const [scanResult, setScanResult] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const scanner = new Html5QrcodeScanner("reader", {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            rememberLastUsedCamera: true,
            aspectRatio: 1.0
        });

        scanner.render(onScanSuccess, onScanFailure);

        function onScanSuccess(decodedText) {
            // Stop scanning once something is found
            scanner.clear();
            handleVerify(decodedText);
        }

        function onScanFailure(error) {
            // Too much noise, ignore
        }

        return () => {
            scanner.clear().catch(e => console.error("Scanner cleanup failed", e));
        };
    }, []);

    const handleVerify = async (hash) => {
        setLoading(true);
        setError(null);
        try {
            const result = await adminService.verifyTicket(hash);
            setScanResult(result.booking);
        } catch (err) {
            setError(err.message || 'Invalid or expired ticket');
        } finally {
            setLoading(false);
        }
    };

    const resetScanner = () => {
        setScanResult(null);
        setError(null);
        window.location.reload(); // Simplest way to restart html5-qrcode instance
    };

    return (
        <div className="scanner-overlay">
            <div className="scanner-container animate-in">
                <div className="scanner-header">
                    <MdQrCodeScanner className="scanner-header-icon" />
                    <h2>Ticket Verifier</h2>
                    <button className="scanner-close" onClick={onClose}><MdClose /></button>
                </div>

                {!scanResult && !error && (
                    <div className="scanner-viewport">
                        <div id="reader"></div>
                        <p className="scanner-hint">Align QR code within the frame</p>
                    </div>
                )}

                {loading && (
                    <div className="scanner-loading">
                        <div className="spinner"></div>
                        <p>Consulting Database...</p>
                    </div>
                )}

                {error && (
                    <div className="scanner-result result-error animate-in">
                        <MdError className="result-icon" />
                        <h3>Verification Failed</h3>
                        <p>{error}</p>
                        <button className="scanner-btn-retry" onClick={resetScanner}>Try Again</button>
                    </div>
                )}

                {scanResult && (
                    <div className="scanner-result result-success animate-in">
                        <div className="success-banner">
                            <MdCheckCircle className="result-icon" />
                            <h3>TICKET VERIFIED</h3>
                        </div>

                        <div className="verified-details">
                            <div className="v-row">
                                <MdTrain />
                                <span>{scanResult.trainName}</span>
                            </div>
                            <div className="v-row">
                                <MdPerson />
                                <span>{scanResult.passengers?.map(p => p.name).join(', ')}</span>
                            </div>
                            <div className="v-route">
                                <span>{scanResult.fromStation}</span>
                                <div className="v-line"></div>
                                <span>{scanResult.toStation}</span>
                            </div>
                            <div className="v-pnr">PNR: {scanResult.pnr}</div>
                        </div>

                        <button className="scanner-btn-next" onClick={resetScanner}>Scan Next Ticket</button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminScanner;
