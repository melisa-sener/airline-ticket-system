import { useState } from 'react';
import axios from 'axios';

export default function UserSearch({ API_URL, onLogout }) {
  // --- SEARCH STATES ---
  const [searchParams, setSearchParams] = useState({ from: '', to: '', date: '', passengers: 1 });
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);

  // --- BOOKING & MODAL STATES ---
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [bookingForm, setBookingForm] = useState({ name: '', email: '' });
  
  const [isMember, setIsMember] = useState(false);        // Checkbox: "Are you a member?"
  const [memberInfo, setMemberInfo] = useState(null);     // Stores logged-in member data
  const [usePoints, setUsePoints] = useState(false);      // Checkbox: "Pay with Miles"
  const [wantToBeMember, setWantToBeMember] = useState(false); // Checkbox: "I want to join"

  // 1. Function to Search Flights
  const handleSearch = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.get(`${API_URL}/flights/search`, { params: searchParams });
      setResults(res.data);
      setSearched(true);
    } catch (err) { 
      alert("Error: Backend might be down."); 
    }
  };

  // 2. Function to Check Member Status (IAM Login)
  const handleCheckMember = async () => {
    if (!bookingForm.email) return alert("Please enter email!");
    try {
      // Send request to IAM Service via API Gateway
      const res = await axios.post(`${API_URL}/auth/login`, { email: bookingForm.email });
      
      // Extract Token and User info
      const { token, user } = res.data;
      
      // IMPORTANT: Save token to localStorage for authenticated requests
      localStorage.setItem('token', token); 
      
      setMemberInfo(user);
      setBookingForm(prev => ({ ...prev, name: `${user.first_name} ${user.last_name}` }));
      alert(`✅ Welcome back, ${user.first_name}!`);
    } catch (err) {
      alert("Member not found.");
    }
  };

  // 3. Function to Submit Booking
  const handleBooking = async (e) => {
    e.preventDefault();
    try {
      // Retrieve token from storage (if exists)
      const token = localStorage.getItem('token');

      // Send booking data to backend
      await axios.post(`${API_URL}/bookings`, {
        flight_id: selectedFlight.id,
        passenger_name: bookingForm.name,
        passenger_email: bookingForm.email,
        use_points: usePoints,
        create_member: wantToBeMember
      }, {
        // IMPORTANT: Attach Token to Header so Backend knows who is booking
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      alert(`✅ Ticket Purchased Successfully!\n\nFlight: ${selectedFlight.flight_code}\nEmail: ${bookingForm.email}`);
      
      // Close modal and refresh results (to update capacity)
      setSelectedFlight(null);
      handleSearch(e); 
    } catch (error) {
      alert("Booking Failed: " + (error.response?.data?.error || "Unknown Error"));
    }
  };

  // Helper: Calculate Arrival Time (assuming 09:00 start)
  const calculateTimes = (duration) => {
    const startH = 9; const startM = 0;
    const end = new Date(); end.setHours(startH, startM + (duration || 0));
    const fmt = n => n.toString().padStart(2,'0');
    return { dep: '09:00', arr: `${fmt(end.getHours())}:${fmt(end.getMinutes())}` };
  };

  return (
    <div style={styles.fullScreenContainer}>
      <button onClick={onLogout} style={styles.logoutBtn}>Logout ↪</button>
      
      {/* --- SEARCH SECTION --- */}
      <div style={styles.contentWrapper}>
        <h1 style={styles.mainTitle}>Find Your Flight</h1>
        
        <div style={styles.searchContainer}>
          <form onSubmit={handleSearch} style={styles.searchForm}>
            <input style={styles.input} placeholder="From (e.g. Istanbul)" value={searchParams.from} onChange={e=>setSearchParams({...searchParams, from:e.target.value})} />
            <span style={{fontSize:'1.5rem', color:'#ccc'}}>⇄</span>
            <input style={styles.input} placeholder="To (e.g. London)" value={searchParams.to} onChange={e=>setSearchParams({...searchParams, to:e.target.value})} />
            <input style={styles.input} type="date" value={searchParams.date} onChange={e=>setSearchParams({...searchParams, date:e.target.value})} />
            <button type="submit" style={styles.searchBtn}>SEARCH ➝</button>
          </form>
        </div>

        {/* --- RESULTS SECTION --- */}
        <div style={styles.resultsContainer}>
           {searched && results.length === 0 && <p style={{background:'white', padding:'10px'}}>No flights found.</p>}
           
           {results.map(flight => {
             const times = calculateTimes(flight.duration_minutes);
             return (
              <div key={flight.id} style={styles.resultCard}>
                {/* Left: Flight Info */}
                <div style={styles.flightInfo}>
                   <div style={styles.timeBlock}>
                     <span style={styles.timeText}>{times.dep}</span>
                     <span style={styles.codeText}>{flight.origin.substring(0,3).toUpperCase()}</span>
                   </div>
                   <div style={styles.durationBlock}>
                      <span>{flight.duration_minutes} min</span>
                      <div style={styles.line}>✈</div>
                      <span style={{color:'green', fontSize:'0.8rem'}}>Direct</span>
                   </div>
                   <div style={styles.timeBlock}>
                     <span style={styles.timeText}>{times.arr}</span>
                     <span style={styles.codeText}>{flight.destination.substring(0,3).toUpperCase()}</span>
                   </div>
                </div>

                {/* Right: Price & Button */}
                <div style={styles.priceBlock}>
                  <span style={styles.priceText}>${flight.price}</span>
                  <button style={styles.selectBtn} onClick={() => {
                    setSelectedFlight(flight);
                    // Reset modal states
                    setMemberInfo(null); setIsMember(false); setUsePoints(false); setWantToBeMember(false);
                    setBookingForm({name:'', email:''});
                  }}>Select Flight</button>
                  <span style={{fontSize:'0.8rem', color:'#666'}}>Capacity: {flight.capacity}</span>
                </div>
              </div>
             );
           })}
        </div>
      </div>

      {/* --- BOOKING MODAL (POPUP) --- */}
      {selectedFlight && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <h3>Complete Booking</h3>
              <button onClick={() => setSelectedFlight(null)} style={styles.closeBtn}>×</button>
            </div>

            <div style={styles.modalBody}>
              <p style={{color:'#666', marginBottom:'15px'}}>Flight to <strong>{selectedFlight.destination}</strong></p>
              
              {/* A: MEMBER CHECK */}
              <div style={styles.memberBox}>
                <label style={{cursor:'pointer', display:'flex', alignItems:'center'}}>
                  <input type="checkbox" checked={isMember} onChange={e => setIsMember(e.target.checked)} />
                  <span style={{marginLeft:'8px', fontWeight:'bold'}}>Are you a Miles&Smiles member?</span>
                </label>
              </div>

              <form onSubmit={handleBooking}>
                {/* Email Input + Check Button */}
                <label style={styles.label}>Email Address</label>
                <div style={{display:'flex', gap:'5px', marginBottom:'15px'}}>
                  <input style={styles.input} required type="email" placeholder="example@email.com"
                    value={bookingForm.email} onChange={e => setBookingForm({...bookingForm, email:e.target.value})} />
                  
                  {isMember && (
                    <button type="button" onClick={handleCheckMember} style={styles.checkBtn}>Check</button>
                  )}
                </div>

                <label style={styles.label}>Passenger Name</label>
                <input style={styles.input} required type="text" placeholder="Full Name"
                   value={bookingForm.name} onChange={e => setBookingForm({...bookingForm, name:e.target.value})}
                   disabled={!!memberInfo} // Disable name input if logged in
                />

                {/* B: PAY WITH MILES (Only for logged in members) */}
                {memberInfo && (
                  <div style={styles.milesBox}>
                    <p style={{margin:'0 0 5px 0', color:'#059669', fontWeight:'bold'}}>
                       Balance: {memberInfo.miles_balance} Miles
                    </p>
                    <label style={{cursor:'pointer', display:'flex', alignItems:'center'}}>
                      <input type="checkbox" checked={usePoints} onChange={e => setUsePoints(e.target.checked)} />
                      <span style={{marginLeft:'8px'}}>Pay with Miles (Cost: {selectedFlight.price * 100})</span>
                    </label>
                  </div>
                )}

                {/* C: SIGN UP OPTION (Only for non-members) */}
                {!isMember && (
                  <div style={{marginTop:'15px'}}>
                    <label style={{cursor:'pointer', display:'flex', alignItems:'center', fontSize:'0.9rem'}}>
                      <input type="checkbox" checked={wantToBeMember} onChange={e => setWantToBeMember(e.target.checked)} />
                      <span style={{marginLeft:'8px'}}>I want to join Miles&Smiles (Get 1000 Miles!)</span>
                    </label>
                  </div>
                )}

                {/* TOTAL PRICE */}
                <div style={styles.totalPrice}>
                  Total: {usePoints ? <span style={{color:'#059669'}}>0 USD (Miles)</span> : `$${selectedFlight.price}`}
                </div>

                <button type="submit" style={styles.confirmBtn}>CONFIRM & BUY</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- STYLES (Light Theme & Wider Flight Line) ---
const styles = {
  fullScreenContainer: { 
    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', 
    background: 'url("https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=2074") center/cover', 
    display: 'flex', justifyContent: 'center', overflowY: 'auto' 
  },
  logoutBtn: { 
    position: 'absolute', top: '25px', right: '30px', 
    padding: '10px 25px', background: '#c8102e', color: 'white', 
    border: 'none', borderRadius: '30px', cursor: 'pointer', 
    fontWeight: 'bold', boxShadow: '0 4px 10px rgba(0,0,0,0.2)' 
  },
  contentWrapper: { 
    marginTop: '100px', width: '90%', maxWidth: '1000px', textAlign: 'center' 
  },
  mainTitle: { 
    fontSize: '3.5rem', color: 'white', fontWeight: '800', 
    textShadow: '0 4px 10px rgba(0,0,0,0.4)', marginBottom: '30px', letterSpacing: '-1px'
  },
  
  // SEARCH CONTAINER (White Background like Login)
  searchContainer: { 
    background: 'white', padding: '30px', borderRadius: '16px', 
    boxShadow: '0 20px 50px rgba(0,0,0,0.3)' 
  },
  searchForm: { 
    display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' 
  },
  // Inputs (Grey background, Dark text)
  input: { 
    padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', 
    flex: 1, fontSize: '1rem', background: '#f8fafc', 
    color: '#1e293b', outline: 'none', fontWeight: '500' 
  },
  searchBtn: { 
    padding: '15px 40px', background: '#c8102e', color: 'white', 
    border: 'none', borderRadius: '8px', fontWeight: 'bold', 
    fontSize: '1rem', cursor: 'pointer', transition: 'transform 0.2s',
    boxShadow: '0 4px 10px rgba(200, 16, 46, 0.3)'
  },
  
  // RESULTS CONTAINER
  resultsContainer: { 
    marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '50px' 
  },
  // RESULT CARD (White and Wide)
  resultCard: { 
    background: 'white', padding: '25px 35px', borderRadius: '12px', 
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)', transition: 'transform 0.2s' 
  },
  
  // LEFT SIDE (Flight Info) - Flex 1 to expand
  flightInfo: { 
    display: 'flex', gap: '40px', alignItems: 'center', flex: 1, marginRight: '40px' 
  },
  
  timeBlock: { 
    display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '60px' 
  },
  timeText: { 
    fontSize: '1.8rem', fontWeight: '800', color: '#1e293b' // Dark Navy
  }, 
  codeText: { 
    fontSize: '1.1rem', color: '#64748b', fontWeight: '700' // Grey
  },
  
  // MIDDLE SECTION (Line) - Flex 1 to fill space
  durationBlock: { 
    display: 'flex', flexDirection: 'column', alignItems: 'center', 
    flex: 1, 
    color: '#64748b' 
  },
  line: { 
    borderBottom: '2px solid #cbd5e1', width: '100%', textAlign: 'center', 
    color: '#cbd5e1', lineHeight: '0.1em', margin: '8px 0', fontSize: '1.2rem' 
  },
  
  // RIGHT SIDE (Price & Button)
  priceBlock: { 
    textAlign: 'right', display: 'flex', flexDirection: 'column', 
    alignItems: 'flex-end', gap: '10px', 
    paddingLeft: '30px', borderLeft: '1px dashed #cbd5e1' 
  },
  priceText: { 
    fontSize: '2rem', fontWeight: '800', color: '#c8102e' // Red Price
  },
  selectBtn: { 
    padding: '12px 30px', background: '#1e293b', color: 'white', // Dark Button
    border: 'none', borderRadius: '8px', cursor: 'pointer', 
    fontWeight: 'bold', fontSize: '0.95rem' 
  },

  // MODAL (Popup)
  modalOverlay: { 
    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', 
    background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', 
    alignItems: 'center', zIndex: 200, backdropFilter: 'blur(4px)' 
  },
  modalCard: { 
    background: 'white', width: '500px', padding: '40px', 
    borderRadius: '16px', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' 
  },
  modalHeader: { 
    display: 'flex', justifyContent: 'space-between', marginBottom: '25px', 
    borderBottom: '1px solid #e2e8f0', paddingBottom: '15px' 
  },
  closeBtn: { 
    background: 'none', border: 'none', fontSize: '2rem', cursor: 'pointer', color: '#94a3b8' 
  },
  
  memberBox: { 
    background: '#f1f5f9', padding: '15px', borderRadius: '8px', marginBottom: '20px' 
  },
  checkBtn: { 
    padding: '12px 20px', background: '#3b82f6', color: 'white', 
    border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' 
  },
  label: { 
    fontSize: '0.9rem', fontWeight: '700', color: '#475569', 
    display: 'block', marginBottom: '8px', textAlign: 'left' 
  },
  
  milesBox: { 
    marginTop: '20px', padding: '15px', border: '1px solid #10b981', 
    borderRadius: '8px', background: '#ecfdf5' 
  },
  totalPrice: { 
    marginTop: '25px', textAlign: 'right', fontSize: '1.5rem', 
    fontWeight: '800', borderTop: '1px solid #e2e8f0', paddingTop: '15px', color: '#1e293b' 
  },
  confirmBtn: { 
    width: '100%', marginTop: '25px', padding: '16px', 
    background: '#c8102e', color: 'white', border: 'none', 
    borderRadius: '8px', fontWeight: 'bold', fontSize: '1.1rem', 
    cursor: 'pointer', transition: 'background 0.3s' 
  }
};