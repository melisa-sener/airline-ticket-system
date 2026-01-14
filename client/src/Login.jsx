import { useState } from 'react';
import axios from 'axios';

export default function Login({ onLogin, API_URL }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      // 1. Backend'e istek at
      const res = await axios.post(`${API_URL}/auth/login`, {
        email: email,
        password: password
      });

      // 2. Token ve User bilgisini al
      const { token, user } = res.data;

      // 3. Token'ı kaydet
      localStorage.setItem('token', token);

      // 4. Rol Kontrolü
      if (email === "admin@airlines.com" || user.isAdmin === true) {
        onLogin("admin");
        localStorage.setItem('userRole', 'admin');
      } else {
        onLogin("user");
        localStorage.setItem('userRole', 'user');
      }

    } catch (err) {
      console.error("Login Error:", err);
      setError("Login failed! Please check credentials or backend connection.");
    }
  };

  // --- MİSAFİR GİRİŞİ (YENİ) ---
  const handleGuestLogin = () => {
    // Token yok, sadece arayüze geçiş yapıyoruz
    onLogin("user");
    localStorage.setItem('userRole', 'user');
    localStorage.removeItem('token'); // Eski token varsa temizle
  };

  return (
    <div style={styles.fullScreenContainer}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h2 style={styles.title}>✈️ Airline Ticketing Service</h2>
          <p style={styles.subtitle}>Please login to continue.</p>
        </div>
        
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Email Address</label>
            <input 
              style={styles.input}
              type="email" 
              placeholder="e.g. admin@airlines.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          
          <div style={styles.inputGroup}>
            <label style={styles.label}>Password</label>
            <input 
              style={styles.input}
              type="password" 
              placeholder="Enter your password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p style={{color:'red', fontSize:'0.9rem'}}>{error}</p>}

          <button type="submit" style={styles.button}>Login</button>
          
          {/* OR SEPARATOR */}
          <div style={{display:'flex', alignItems:'center', margin:'10px 0'}}>
            <hr style={{flex:1, border:'none', borderTop:'1px solid #ddd'}}/>
            <span style={{padding:'0 10px', color:'#999', fontSize:'0.8rem'}}>OR</span>
            <hr style={{flex:1, border:'none', borderTop:'1px solid #ddd'}}/>
          </div>

          {/* GUEST BUTTON */}
          <button type="button" onClick={handleGuestLogin} style={styles.guestButton}>
            Continue as Guest
          </button>
        </form>
        
        <div style={styles.footer}>
          <p style={styles.note}>
            *For admin access use: <b>admin@airlines.com</b>
            <br />
            *Existing member: <b>rich@member.com</b>
          </p>
        </div>
      </div>
    </div>
  );
}

// STYLES
const styles = {
  fullScreenContainer: {
    position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    backgroundImage: 'url("https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=2074&auto=format&fit=crop")', 
    backgroundSize: 'cover', backgroundPosition: 'center', zIndex: 1000
  },
  card: {
    background: 'rgba(255, 255, 255, 0.95)', padding: '40px 50px', borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.3)', width: '100%', maxWidth: '420px',
    textAlign: 'center', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.5)'
  },
  header: { marginBottom: '30px' },
  title: { margin: '0 0 10px 0', color: '#1a202c', fontSize: '1.8rem', fontWeight: '800' },
  subtitle: { color: '#718096', fontSize: '0.95rem', margin: 0 },
  form: { display: 'flex', flexDirection: 'column', gap: '15px', textAlign: 'left' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '8px' },
  label: { fontSize: '0.9rem', fontWeight: '600', color: '#4a5568' },
  input: {
    padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0',
    fontSize: '1rem', backgroundColor: '#f7fafc', color: '#1a202c', outline: 'none', transition: 'all 0.2s'
  },
  button: {
    marginTop: '5px', padding: '14px', borderRadius: '8px', border: 'none',
    backgroundColor: '#c8102e', color: 'white', fontSize: '1rem', fontWeight: 'bold',
    cursor: 'pointer', boxShadow: '0 4px 6px rgba(200, 16, 46, 0.3)', transition: 'transform 0.1s'
  },
  guestButton: {
    padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1',
    backgroundColor: 'white', color: '#475569', fontSize: '0.95rem', fontWeight: '600',
    cursor: 'pointer', transition: 'background 0.2s'
  },
  footer: { marginTop: '25px', borderTop: '1px solid #e2e8f0', paddingTop: '15px' },
  note: { fontSize: '0.85rem', color: '#718096', margin: 0 }
};