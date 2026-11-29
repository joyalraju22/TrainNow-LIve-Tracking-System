import React, { useState } from 'react';
import { useToast } from '../contexts/ToastContext';
import { MdQuestionAnswer, MdEmail, MdPhone, MdChat, MdKeyboardArrowDown, MdKeyboardArrowUp, MdSend, MdSupportAgent } from 'react-icons/md';
import './Help.css';

function Help() {
  const { showSuccess, showError } = useToast();
  const [openFaq, setOpenFaq] = useState(0);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const faqs = [
    {
      question: "How does the Live Satellite Sync work?",
      answer: "Our platform connects directly to the RailRadar API and ConfirmTkt PRO databases to aggregate live dynamic telemetry coordinates, delay adjustments, and real-time station boarding. This data is synced to your dashboard natively every 15 seconds."
    },
    {
      question: "Why do some transit assets report as 'Local Simulation'?",
      answer: "If the specific asset's transponder feed drops or if it hasn't commenced its journey, the system will fall back to its internal dynamic simulation engine. This extrapolates its theoretical position and speed using path logic and schedule timetables until satellite synchroneity is re-established."
    },
    {
      question: "Are there specific security clearance requirements?",
      answer: "Premium telemetry metrics and specific internal views may be limited to authenticated personnel. Creating an account encrypts your localized preferences and provides unfettered analytical insight."
    },
    {
      question: "How is 'Distance Remaining' calculated?",
      answer: "When telemetry lacks a distance readout, the central architecture immediately applies the Haversine geographic formula using the asset's active GPS coordinates and mapping it strictly against the geo-coordinates of the terminal destination."
    }
  ];

  const handleToggleFaq = (index) => {
    setOpenFaq(openFaq === index ? -1 : index);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      showError("Please fill out all classified fields.");
      return;
    }

    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      showSuccess("Priority intelligence ticket submitted to Central Protocol.");
      setFormData({ name: '', email: '', message: '' });
      setIsSubmitting(false);
    }, 1500);
  };

  return (
    <div className="help-page">
      <div className="help-header-panel">
        <h1 className="help-title">Intelligence & Support</h1>
        <p className="help-subtitle">Centralized diagnostics and direct personnel communication</p>
      </div>

      <div className="help-grid">
        {/* Left Column: FAQs & Intel */}
        <div>
          <div className="faq-section">
            <div className="faq-header">
              <MdQuestionAnswer style={{ fontSize: "2rem", color: "#d4af37" }} />
              <h2 className="faq-title">Strategic Inquiries</h2>
            </div>

            <div className="faq-list">
              {faqs.map((faq, index) => (
                <div key={index} className="faq-item">
                  <div className="faq-question" onClick={() => handleToggleFaq(index)}>
                    {faq.question}
                    {openFaq === index ? <MdKeyboardArrowUp className="faq-icon" /> : <MdKeyboardArrowDown className="faq-icon" />}
                  </div>
                  <div className={`faq-answer ${openFaq === index ? 'open' : ''}`}>
                    {faq.answer}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="ticket-form-card">
            <div className="faq-header" style={{ marginBottom: "15px" }}>
              <MdSupportAgent style={{ fontSize: "2rem", color: "#d4af37" }} />
              <h2 className="faq-title">Issue Direct Dispatch</h2>
            </div>
            <p style={{ color: "#94a3b8", fontSize: "0.95rem", marginBottom: "20px" }}>Disclose operational anomalies directly to the architectural team.</p>

            <form className="ticket-form" onSubmit={handleSubmit}>
              <div style={{ display: "flex", gap: "20px" }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Operative Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="premium-input"
                    placeholder="Enter designation"
                  />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>Encrypted Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="premium-input"
                    placeholder="communication@protocol.net"
                  />
                </div>
              </div>
              <div className="input-group">
                <label>Operational Briefing</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  className="premium-textarea"
                  placeholder="Describe the anomalies encountered within the interface..."
                ></textarea>
              </div>
              <button
                type="submit"
                className={`gold-btn submit-btn ${isSubmitting ? 'loading' : ''}`}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'TRANSMITTING...' : 'TRANSMIT LOG'} <MdSend />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Contact Channels */}
        <div className="contact-section">
          <div className="contact-card">
            <div className="contact-icon-wrapper">
              <MdEmail />
            </div>
            <div className="contact-details">
              <h4>Encrypted Channels</h4>
              <p>For high-priority, non-immediate topological resolutions.</p>
              <span className="highlight">override@trainnow.app</span>
            </div>
          </div>

          <div className="contact-card">
            <div className="contact-icon-wrapper">
              <MdPhone />
            </div>
            <div className="contact-details">
              <h4>Direct Uplink</h4>
              <p>Available 0600-2300 GMT for critical routing failures.</p>
              <span className="highlight">+1 800-449-302-11</span>
            </div>
          </div>

          <div className="contact-card">
            <div className="contact-icon-wrapper">
              <MdChat />
            </div>
            <div className="contact-details">
              <h4>Live Subroutine</h4>
              <p>Engage with the active neural network for immediate minor diagnostics.</p>
              <span className="highlight" style={{ color: "#2ecc71" }}>🟢 ONLINE SECURE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Help;
