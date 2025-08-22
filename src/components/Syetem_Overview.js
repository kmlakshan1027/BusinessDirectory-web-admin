// components/System_Overview.js
import React from 'react';

const SystemOverview = ({ stats, themeColors }) => {
  const StatCard = ({ value, label, color, icon, trend, trendValue }) => (
    <div 
      className="stat-card"
      style={{
        background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.9) 0%, rgba(187, 225, 250, 0.1) 100%)',
        border: '2px solid rgba(187, 225, 250, 0.3)',
        borderRadius: '20px',
        padding: '2rem 1.5rem',
        textAlign: 'center',
        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
        backdropFilter: 'blur(15px)',
        position: 'relative',
        overflow: 'hidden',
        height: '180px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-8px) scale(1.02)';
        e.currentTarget.style.boxShadow = `0 20px 40px ${color}30`;
        e.currentTarget.style.borderColor = color;
        e.currentTarget.style.background = `linear-gradient(145deg, rgba(255, 255, 255, 0.95) 0%, ${color}08 100%)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0) scale(1)';
        e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.1)';
        e.currentTarget.style.borderColor = 'rgba(187, 225, 250, 0.3)';
        e.currentTarget.style.background = 'linear-gradient(145deg, rgba(255, 255, 255, 0.9) 0%, rgba(187, 225, 250, 0.1) 100%)';
      }}
    >
      {/* Floating Background Element */}
      <div style={{
        position: 'absolute',
        top: '-20px',
        right: '-20px',
        width: '100px',
        height: '100px',
        background: `radial-gradient(circle, ${color}15 0%, transparent 70%)`,
        borderRadius: '50%',
        animation: 'float 6s ease-in-out infinite',
        pointerEvents: 'none'
      }} />

      {/* Icon */}
      {icon && (
        <div style={{
          marginBottom: '1rem',
          color: color,
          opacity: 0.8
        }}>
          {icon}
        </div>
      )}
      
      {/* Value */}
      <div style={{ 
        fontSize: '2.8rem', 
        fontWeight: '800', 
        color: color,
        marginBottom: '0.5rem',
        lineHeight: '1',
        position: 'relative',
        zIndex: 2
      }}>
        {value}
      </div>
      
      {/* Label */}
      <div style={{ 
        color: themeColors.primary, 
        fontSize: '1rem',
        fontWeight: '600',
        opacity: 0.85,
        letterSpacing: '0.5px',
        textTransform: 'uppercase',
        position: 'relative',
        zIndex: 2
      }}>
        {label}
      </div>

      {/* Trend Indicator */}
      {trend && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          marginTop: '0.8rem',
          fontSize: '0.8rem',
          color: trend === 'up' ? '#28a745' : trend === 'down' ? '#dc3545' : '#6c757d',
          fontWeight: '600',
          position: 'relative',
          zIndex: 2
        }}>
          {trend === 'up' && <span style={{ marginRight: '0.3rem' }}>↗️</span>}
          {trend === 'down' && <span style={{ marginRight: '0.3rem' }}>↘️</span>}
          {trend === 'stable' && <span style={{ marginRight: '0.3rem' }}>➡️</span>}
          {trendValue}
        </div>
      )}
    </div>
  );

  const totalPendingActions = stats.pendingRequests + stats.updateRequests + stats.removalRequests;

  return (
    <>
      <style>
        {`
          @keyframes float {
            0%, 100% { transform: translateY(0px) rotate(0deg); }
            50% { transform: translateY(-8px) rotate(2deg); }
          }

          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }

          .stats-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 2rem;
            margin-bottom: 2rem;
          }

          .stats-overview-header {
            position: relative;
            overflow: hidden;
          }

          .stats-overview-header::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(
              90deg,
              transparent,
              rgba(187, 225, 250, 0.3),
              transparent
            );
            animation: shimmer 3s infinite;
          }

          @media (max-width: 1024px) {
            .stats-grid {
              grid-template-columns: repeat(2, 1fr);
              gap: 1.5rem;
            }
          }

          @media (max-width: 640px) {
            .stats-grid {
              grid-template-columns: 1fr;
              gap: 1.5rem;
            }
          }
        `}
      </style>

      <div style={{
        background: 'linear-gradient(145deg, #ffffff 0%, rgba(187, 225, 250, 0.05) 100%)',
        border: `2px solid rgba(187, 225, 250, 0.3)`,
        borderRadius: '24px',
        padding: '2.5rem',
        marginBottom: '3rem',
        position: 'relative',
        boxShadow: '0 8px 32px rgba(27, 38, 44, 0.1)'
      }}>
        {/* Header with animated background */}
        <div className="stats-overview-header" style={{
          textAlign: 'center',
          marginBottom: '2.5rem',
          position: 'relative',
          padding: '1rem 0'
        }}>
          <h2 style={{
            color: themeColors.primary,
            fontSize: '2rem',
            fontWeight: '700',
            marginBottom: '0.5rem',
            position: 'relative',
            zIndex: 2
          }}>
            System Overview
          </h2>
          <p style={{
            color: themeColors.primary,
            opacity: 0.7,
            fontSize: '1.1rem',
            fontWeight: '500',
            position: 'relative',
            zIndex: 2
          }}>
            Real-time Business Management Statistics
          </p>
        </div>

        {/* Statistics Grid */}
        <div className="stats-grid">
          <StatCard
            value={stats.pendingRequests}
            label="New Submissions"
            color={themeColors.tertiary}
            icon={
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <polyline points="14,2 14,8 20,8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <line x1="16" y1="13" x2="8" y2="13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <line x1="16" y1="17" x2="8" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <polyline points="10,9 9,9 8,9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            trend={stats.pendingRequests > 5 ? 'up' : stats.pendingRequests > 0 ? 'stable' : 'down'}
            trendValue={stats.pendingRequests > 5 ? 'High Volume' : 'Normal'}
          />

          <StatCard
            value={stats.updateRequests}
            label="Update Requests"
            color="#ffc107"
            icon={
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="m18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            trend={stats.updateRequests > 3 ? 'up' : stats.updateRequests > 0 ? 'stable' : 'down'}
            trendValue={stats.updateRequests > 3 ? 'Active' : 'Low'}
          />

          <StatCard
            value={stats.removalRequests}
            label="Removal Requests"
            color="#dc3545"
            icon={
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <polyline points="3,6 5,6 21,6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="m19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <line x1="10" y1="11" x2="10" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <line x1="14" y1="11" x2="14" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            trend={stats.removalRequests > 2 ? 'up' : stats.removalRequests > 0 ? 'stable' : 'down'}
            trendValue={stats.removalRequests > 2 ? 'Needs Attention' : 'Normal'}
          />

          <StatCard
            value={stats.totalBusinesses}
            label="Total Businesses"
            color="#28a745"
            icon={
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <polyline points="9,22 9,12 15,12 15,22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            }
            trend="up"
            trendValue="Growing"
          />
        </div>

        {/* Summary Bar */}
        <div style={{
          background: `linear-gradient(135deg, ${themeColors.primary}15 0%, ${themeColors.tertiary}10 100%)`,
          borderRadius: '16px',
          padding: '1.5rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          border: `1px solid rgba(187, 225, 250, 0.3)`
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '15px',
              background: totalPendingActions > 10 
                ? 'linear-gradient(135deg, #dc3545 0%, #c82333 100%)'
                : totalPendingActions > 5
                ? 'linear-gradient(135deg, #ffc107 0%, #e0a800 100%)'
                : 'linear-gradient(135deg, #28a745 0%, #1e7e34 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '1.2rem',
              fontWeight: '700',
              boxShadow: '0 8px 25px rgba(0,0,0,0.15)'
            }}>
              {totalPendingActions}
            </div>
            <div>
              <h3 style={{
                color: themeColors.primary,
                fontSize: '1.2rem',
                fontWeight: '700',
                margin: 0,
                marginBottom: '0.2rem'
              }}>
                Pending Actions
              </h3>
              <p style={{
                color: themeColors.primary,
                opacity: 0.7,
                fontSize: '0.9rem',
                margin: 0,
                fontWeight: '500'
              }}>
                Total items requiring admin review
              </p>
            </div>
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.6rem 1.2rem',
            borderRadius: '25px',
            background: totalPendingActions > 10 
              ? 'rgba(220, 53, 69, 0.1)'
              : totalPendingActions > 5
              ? 'rgba(255, 193, 7, 0.1)'
              : 'rgba(40, 167, 69, 0.1)',
            border: `2px solid ${
              totalPendingActions > 10 
                ? '#dc3545'
                : totalPendingActions > 5
                ? '#ffc107'
                : '#28a745'
            }20`
          }}>
            <div style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: totalPendingActions > 10 
                ? '#dc3545'
                : totalPendingActions > 5
                ? '#ffc107'
                : '#28a745',
              animation: totalPendingActions > 0 ? 'pulse 2s infinite' : 'none'
            }} />
            <span style={{
              color: totalPendingActions > 10 
                ? '#dc3545'
                : totalPendingActions > 5
                ? '#e0a800'
                : '#28a745',
              fontSize: '0.85rem',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              {totalPendingActions > 10 
                ? 'High Priority'
                : totalPendingActions > 5
                ? 'Medium Load'
                : 'All Clear'}
            </span>
          </div>
        </div>
      </div>
    </>
  );
};

export default SystemOverview;