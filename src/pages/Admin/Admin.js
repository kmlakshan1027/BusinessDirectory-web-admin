// pages/Admin.js
import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../configs/FirebaseConfigs';
import { useNavigate } from 'react-router-dom';
import SystemOverview from '../../components/Syetem_Overview';

const Admin = () => {
  const navigate = useNavigate();
  
  // Your provided color palette
  const themeColors = {
    primary: '#1B262C',    // Dark navy
    secondary: '#0F4C75',  // Deep blue
    tertiary: '#3282B8',   // Medium blue
    light: '#BBE1FA'       // Light blue
  };

  const [stats, setStats] = useState({
    pendingRequests: 0,
    updateRequests: 0,
    approvedBusinesses: 0,
    removalRequests: 0,
    totalBusinesses: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Starting to fetch admin statistics...');
      
      // Fetch new business submissions from Temporary-AddBusiness-Requests
      const addRequestsCollection = collection(db, 'Temporary-AddBusiness-Requests');
      const addRequestsSnapshot = await getDocs(addRequestsCollection);
      const pendingRequests = addRequestsSnapshot.docs.length;
      console.log('New Submissions (Pending requests):', pendingRequests);

      // Fetch business update requests from Temporary-Update-Requests
      const updateRequestsCollection = collection(db, 'Temporary-Update-Requests');
      const updateRequestsSnapshot = await getDocs(updateRequestsCollection);
      const updateRequests = updateRequestsSnapshot.docs.length;
      console.log('Update requests:', updateRequests);

      // Fetch removal requests from Temporary-Remove-Requests
      const removeRequestsCollection = collection(db, 'Temporary-Remove-Requests');
      const removeRequestsSnapshot = await getDocs(removeRequestsCollection);
      const removalRequests = removeRequestsSnapshot.docs.length;
      console.log('Removal requests:', removalRequests);

      // Fetch total businesses from BusinessList
      const businessListCollection = collection(db, 'BusinessList');
      const businessListSnapshot = await getDocs(businessListCollection);
      const allBusinesses = businessListSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Calculate different status counts
      const approvedBusinesses = allBusinesses.filter(b => 
        b.status === 'approved' || !b.status // Consider businesses without status as approved
      ).length;
      const totalBusinesses = allBusinesses.length;

      const newStats = {
        pendingRequests,
        updateRequests,
        approvedBusinesses,
        removalRequests,
        totalBusinesses
      };

      console.log('Updated statistics:', newStats);
      setStats(newStats);
      setLastUpdated(new Date());

    } catch (error) {
      console.error('Error fetching stats:', error);
      setError({
        message: error.message,
        code: error.code
      });
    } finally {
      setLoading(false);
    }
  };

  const AdminCard = ({ title, count, description, colorType, onClick, disabled = false, badge = null, icon }) => {
    const getColorConfig = () => {
      switch (colorType) {
        case 'primary':
          return {
            main: themeColors.primary,
            hover: '#0d1e24',
            shadow: 'rgba(27, 38, 44, 0.3)'
          };
        case 'secondary':
          return {
            main: themeColors.secondary,
            hover: '#0a3a5c',
            shadow: 'rgba(15, 76, 117, 0.3)'
          };
        case 'tertiary':
          return {
            main: themeColors.tertiary,
            hover: '#2868a0',
            shadow: 'rgba(50, 130, 184, 0.3)'
          };
        case 'success':
          return {
            main: '#28a745',
            hover: '#1e7e34',
            shadow: 'rgba(40, 167, 69, 0.3)'
          };
        case 'warning':
          return {
            main: '#ffc107',
            hover: '#e0a800',
            shadow: 'rgba(255, 193, 7, 0.3)'
          };
        case 'danger':
          return {
            main: '#dc3545',
            hover: '#c82333',
            shadow: 'rgba(220, 53, 69, 0.3)'
          };
        default:
          return {
            main: themeColors.tertiary,
            hover: '#2868a0',
            shadow: 'rgba(50, 130, 184, 0.3)'
          };
      }
    };

    const colorConfig = getColorConfig();

    return (
      <div 
        onClick={disabled ? undefined : onClick}
        style={{
          background: 'linear-gradient(145deg, #ffffff 0%, rgba(187, 225, 250, 0.05) 100%)',
          border: `2px solid rgba(187, 225, 250, 0.3)`,
          borderRadius: '24px',
          padding: '2.5rem 2rem',
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          opacity: disabled ? 0.6 : 1,
          height: '320px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(27, 38, 44, 0.1)'
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = `0 25px 50px ${colorConfig.shadow}`;
            e.currentTarget.style.borderColor = colorConfig.main;
            e.currentTarget.style.background = 'linear-gradient(145deg, #ffffff 0%, rgba(187, 225, 250, 0.1) 100%)';
          }
        }}
        onMouseLeave={(e) => {
          if (!disabled) {
            e.currentTarget.style.boxShadow = '0 8px 32px rgba(27, 38, 44, 0.1)';
            e.currentTarget.style.borderColor = 'rgba(187, 225, 250, 0.3)';
            e.currentTarget.style.background = 'linear-gradient(145deg, #ffffff 0%, rgba(187, 225, 250, 0.05) 100%)';
          }
        }}
      >
        {/* Animated Background Pattern */}
        <div style={{
          position: 'absolute',
          top: '-50%',
          left: '-50%',
          width: '200%',
          height: '200%',
          background: `radial-gradient(circle, ${colorConfig.main}08 0%, transparent 70%)`,
          pointerEvents: 'none'
        }} />

        {badge && (
          <div style={{
            position: 'absolute',
            top: '1.5rem',
            right: '1.5rem',
            backgroundColor: badge.color,
            color: 'white',
            padding: '0.5rem 1.2rem',
            borderRadius: '25px',
            fontSize: '0.8rem',
            fontWeight: '600',
            boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
            animation: 'pulse 2s infinite'
          }}>
            {badge.text}
          </div>
        )}
        
        <div style={{
          background: `linear-gradient(135deg, ${colorConfig.main} 0%, ${colorConfig.hover} 100%)`,
          color: 'white',
          width: '90px',
          height: '90px',
          borderRadius: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: count === 'N/A' ? '1.4rem' : '2rem',
          fontWeight: '800',
          marginBottom: '1.8rem',
          boxShadow: `0 15px 35px ${colorConfig.shadow}`,
          position: 'relative',
          zIndex: 2
        }}>
          {icon || count}
        </div>
        
        <h3 style={{
          color: themeColors.primary,
          margin: '0 0 1.2rem 0',
          fontSize: '1.4rem',
          fontWeight: '700',
          position: 'relative',
          zIndex: 2,
          lineHeight: '1.3'
        }}>
          {title}
        </h3>
        
        <p style={{
          color: themeColors.primary,
          margin: 0,
          fontSize: '1.05rem',
          lineHeight: '1.6',
          opacity: 0.75,
          position: 'relative',
          zIndex: 2,
          maxWidth: '280px'
        }}>
          {description}
        </p>
        
        {disabled && (
          <div style={{
            marginTop: '1.5rem',
            backgroundColor: '#ffc107',
            color: '#856404',
            padding: '0.6rem 1.5rem',
            borderRadius: '30px',
            fontSize: '0.85rem',
            fontWeight: '600',
            position: 'relative',
            zIndex: 2,
            boxShadow: '0 4px 15px rgba(255, 193, 7, 0.3)'
          }}>
            Coming Soon
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
            @keyframes pulse {
              0%, 100% { opacity: 1; transform: scale(1); }
              50% { opacity: 0.8; transform: scale(1.05); }
            }
          `}
        </style>
        <main style={{
          minHeight: '100vh',
          width: '100vw',
          background: `linear-gradient(135deg, ${themeColors.primary} 0%, ${themeColors.secondary} 50%, ${themeColors.tertiary} 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem'
        }}>
          <div style={{
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(25px)',
            borderRadius: '32px',
            padding: '4rem',
            textAlign: 'center',
            maxWidth: '500px',
            width: '100%',
            border: `1px solid rgba(187, 225, 250, 0.3)`,
            boxShadow: '0 25px 50px rgba(27, 38, 44, 0.2)'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              border: `4px solid ${themeColors.light}`,
              borderTop: `4px solid ${themeColors.tertiary}`,
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 2rem auto'
            }}></div>
            <h2 style={{ 
              color: themeColors.primary,
              marginBottom: '1rem',
              fontSize: '2rem',
              fontWeight: '700'
            }}>
              Loading Admin Dashboard
            </h2>
            <p style={{ 
              color: themeColors.primary,
              opacity: 0.7,
              fontSize: '1.1rem',
              animation: 'pulse 2s infinite'
            }}>
              Fetching latest statistics...
            </p>
          </div>
        </main>
      </>
    );
  }

  if (error) {
    return (
      <main style={{
        minHeight: '100vh',
        width: '100vw',
        background: `linear-gradient(135deg, ${themeColors.primary} 0%, ${themeColors.secondary} 50%, ${themeColors.tertiary} 100%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(25px)',
          borderRadius: '32px',
          padding: '4rem',
          textAlign: 'center',
          maxWidth: '600px',
          width: '100%',
          border: '2px solid #dc3545',
          boxShadow: '0 25px 50px rgba(220, 53, 69, 0.2)'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)',
            borderRadius: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 2rem auto',
            boxShadow: '0 12px 30px rgba(220, 53, 69, 0.3)'
          }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="2"/>
              <line x1="15" y1="9" x2="9" y2="15" stroke="white" strokeWidth="2"/>
              <line x1="9" y1="9" x2="15" y2="15" stroke="white" strokeWidth="2"/>
            </svg>
          </div>
          <h1 style={{ 
            color: '#dc3545', 
            marginBottom: '1rem',
            fontSize: '2rem',
            fontWeight: '700'
          }}>
            Error Loading Dashboard
          </h1>
          <p style={{ 
            color: themeColors.primary, 
            marginBottom: '1.5rem', 
            fontSize: '1.1rem',
            opacity: 0.8
          }}>
            Unable to load the admin dashboard statistics.
          </p>
          <p style={{ 
            color: themeColors.primary, 
            marginBottom: '2rem',
            padding: '1rem',
            background: 'rgba(220, 53, 69, 0.1)',
            borderRadius: '12px',
            fontSize: '0.95rem'
          }}>
            <strong>Error:</strong> {error.message}
          </p>
          <button
            onClick={fetchStats}
            style={{
              background: `linear-gradient(135deg, ${themeColors.tertiary} 0%, ${themeColors.secondary} 100%)`,
              color: 'white',
              border: 'none',
              padding: '1rem 2rem',
              borderRadius: '15px',
              cursor: 'pointer',
              fontSize: '1.1rem',
              fontWeight: '600',
              boxShadow: '0 8px 25px rgba(50, 130, 184, 0.3)',
              transition: 'all 0.3s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-3px)';
              e.target.style.boxShadow = '0 15px 35px rgba(50, 130, 184, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 8px 25px rgba(50, 130, 184, 0.3)';
            }}
          >
            🔄 Try Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          .admin-main {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            min-height: 100vh;
            width: 100vw;
            background: linear-gradient(135deg, ${themeColors.primary} 0%, ${themeColors.secondary} 50%, ${themeColors.tertiary} 100%);
            padding: 2rem;
            position: relative;
            overflow-x: hidden;
            overflow-y: auto;
          }
          
          .admin-main::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: 
              radial-gradient(circle at 20% 80%, rgba(187, 225, 250, 0.15) 0%, transparent 50%),
              radial-gradient(circle at 80% 20%, rgba(50, 130, 184, 0.15) 0%, transparent 50%);
            pointer-events: none;
          }
          
          .main-container {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(25px);
            border: 1px solid rgba(187, 225, 250, 0.3);
            box-shadow: 0 25px 50px rgba(27, 38, 44, 0.2);
            border-radius: 32px;
            padding: 3rem;
            width: 100%;
            max-width: 1400px;
            margin: 0 auto;
            position: relative;
            z-index: 1;
          }
          
          @keyframes pulse {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.8; transform: scale(1.05); }
          }
          
          .admin-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 2.5rem;
            margin: 3rem 0;
          }
          
          @media (max-width: 1200px) {
            .main-container {
              padding: 2rem;
            }
            .admin-grid {
              gap: 2rem;
            }
          }
          
          @media (max-width: 968px) {
            .admin-grid {
              grid-template-columns: 1fr;
            }
          }
          
          @media (max-width: 768px) {
            .admin-main {
              padding: 1rem;
            }
            .main-container {
              padding: 1.5rem;
              border-radius: 24px;
            }
            .admin-grid {
              gap: 2rem;
            }
          }
          
          @media (max-width: 480px) {
            .main-container {
              padding: 1rem;
            }
          }
        `}
      </style>
      
      <main className="admin-main">
        <div className="main-container">
          {/* Header Section */}
          <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
            <h1 style={{
              background: `linear-gradient(135deg, ${themeColors.primary} 0%, ${themeColors.secondary} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontSize: '3.5rem',
              fontWeight: '800',
              marginBottom: '1rem',
              letterSpacing: '-0.025em',
              lineHeight: '1.1'
            }}>
              Admin Dashboard
            </h1>
            
            <div style={{
              display: 'inline-block',
              padding: '0.8rem 2.5rem',
              background: `linear-gradient(135deg, ${themeColors.tertiary} 0%, ${themeColors.secondary} 100%)`,
              borderRadius: '50px',
              marginBottom: '2rem',
              boxShadow: '0 8px 25px rgba(50, 130, 184, 0.3)'
            }}>
              <span style={{
                color: 'white',
                fontSize: '1rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.8px'
              }}>
                System Management Portal
              </span>
            </div>
            
            <p style={{ 
              color: themeColors.primary,
              fontSize: '1.3rem',
              lineHeight: '1.7',
              maxWidth: '600px',
              margin: '0 auto 1.5rem auto',
              opacity: 0.8,
              fontWeight: '500'
            }}>
              Manage Business Requests, Approvals, and View Comprehensive System Analytics
            </p>
            
            {lastUpdated && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                gap: '1rem', 
                flexWrap: 'wrap',
                marginTop: '1.5rem'
              }}>
                <p style={{ 
                  color: themeColors.tertiary, 
                  fontSize: '0.95rem',
                  fontStyle: 'italic',
                  margin: 0,
                  fontWeight: '500'
                }}>
                  Last updated: {lastUpdated.toLocaleString()}
                </p>
                <button
                  onClick={fetchStats}
                  style={{
                    backgroundColor: 'transparent',
                    border: `2px solid ${themeColors.tertiary}`,
                    color: themeColors.tertiary,
                    padding: '0.5rem 1.2rem',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: '600',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.backgroundColor = themeColors.tertiary;
                    e.target.style.color = 'white';
                    e.target.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.backgroundColor = 'transparent';
                    e.target.style.color = themeColors.tertiary;
                    e.target.style.transform = 'translateY(0)';
                  }}
                >
                  🔄 Refresh Data
                </button>
              </div>
            )}
          </div>

          {/* System Overview Component */}
          <SystemOverview stats={stats} themeColors={themeColors} />

          {/* Main Admin Actions */}
          <div className="admin-grid">
            <AdminCard
              title="New Business Requests"
              count={stats.pendingRequests}
              description="Review and Approve New Business Submissions from Users"
              colorType="tertiary"
              onClick={() => navigate('/admin/add-business-requests')}
              badge={stats.pendingRequests > 0 ? { text: 'Action Required', color: '#dc3545' } : null}
            />
            
            <AdminCard
              title="Update Requests"
              count={stats.updateRequests}
              description="Handle Business Information Update Requests from Owners"
              colorType="warning"
              onClick={() => navigate('/admin/update-business-requests')}
              badge={stats.updateRequests > 0 ? { text: 'Action Required', color: '#dc3545' } : null}
            />
            
            <AdminCard
              title="Removal Requests"
              count={stats.removalRequests}
              description="Review and Process Business Removal Requests"
              colorType="danger"
              onClick={() => navigate('/admin/remove-business-requests')}
              badge={stats.removalRequests > 0 ? { text: 'Action Required', color: '#dc3545' } : null}
            />
            
            <AdminCard
              title="All Businesses"
              count={stats.totalBusinesses}
              description="View and Manage all Businesses in the System Database"
              colorType="success"
              onClick={() => navigate('/admin/all-businesses')}
            />
          </div>

          {/* System Configuration */}
          <div style={{
            background: 'linear-gradient(145deg, #ffffff 0%, rgba(187, 225, 250, 0.05) 100%)',
            border: `2px solid rgba(187, 225, 250, 0.3)`,
            borderRadius: '24px',
            padding: '2.5rem',
            marginBottom: '3rem',
            boxShadow: '0 8px 32px rgba(27, 38, 44, 0.1)'
          }}>
            <h2 style={{ 
              color: themeColors.primary, 
              marginBottom: '2rem',
              fontSize: '1.8rem',
              fontWeight: '700',
              textAlign: 'center'
            }}>
              System Configuration
            </h2>
            
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ maxWidth: '400px', width: '100%' }}>
                <AdminCard
                  title="Backend Management"
                  icon={
                    <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="3" stroke="white" strokeWidth="2"/>
                      <path d="m19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" stroke="white" strokeWidth="2"/>
                    </svg>
                  }
                  description="Manage categories, locations, and system-wide settings"
                  colorType="primary"
                  onClick={() => navigate('/admin/backend-management')}
                  badge={{ text: 'Settings', color: themeColors.primary }}
                />
              </div>
            </div>
          </div>

          {/* Quick Actions Footer */}
          <div style={{
            marginTop: '3rem',
            padding: '2.5rem',
            background: `linear-gradient(135deg, rgba(187, 225, 250, 0.15) 0%, rgba(50, 130, 184, 0.1) 100%)`,
            borderRadius: '24px',
            border: `2px solid rgba(187, 225, 250, 0.3)`,
            textAlign: 'center',
            boxShadow: '0 8px 32px rgba(27, 38, 44, 0.1)'
          }}>
            <h3 style={{
              color: themeColors.primary,
              fontSize: '1.4rem',
              fontWeight: '700',
              marginBottom: '1.5rem'
            }}>
              Quick Actions
            </h3>
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '1.5rem',
              flexWrap: 'wrap'
            }}>
              <button
                onClick={() => window.location.reload()}
                style={{
                  background: `linear-gradient(135deg, ${themeColors.tertiary} 0%, ${themeColors.secondary} 100%)`,
                  color: 'white',
                  border: 'none',
                  padding: '0.8rem 2rem',
                  borderRadius: '15px',
                  cursor: 'pointer',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  boxShadow: '0 8px 25px rgba(50, 130, 184, 0.3)',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-3px)';
                  e.target.style.boxShadow = '0 12px 35px rgba(50, 130, 184, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 8px 25px rgba(50, 130, 184, 0.3)';
                }}
              >
                🔄 Refresh Dashboard
              </button>
              
              <button
                onClick={() => navigate('/admin/backend-management')}
                style={{
                  background: 'transparent',
                  color: themeColors.primary,
                  border: `2px solid ${themeColors.primary}`,
                  padding: '0.8rem 2rem',
                  borderRadius: '15px',
                  cursor: 'pointer',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = themeColors.primary;
                  e.target.style.color = 'white';
                  e.target.style.transform = 'translateY(-3px)';
                  e.target.style.boxShadow = '0 12px 35px rgba(27, 38, 44, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                  e.target.style.color = themeColors.primary;
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = 'none';
                }}
              >
                ⚙️ System Settings
              </button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
};

export default Admin;
