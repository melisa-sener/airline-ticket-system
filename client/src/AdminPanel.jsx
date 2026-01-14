import { useState } from 'react';
import axios from 'axios';

export default function AdminPanel({ API_URL, onLogout }) {
  // Flight State
  const [newFlight, setNewFlight] = useState({
    flight_code: "",
    origin: "",
    destination: "",
    flight_date: "",
    price: "",
    capacity: "",
    duration_minutes: "",
    user_email: "admin@airlines.com"
  });

  // --- PREDICT PRICE (AI MODEL) ---
  const handlePredict = async () => {
    // Check if required fields are filled
    if (!newFlight.duration_minutes || !newFlight.flight_date || !newFlight.capacity) {
      alert("⚠️ Please fill in Date, Duration, and Capacity for price prediction.");
      return;
    }

    try {
      // Send request to Python Service (PORT 5001 OLARAK DÜZELTİLDİ)
      const response = await axios.post('http://127.0.0.1:5001/predict', {
        duration_minutes: newFlight.duration_minutes,
        flight_date: newFlight.flight_date,
        capacity: newFlight.capacity
      });
      
      // Update Price Input automatically
      setNewFlight({ ...newFlight, price: response.data.suggested_price });
      alert(`🔮 AI Predicted Price: $${response.data.suggested_price}`);
      
    } catch (error) {
      console.error("Prediction Error:", error);
      alert("Error connecting to AI Service. Make sure 'python app.py' is running on Port 5001.");
    }
  };

  // --- SAVE FLIGHT (BACKEND) ---
  const handleAddFlight = async (e) => {
    e.preventDefault();
    try {
      // 1. Retrieve Token from LocalStorage
      const token = localStorage.getItem('token'); 
      
      if (!token) {
        alert("Session expired. Please Logout and Login again.");
        return;
      }

      // 2. Send Request with Authorization Header
      await axios.post(`${API_URL}/flights`, newFlight, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      alert("✅ Flight Added Successfully!");
      
      // Reset Form
      setNewFlight({
        flight_code: "", origin: "", destination: "", flight_date: "",
        price: "", capacity: "", duration_minutes: "", user_email: "admin@airlines.com"
      });

    } catch (error) {
      console.error("Add Flight Error:", error);
      alert("Error: " + (error.response?.data?.error || error.message));
    }
  };

  return (
    <div style={styles.fullScreenContainer}>
      
      {/* LOGOUT BUTTON */}
      <button onClick={onLogout} style={styles.logoutBtn}>
        Logout ↪
      </button>

      <div style={styles.card}>
        <div style={styles.header}>
          <h2 style={styles.title}>✈️ Flight Entry</h2>
          <p style={styles.subtitle}>Enter flight details to add to the system.</p>
        </div>

        <form onSubmit={handleAddFlight} style={styles.form}>
          {/* Row 1: Cities */}
          <div style={styles.row}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>From City</label>
              <input 
                style={styles.input} type="text" placeholder="e.g. Istanbul" required 
                value={newFlight.origin}
                onChange={(e) => setNewFlight({...newFlight, origin: e.target.value})} 
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>To City</label>
              <input 
                style={styles.input} type="text" placeholder="e.g. London" required 
                value={newFlight.destination}
                onChange={(e) => setNewFlight({...newFlight, destination: e.target.value})} 
              />
            </div>
          </div>

          {/* Row 2: Date & Code */}
          <div style={styles.row}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Flight Date</label>
              <input 
                style={styles.input} type="date" required 
                value={newFlight.flight_date}
                onChange={(e) => setNewFlight({...newFlight, flight_date: e.target.value})} 
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Flight Code</label>
              <input 
                style={styles.input} type="text" placeholder="e.g. TK123" required 
                value={newFlight.flight_code} 
                onChange={(e) => setNewFlight({...newFlight, flight_code: e.target.value})} 
              />
            </div>
          </div>

          {/* Row 3: Duration & Price (With AI Button) */}
          <div style={styles.row}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Duration (min)</label>
              <input 
                style={styles.input} type="number" placeholder="e.g. 150" required 
                value={newFlight.duration_minutes}
                onChange={(e) => setNewFlight({...newFlight, duration_minutes: e.target.value})} 
              />
            </div>
            <div style={styles.inputGroup}>
              <label style={styles.label}>Price ($)</label>
              <div style={{display: 'flex', gap: '8px'}}>
                <input 
                  style={styles.input} type="number" placeholder="e.g. 299" required 
                  value={newFlight.price} 
                  onChange={(e) => setNewFlight({...newFlight, price: e.target.value})} 
                />
                
                {/* PREDICT BUTTON */}
                <button type="button" onClick={handlePredict} style={styles.predictBtn}>
                  Predict
                </button>
              </div>
            </div>
          </div>

          {/* Row 4: Capacity */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Capacity</label>
            <input 
              style={styles.input} type="number" placeholder="e.g. 180" required 
              value={newFlight.capacity} 
              onChange={(e) => setNewFlight({...newFlight, capacity: e.target.value})} 
            />
          </div>

          <button type="submit" style={styles.saveBtn}>SAVE FLIGHT</button>
        </form>
      </div>
    </div>
  );
}

// STYLES
const styles = {
  fullScreenContainer: {
    position: 'fixed',
    top: 0, left: 0, width: '100vw', height: '100vh',
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    backgroundImage: 'url("https://images.unsplash.com/photo-1512428559087-560fa5ce7d87?q=80&w=2070&auto=format&fit=crop")',
    backgroundSize: 'cover', backgroundPosition: 'center',
    zIndex: 1000
  },
  logoutBtn: {
    position: 'absolute', top: '20px', right: '30px',
    padding: '10px 20px', borderRadius: '30px',
    border: 'none', backgroundColor: '#c8102e', color: 'white',
    fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.2)'
  },
  card: {
    background: 'rgba(255, 255, 255, 0.9)',
    padding: '40px', borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
    width: '100%', maxWidth: '700px',
    backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.8)',
    maxHeight: '90vh', overflowY: 'auto'
  },
  header: { marginBottom: '25px', textAlign: 'center' },
  title: { margin: '0 0 5px 0', color: '#1a202c', fontSize: '1.8rem', fontWeight: '800' },
  subtitle: { color: '#718096', fontSize: '0.95rem', margin: 0 },
  form: { display: 'flex', flexDirection: 'column', gap: '15px' },
  row: { display: 'flex', gap: '20px', flexWrap: 'wrap' },
  inputGroup: { flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '200px' },
  label: { fontSize: '0.9rem', fontWeight: '600', color: '#4a5568' },
  input: {
    padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0',
    fontSize: '1rem', backgroundColor: '#fff', color: '#1a202c',
    outline: 'none', width: '100%', boxSizing: 'border-box'
  },
  saveBtn: {
    marginTop: '20px', padding: '14px', borderRadius: '8px', border: 'none',
    backgroundColor: '#fff', border: '2px solid #1a202c', color: '#1a202c',
    fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer',
    transition: 'all 0.2s', textTransform: 'uppercase', letterSpacing: '1px'
  },
  predictBtn: {
    padding: '0 20px', borderRadius: '8px', border: 'none',
    backgroundColor: '#3b82f6', color: 'white', fontWeight: 'bold', cursor: 'pointer',
    transition: 'background-color 0.2s'
  }
};