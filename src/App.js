// App.js 
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Admin from './pages/Admin/Admin';
import AddBusinessRequest from './pages/Admin/AddBusinessRequest';
import AllBusinesses from './pages/Admin/AllBusinesses';
import UpdateBusinessRequest from './pages/Admin/UpdateBusinessRequest';
import RemoveBusinessRequest from './pages/Admin/RemoveBusinessRequest';
import BackendManagement from './pages/Admin/Backend_Management'
import './index.css';

function App() {
  return (
    <Router>
      <div className="App" style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh'
      }}>
        <Header />
        <Routes>
          <Route path="/" element={<Admin />} />
          <Route path="/admin/add-business-requests" element={<AddBusinessRequest />} />
          <Route path="/admin/all-businesses" element={<AllBusinesses />} />
          <Route path="/admin/update-business-requests" element={<UpdateBusinessRequest />} />
          <Route path="/admin/remove-business-requests" element={<RemoveBusinessRequest />} />
          <Route path="/admin/backend-management" element={<BackendManagement />} />
        </Routes>
        <Footer />
      </div>
    </Router>
  );
}

export default App;