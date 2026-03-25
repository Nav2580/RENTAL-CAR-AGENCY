const API = "http://localhost:3000";

// Get JWT Token
function getToken() {
  const userData = JSON.parse(localStorage.getItem("user"));
  return userData ? userData.token : null;
}

// Get Authorization Header
function getAuthHeader() {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token && { "Authorization": `Bearer ${token}` })
  };
}

// REGISTER
function register(){
  fetch(API + "/register", {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({
      name: document.getElementById("name").value,
      email: document.getElementById("email").value,
      password: document.getElementById("password").value,
      role: document.getElementById("role").value
    })
  })
  .then(res => res.json())
  .then(data => {
    if(data.message === "User registered successfully"){
      alert("Registered successfully! Please log in.");
      window.location="login.html";
    } else {
      alert(data.message || "Registration failed");
    }
  })
  .catch(err => alert("Registration error: " + err));
}

// LOGIN
function login(){
  fetch(API + "/login", {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({
      email: document.getElementById("email").value,
      password: document.getElementById("password").value
    })
  })
  .then(res => res.json())
  .then(data => {
    if(data.token){
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);
      // Store complete user data with token
      localStorage.setItem("user", JSON.stringify({
        ...data.user,
        token: data.token
      }));
      window.location="dashboard.html";
    } else {
      alert(data.message || "Invalid login");
    }
  })
  .catch(err => alert("Login error: " + err));
}

// LOAD DASHBOARD
if(document.getElementById("menu")){
  const user = JSON.parse(localStorage.getItem("user"));
  if(user){
    document.getElementById("menu").innerHTML = `
      <p>Welcome ${user.name}</p>
      <a href="cars.html">View Cars</a>
      <a href="bookings.html">My Bookings</a>
      <button onclick="logout()">Logout</button>
    `;
  } else {
    window.location = "login.html";
  }
}

// LOAD CARS
if(document.getElementById("cars")){
  loadCars();
}

function loadCars(search = '', type = '', price = '', sort = 'name') {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (type) params.append('type', type);
  if (price) params.append('price', price);
  if (sort) params.append('sort', sort);
  
  const url = API + "/cars" + (params.toString() ? "?" + params.toString() : "");
  
  fetch(url)
  .then(res=>res.json())
  .then(data=>{
    let html="";
    data.forEach(c=>{
      const imageUrl = c.image || 'https://via.placeholder.com/300x200/4CAF50/white?text=Car+Image';
      html += `<div class="car-card">
        <div class="car-image">
          <img src="${imageUrl}" alt="${c.model}" onerror="this.src='https://via.placeholder.com/300x200/4CAF50/white?text=Car+Image'">
        </div>
        <div class="car-info">
          <h3>${c.model}</h3>
          <p><strong>Type:</strong> ${c.type}</p>
          <p><strong>₹${c.rent} per day</strong></p>
        </div>
        
        <div class="booking-form">
          <label>Pickup Date:</label>
          <input type="date" id="pickup-${c._id || c.id}" min="${new Date().toISOString().split('T')[0]}">
          
          <label>Return Date:</label>
          <input type="date" id="return-${c._id || c.id}" min="${new Date().toISOString().split('T')[0]}">
          
          <div id="price-calc-${c._id || c.id}" class="price-display"></div>
          
          <button onclick="calculatePrice('${c._id || c.id}', ${c.rent})">Calculate Price</button>
          <button onclick="rent('${c._id || c.id}')" style="display:none;" id="rent-btn-${c._id || c.id}">Book Now</button>
        </div>
      </div>`;
    });
    document.getElementById("cars").innerHTML = html || "<p>No cars found matching your criteria.</p>";
  })
  .catch(err => console.error("Error loading cars:", err));
}

// SEARCH CARS
function searchCars() {
  const searchTerm = document.getElementById("searchInput").value;
  const type = document.getElementById("typeFilter").value;
  const price = document.getElementById("priceFilter").value;
  const sort = document.getElementById("sortFilter").value;
  
  loadCars(searchTerm, type, price, sort);
}

// APPLY FILTERS
function applyFilters() {
  searchCars();
}

// CLEAR FILTERS
function clearFilters() {
  document.getElementById("searchInput").value = "";
  document.getElementById("typeFilter").value = "";
  document.getElementById("priceFilter").value = "";
  document.getElementById("sortFilter").value = "name";
  
  loadCars();
}

