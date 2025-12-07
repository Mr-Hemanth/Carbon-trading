import React from 'react';
import { Routes, Route, BrowserRouter as Router } from 'react-router-dom';
import { NotificationProvider } from './context/NotificationContext';
import ErrorBoundary from './Components/ErrorBoundary';
import Header from './Components/Header';
import Footer from './Components/Footer';
import Welcome from "./Pages/Welcome";
import Home from './Pages/Home';
import About from './Pages/About';
import ContactUs from './Components/Contact';
import Login from './Pages/Login';
import SignupForm from './Pages/SignupForm';
import Sellers from './Components/Sellers/Sellers';
import SellersList from './Components/SellersList';
import Dashboard from './Pages/Dashboard';
import Profile from './Components/Profile/Profile';
import Market from './Components/Market/Market.js';

function App() {
  return (
    <ErrorBoundary>
      <NotificationProvider>
        <Router>
          <div className="app">
            <Header />
            <main>
              <Routes>
                <Route path="/" element={<Welcome />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<ContactUs />} />
                <Route path="/home" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<SignupForm />} />
                <Route path="/seller" element={<Sellers />} />
                <Route path="/sellerlist" element={<SellersList />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/market" element={<Market />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </Router>
      </NotificationProvider>
    </ErrorBoundary>
  );
}

export default App;
