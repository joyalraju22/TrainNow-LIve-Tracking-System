-> About
TrainNow is a full-stack railway travel web application. Users can track trains, check live status, view route maps  and book tickets from a single website.

-> Screenshots
<img width="1913" height="908" alt="image" src="https://github.com/user-attachments/assets/9b9a30c0-ed72-476b-b0ff-df2385508415" />
<img width="1903" height="891" alt="image" src="https://github.com/user-attachments/assets/ccbc9dfc-e100-4d14-85d2-89a1a0d6092e" />
<img width="1910" height="916" alt="image" src="https://github.com/user-attachments/assets/04650d72-34e6-4461-9c0f-ecad5c25f47d" />
<img width="1722" height="888" alt="image" src="https://github.com/user-attachments/assets/35d1f95b-a0cf-4c99-ae73-e8d8368c3f7a" />
<img width="1672" height="888" alt="image" src="https://github.com/user-attachments/assets/594a3247-f413-49d3-b48d-583fa816d6e9" />
<img width="1877" height="891" alt="image" src="https://github.com/user-attachments/assets/c4959227-4238-487f-ad0d-dc131239235e" />

-> Features
- Track trains and search for train details
- Check live train status
- View train routes on a map
- Check PNR status
- Book tickets and view a booking confirmation
- Cancel bookings
- Sign in with a username and password
- Admin pages for managing trains

-> Tech Stack
- **Frontend:** React
- **Backend:** Node.js, Express.js
- **Database:** MongoDB
- **Other libraries:** React Router, Axios, Leaflet (for maps)

-> How It Works
The React frontend sends requests to the Express.js backend, which reads and saves data in MongoDB. Some features, such as live status and PNR status, get their information from external data sources.

-> Installation
1. Clone the repository
   ```
   git clone https://github.com/joyalraju22/TrainNow-LIve-Tracking-System.git
   cd TrainNow-LIve-Tracking-System
   ```
2. Install dependencies [adjust folder names to match your project]
   ```
   cd server
   npm install
   cd ../client
   npm install
   ```
3. Create a `.env` file in the backend folder by copying `.env.example`, then add your own values
4. Start the backend
   ```
   cd server
   npm start
   ```
5. Start the frontend in a second terminal
   ```
   cd client
   npm start
   ```
6. Open the app at `http://localhost:3000`

-> Author
Joyal Raju N | https://www.linkedin.com/in/joyal-raju-n/ | joyalraju402@gmail.com