// CALCULATE PRICE
function calculatePrice(carId, dailyRate){
  const pickupDate = document.getElementById(`pickup-${carId}`).value;
  const returnDate = document.getElementById(`return-${carId}`).value;
  const priceDisplay = document.getElementById(`price-calc-${carId}`);
  const rentBtn = document.getElementById(`rent-btn-${carId}`);
  
  if(!pickupDate || !returnDate){
    priceDisplay.innerHTML = "<p style='color:red;'>Please select both dates</p>";
    rentBtn.style.display = "none";
    return;
  }
  
  const pickup = new Date(pickupDate);
  const returnD = new Date(returnDate);
  const today = new Date();
  today.setHours(0,0,0,0);
  
  if(pickup < today){
    priceDisplay.innerHTML = "<p style='color:red;'>Pickup date cannot be in the past</p>";
    rentBtn.style.display = "none";
    return;
  }
  
  if(returnD <= pickup){
    priceDisplay.innerHTML = "<p style='color:red;'>Return date must be after pickup date</p>";
    rentBtn.style.display = "none";
    return;
  }
  
  const timeDiff = returnD.getTime() - pickup.getTime();
  const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
  const totalPrice = daysDiff * dailyRate;
  
  priceDisplay.innerHTML = `
    <p><strong>Duration:</strong> ${daysDiff} day(s)</p>
    <p><strong>Total Price:</strong> ₹${totalPrice}</p>
  `;
  
  rentBtn.style.display = "inline-block";
  rentBtn.textContent = `Book Now - ₹${totalPrice}`;
  rentBtn.setAttribute('data-days', daysDiff);
  rentBtn.setAttribute('data-price', totalPrice);
}

// RENT
function rent(carId){
  const user = JSON.parse(localStorage.getItem("user"));
  if(!user) return alert("Please login");
  
  const pickupDate = document.getElementById(`pickup-${carId}`).value;
  const returnDate = document.getElementById(`return-${carId}`).value;
  const rentBtn = document.getElementById(`rent-btn-${carId}`);
  const totalDays = parseInt(rentBtn.getAttribute('data-days'));
  const totalPrice = parseInt(rentBtn.getAttribute('data-price'));
  
  if(!pickupDate || !returnDate || !totalDays || !totalPrice){
    return alert("Please calculate price first");
  }
  
  fetch(API + "/rent", {
    method:"POST",
    headers: getAuthHeader(),
    body: JSON.stringify({ 
      carId, 
      pickupDate, 
      returnDate, 
      totalDays, 
      totalPrice 
    })
  })
  .then(res => res.json())
  .then(data => {
    if(data.message === "Booked"){
      alert(`Car booked successfully! Total: ₹${totalPrice} for ${totalDays} days`);
      window.location = "bookings.html";
    } else {
      alert(data.message || "Booking failed");
    }
  })
  .catch(err => alert("Booking error: " + err));
}

// LOAD BOOKINGS
if(document.getElementById("bookings")){
  const user = JSON.parse(localStorage.getItem("user"));
  if(user){
    fetch(API + "/bookings", {
      method: "GET",
      headers: getAuthHeader()
    })
    .then(res => res.json())
    .then(data => {
      let html = "";
      if(Array.isArray(data) && data.length > 0){
        data.forEach(b => {
          const carModel = b.carId ? b.carId.model : 'Unknown Car';
          const carImage = b.carId ? b.carId.image : 'https://via.placeholder.com/150x100/4CAF50/white?text=Car';
          const carRent = b.carId ? b.carId.rent : 'N/A';
          const pickupDate = b.pickupDate ? new Date(b.pickupDate).toLocaleDateString() : 'N/A';
          const returnDate = b.returnDate ? new Date(b.returnDate).toLocaleDateString() : 'N/A';
          
          html += `<div class="booking-card">
            <div class="booking-image">
              <img src="${carImage}" alt="${carModel}" onerror="this.src='https://via.placeholder.com/150x100/4CAF50/white?text=Car'">
            </div>
            <div class="booking-info">
              <h3>${carModel}</h3>
              <p><strong>Daily Rate:</strong> ₹${carRent}</p>
              <p><strong>Pickup Date:</strong> ${pickupDate}</p>
              <p><strong>Return Date:</strong> ${returnDate}</p>
              <p><strong>Duration:</strong> ${b.totalDays || 'N/A'} days</p>
              <p><strong>Total Price:</strong> ₹${b.totalPrice || 'N/A'}</p>
              <p><strong>Status:</strong> <span class="status-${b.status}">${b.status}</span></p>
              <p><strong>Booked on:</strong> ${new Date(b.bookingDate).toLocaleDateString()}</p>
              ${b.status === 'active' ? `<button onclick="cancelBooking('${b._id || b.id}')">Cancel</button>` : ''}
            </div>
          </div>`;
        });
      } else {
        html = "<p>No bookings yet.</p>";
      }
      document.getElementById("bookings").innerHTML = html;
    })
    .catch(err => alert("Error loading bookings: " + err));
  } else {
    window.location = "login.html";
  }
}

// CANCEL BOOKING
function cancelBooking(bookingId){
  if(!confirm("Are you sure you want to cancel this booking?")) return;
  
  fetch(API + "/cancel-booking/" + bookingId, {
    method: "POST",
    headers: getAuthHeader(),
    body: JSON.stringify({})
  })
  .then(res => res.json())
  .then(data => {
    alert(data.message);
    location.reload();
  })
  .catch(err => alert("Error: " + err));
}

// LOGOUT
function logout(){
  localStorage.removeItem("user");
  localStorage.removeItem("token");
  window.location = "index.html";
}