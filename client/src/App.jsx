import { useState, useEffect } from 'react';
import Login from './Login';
import AdminPanel from './AdminPanel';
import UserSearch from './UserSearch';

export default function App() {
  const API_URL = "http://localhost:3000"; // Gateway Portu
  
  // State: Holds the current screen/role (null, 'admin', 'user')
  const [userRole, setUserRole] = useState(null);

  // Sayfa yenilenince oturumu hatırla (Token varsa)
  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedRole = localStorage.getItem('userRole');
    if (token && savedRole) {
      setUserRole(savedRole);
    }
  }, []);

  // Logout function to reset state
  const handleLogout = () => {
    localStorage.removeItem('token');     // Token'ı sil
    localStorage.removeItem('userRole');  // Rolü sil
    setUserRole(null);
  };

  return (
    <div style={styles.page}>
      {/* NAVBAR - ONLY VISIBLE FOR NORMAL USERS */}
      {userRole === 'user' && (
        <nav style={styles.navbar}>
          <h1 style={styles.logo}>✈️ Airlines Ticketing System</h1>
          <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
        </nav>
      )}

      {/* CONTENT AREA */}
      <div style={styles.container}>
        {/* If not logged in, show Login screen */}
        {!userRole && (
          <Login 
            onLogin={setUserRole} 
            API_URL={API_URL}
          />
        )}
        
        {/* If Admin, show Admin Panel */}
        {userRole === 'admin' && <AdminPanel API_URL={API_URL} onLogout={handleLogout} />}
        
        {/* If User, show Search Panel */}
        {userRole === 'user' && <UserSearch API_URL={API_URL} onLogout={handleLogout} />}
      </div>
    </div>
  );
}

// STYLES
const styles = {
  page: {
    minHeight: '100vh',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    backgroundColor: '#f0f2f5',
    color: '#333'
  },
  navbar: {
    backgroundColor: '#232b38', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  logo: { margin: 0, color: '#fff', fontSize: '1.4rem' },
  logoutBtn: {
    background: 'transparent', border: '1px solid rgba(255,255,255,0.6)', color: '#fff',
    padding: '6px 16px', borderRadius: '6px', cursor: 'pointer'
  },
  container: {
    maxWidth: '100%', margin: '0', padding: '0' 
  }
};