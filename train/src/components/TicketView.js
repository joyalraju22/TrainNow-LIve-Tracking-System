import React, { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { MdTrain, MdAccountCircle, MdPrint, MdDownload, MdCheckCircle } from 'react-icons/md';
import { jsPDF } from 'jspdf';
import './TicketView.css';

const TicketView = ({ booking, onClose }) => {
    const ticketRef = useRef();

    if (!booking) return null;

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = () => {
        const pdf = new jsPDF();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 18;
        let y = 22;

        pdf.setFontSize(20);
        pdf.text('TrainNow Digital Pass', margin, y);
        y += 14;
        pdf.setFontSize(11);
        pdf.text(`PNR: ${booking.pnr}`, margin, y);
        y += 10;

        const details = [
            `Train: ${booking.trainName} (#${booking.trainNumber})`,
            `Route: ${booking.fromStation} to ${booking.toStation}`,
            `Journey date: ${booking.journeyDate}`,
            `Class: ${booking.className}`,
            `Status: ${booking.status}`,
            `Total fare: INR ${booking.totalFare}`
        ];

        details.forEach((detail) => {
            const lines = pdf.splitTextToSize(detail, pageWidth - margin * 2);
            pdf.text(lines, margin, y);
            y += lines.length * 7;
        });

        y += 4;
        pdf.setFontSize(13);
        pdf.text('Passengers', margin, y);
        y += 8;
        pdf.setFontSize(10);
        (booking.passengers || []).forEach((passenger, index) => {
            const line = `${index + 1}. ${passenger.name}  |  Age: ${passenger.age}  |  Seat: ${passenger.seatNumber || 'GEN'}`;
            const lines = pdf.splitTextToSize(line, pageWidth - margin * 2);
            pdf.text(lines, margin, y);
            y += lines.length * 6;
        });

        const qrCanvas = ticketRef.current?.querySelector('canvas');
        if (qrCanvas) {
            if (y + 55 > pdf.internal.pageSize.getHeight() - margin) {
                pdf.addPage();
                y = margin;
            }
            pdf.addImage(qrCanvas.toDataURL('image/png'), 'PNG', margin, y + 4, 42, 42);
            pdf.setFontSize(9);
            pdf.text('Scan for verification', margin + 48, y + 26);
        }

        pdf.save(`TrainNow-ticket-${booking.pnr}.pdf`);
    };

    return (
        <div className="ticket-overlay">
            <div className="ticket-modal animate-in">
                <button className="close-ticket" onClick={onClose}>&times;</button>

                <div className="ticket-container" ref={ticketRef}>
                    {/* Header: Branding & PNR */}
                    <div className="ticket-header">
                        <div className="brand">
                            <MdTrain className="brand-icon" />
                            <span>TrainNow Digital Pass</span>
                        </div>
                        <div className="pnr-badge">
                            <span className="label">PNR NUMBER</span>
                            <span className="value">{booking.pnr}</span>
                        </div>
                    </div>

                    {/* Main Content: Train Info */}
                    <div className="ticket-main">
                        <div className="train-info">
                            <h2>{booking.trainName}</h2>
                            <p className="train-meta">Train #{booking.trainNumber} • {booking.className}</p>
                        </div>

                        <div className="journey-path">
                            <div className="station">
                                <span className="city">{booking.fromStation}</span>
                                <span className="type">Departure</span>
                            </div>
                            <div className="path-line">
                                <div className="dot"></div>
                                <div className="line"></div>
                                <MdTrain className="moving-icon" />
                                <div className="line"></div>
                                <div className="dot"></div>
                            </div>
                            <div className="station">
                                <span className="city">{booking.toStation}</span>
                                <span className="type">Arrival</span>
                            </div>
                        </div>

                        <div className="journey-details">
                            <div className="detail-item">
                                <span className="label">DATE</span>
                                <span className="value">{booking.journeyDate}</span>
                            </div>
                            <div className="detail-item">
                                <span className="label">STATUS</span>
                                <span className={`value status-${booking.status.toLowerCase()}`}>
                                    {booking.status}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* QR Section */}
                    <div className="ticket-qr-section">
                        <div className="qr-wrapper">
                            <QRCodeCanvas
                                value={booking.bookingHash || booking.pnr}
                                size={160}
                                level={"H"}
                                includeMargin={true}
                                imageSettings={{
                                    src: "/logo-icon.png",
                                    x: undefined,
                                    y: undefined,
                                    height: 30,
                                    width: 30,
                                    excavate: true,
                                }}
                            />
                        </div>
                        <div className="qr-details">
                            <p className="scan-text">SCAN FOR VERIFICATION</p>
                            <div className="passenger-summary">
                                <MdAccountCircle />
                                <span>{booking.passengers?.length} Passenger(s)</span>
                            </div>
                            {booking.isVerified && (
                                <div className="verified-status">
                                    <MdCheckCircle />
                                    <span>Verified by Guard</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Passenger List (Compact) */}
                    <div className="ticket-passengers">
                        {booking.passengers?.map((p, idx) => (
                            <div key={idx} className="passenger-row">
                                <span className="p-name">{p.name}</span>
                                <span className="p-seat">{p.seatNumber || 'GEN'}</span>
                            </div>
                        ))}
                    </div>

                    {/* Footer / Anti-Counterfeit */}
                    <div className="ticket-footer">
                        <div className="security-string">
                            {booking.bookingHash?.substring(0, 32).toUpperCase()}...
                        </div>
                        <p className="legal">Non-transferable digital document. Valid with original ID.</p>
                    </div>
                </div>

                {/* Actions */}
                <div className="ticket-actions">
                    <button className="btn-action p-primary" onClick={handlePrint}>
                        <MdPrint /> <span>Print Ticket</span>
                    </button>
                    <button className="btn-action p-secondary" onClick={handleDownload}>
                        <MdDownload /> <span>Download PDF</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TicketView;
