//components/BusinessCard.js
import React, { useState } from 'react';
import { colors } from '../utils/colors';

const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    } catch (err) {
      console.warn('Error formatting date:', err);
      return 'Invalid Date';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return '#28a745';
      case 'pending':
        return '#ffc107';
      case 'rejected':
        return '#dc3545';
      default:
        return colors.mediumGray;
    }
  };

  const truncateUrl = (url, maxLength = 50) => {
  if (!url) return 'N/A';
  if (url.length <= maxLength) return url;
  return url.substring(0, maxLength) + '...';
 };

  const getStatusText = (status) => {
    if (!status) return 'Unknown';
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // Helper function to render star ratings
  const renderStars = (rating, size = '16px') => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    
    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <span key={i} style={{ color: '#FFD700', fontSize: size }}>★</span>
      );
    }
    
    if (hasHalfStar) {
      stars.push(
        <span key="half" style={{ color: '#FFD700', fontSize: size }}>⯨</span>
      );
    }
    
    const remainingStars = 5 - Math.ceil(rating);
    for (let i = 0; i < remainingStars; i++) {
      stars.push(
        <span key={`empty-${i}`} style={{ color: '#ddd', fontSize: size }}>★</span>
      );
    }
    
    return stars;
  };

  // Calculate average rating
  const calculateAverageRating = (reviews) => {
    if (!reviews || reviews.length === 0) return 0;
    const total = reviews.reduce((sum, review) => sum + (review.rating || 0), 0);
    return (total / reviews.length).toFixed(1);
  };

  // Helper function to format update history
  const formatUpdateHistory = (updateHistory) => {
    if (!updateHistory || !Array.isArray(updateHistory)) return [];
    
    return updateHistory.map((update, index) => {
      // Handle both old format (with numeric keys) and new format (direct properties)
      if (typeof update === 'object' && update !== null) {
        return {
          field: update.field || 'Unknown Field',
          oldValue: update.oldValue || 'N/A',
          newValue: update.newValue || 'N/A',
          updatedAt: update.updatedAt || null,
          updatedBy: update.updatedBy || 'Unknown',
          requestId: update.requestId || null,
          index: index
        };
      }
      return null;
    }).filter(Boolean);
  };

const BusinessCard = ({ business, index, viewMode, deletingBusinessId, handleDeleteBusiness, handleEditBusiness }) => {
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [showUpdateHistory, setShowUpdateHistory] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  // Process reviews data
  const reviews = business.reviews || [];
  const averageRating = calculateAverageRating(reviews);
  const reviewsToShow = showAllReviews ? reviews : reviews.slice(0, 3);
  const finalScore = business.finalScore || business.final_score || 0; // Handle different field naming

  // Process update history
  const updateHistory = formatUpdateHistory(business.updateHistory);
  const hasUpdateHistory = updateHistory.length > 0;

  // Handle image preview
  const openImagePreview = () => {
    if (business.imageUrl) {
      setShowImagePreview(true);
      document.body.style.overflow = 'hidden'; // Prevent background scrolling
    }
  };

  const closeImagePreview = () => {
    setShowImagePreview(false);
    document.body.style.overflow = 'unset'; // Restore scrolling
  };

  // Handle keyboard events for image preview
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      closeImagePreview();
    }
  };

  // Add event listener for escape key when preview is open
  React.useEffect(() => {
    if (showImagePreview) {
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [showImagePreview]);

  return (
    <>
      <div style={{
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '15px',
        boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
        marginBottom: '2rem',
        border: `3px solid ${getStatusColor(business.status)}`,
        position: 'relative'
      }}>
        {/* Card Number - Similar to RemoveBusinessRequest.js */}
        <div style={{
          position: 'absolute',
          top: '-15px',
          left: '20px',
          backgroundColor: colors.mediumBlue,
          color: 'white',
          padding: '0.5rem 1rem',
          borderRadius: '20px',
          fontWeight: 'bold',
          fontSize: '1rem',
          boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
          zIndex: 2
        }}>
          #{index + 1}
        </div>

        {/* Status Badge */}
        <div style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          backgroundColor: getStatusColor(business.status),
          color: 'white',
          padding: '0.4rem 1rem',
          borderRadius: '20px',
          fontSize: '0.85rem',
          fontWeight: 'bold',
          zIndex: 1
        }}>
          {getStatusText(business.status)}
        </div>

        {/* Final Score Badge */}
        {finalScore > 0 && (
          <div style={{
            position: 'absolute',
            top: '1rem',
            right: business.status ? '10rem' : '1rem',
            backgroundColor: colors.darkNavy,
            color: 'white',
            padding: '0.4rem 1rem',
            borderRadius: '20px',
            fontSize: '0.85rem',
            fontWeight: 'bold',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem'
          }}>
            <span>⭐</span>
            Final Score: {finalScore}
          </div>
        )}

        {/* Update History Badge */}
        {hasUpdateHistory && (
          <div style={{
            position: 'absolute',
            top: '1rem',
            right: finalScore > 0 ? (business.status ? '20rem' : '15rem') : (business.status ? '10rem' : '1rem'),
            backgroundColor: '#6f42c1',
            color: 'white',
            padding: '0.4rem 1rem',
            borderRadius: '20px',
            fontSize: '0.85rem',
            fontWeight: 'bold',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '0.3rem'
          }}>
            
            {updateHistory.length} Update{updateHistory.length !== 1 ? 's' : ''}
          </div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: business.imageUrl ? 'auto 1fr' : '1fr',
          gap: '1.5rem',
          marginBottom: '1rem'
        }}>
          {/* Business Image Section */}
          {business.imageUrl && (
            <div style={{
              display: 'flex',
              alignItems: 'flex-start'
            }}>
              <div style={{ position: 'relative' }}>
                <img
                  src={business.imageUrl}
                  alt={business.name || 'Business Image'}
                  style={{
                    width: '150px',
                    height: '110px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    border: '2px solid #e0e0e0',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                  }}
                  onClick={openImagePreview}
                  onMouseEnter={(e) => {
                    e.target.style.transform = 'scale(1.02)';
                    e.target.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = 'scale(1)';
                    e.target.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
                
                {/* Click to enlarge hint */}
                <div style={{
                  position: 'absolute',
                  bottom: '4px',
                  right: '4px',
                  backgroundColor: 'rgba(0,0,0,0.7)',
                  color: 'white',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '0.7rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px',
                  opacity: 0.8
                }}>
                  🔍
                </div>
                
                <div style={{
                  display: 'none',
                  backgroundColor: '#f8f9fa',
                  border: '2px dashed #dee2e6',
                  borderRadius: '8px',
                  padding: '1rem',
                  color: colors.mediumGray,
                  fontSize: '0.8rem',
                  width: '120px',
                  height: '90px',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: 'column'
                }}>
                  <div style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>📷</div>
                  <div>No Image</div>
                </div>
              </div>
            </div>
          )}

          {/* Main Content Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem',
            marginTop: hasUpdateHistory ? '4rem' : (finalScore > 0 ? '3rem' : '2rem') // Add more top margin if badges are shown
          }}>
            <div>
              <h3 style={{ color: colors.darkNavy, margin: '0 0 0.5rem 0', fontSize: '1.5rem', fontWeight: 'bold' }}>
                {business.name || 'N/A'}
              </h3>
              
              {/* Rating Summary */}
              {reviews.length > 0 && (
                <div style={{ 
                  margin: '0.5rem 0', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    {renderStars(parseFloat(averageRating), '18px')}
                  </div>
                  <span style={{ 
                    color: colors.mediumBlue, 
                    fontWeight: 'bold', 
                    fontSize: '1.1rem' 
                  }}>
                    {averageRating}
                  </span>
                  <span style={{ 
                    color: colors.mediumGray, 
                    fontSize: '0.9rem' 
                  }}>
                    ({reviews.length} review{reviews.length !== 1 ? 's' : ''})
                  </span>
                </div>
              )}

              {/* Final Score Display in main content */}
              {finalScore > 0 && (
                <div style={{ 
                  margin: '0.5rem 0', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem',
                  padding: '0.5rem',
                  backgroundColor: '#f8f9fa',
                  borderRadius: '6px',
                  border: `2px solid ${colors.mediumBlue}`
                }}>
                  <span style={{ fontSize: '1.2rem' }}>🏆</span>
                  <span style={{ 
                    color: colors.mediumBlue, 
                    fontWeight: 'bold', 
                    fontSize: '1rem' 
                  }}>
                    Final Score: {finalScore}
                  </span>
                </div>
              )}
              
              <p style={{ margin: '0.25rem 0', color: colors.mediumBlue, fontWeight: 'bold' }}>
                <strong>Business ID:</strong> {business.business_ID || 'N/A'}
              </p>
              {business.originalTempID && (
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray, fontSize: '0.9rem' }}>
                  <strong>Original Temp ID:</strong> {business.originalTempID}
                </p>
              )}
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>Category:</strong> {business.category || 'N/A'}
              </p>
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>District:</strong> {business.district || 'N/A'}
              </p>
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>Location:</strong> {business.location || 'N/A'}
              </p>
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>Address:</strong> {business.address || 'N/A'}
              </p>
            </div>
            
            <div>
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>Contact:</strong> {business.contact || 'N/A'}
              </p>
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>Email:</strong> {business.email || 'N/A'}
              </p>
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>WhatsApp:</strong> {business.whatsapp || 'N/A'}
              </p>
              <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                <strong>Website:</strong> {truncateUrl(business.website) || 'N/A'}
              </p>
              {business.status === 'approved' && business.approvedAt && (
                <p style={{ margin: '0.25rem 0', color: '#28a745', fontWeight: '500' }}>
                  <strong>Approved:</strong> {formatDate(business.approvedAt)}
                </p>
              )}
              {business.createdAt && (
                <p style={{ margin: '0.25rem 0', color: colors.mediumBlue, fontWeight: '500' }}>
                  <strong>Created:</strong> {formatDate(business.createdAt)}
                </p>
              )}
              {business.updatedAt && (
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray, fontWeight: '500', fontStyle: 'italic' }}>
                  <strong>Last Updated:</strong> {formatDate(business.updatedAt)}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* About Section */}
        {business.about && (
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
              <strong>About:</strong> {business.about}
            </p>
          </div>
        )}

        {/* Operating Hours */}
        <div style={{ marginBottom: '1rem' }}>
          <strong style={{ color: colors.darkNavy }}>Operating Hours:</strong>
          {business.alwaysOpen ? (
            <span style={{ marginLeft: '0.5rem', color: colors.mediumBlue }}>
              Always Open (24/7)
            </span>
          ) : business.operatingTimes ? (
            <div style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
              {Object.entries(business.operatingTimes).map(([day, hours]) => (
                <div key={day} style={{ margin: '0.2rem 0' }}>
                  <strong>{day.charAt(0).toUpperCase() + day.slice(1)}:</strong>{' '}
                  {hours && typeof hours === 'object' && hours.isOpen 
                    ? `${hours.openTime || 'N/A'} - ${hours.closeTime || 'N/A'}` 
                    : 'Closed'
                  }
                </div>
              ))}
            </div>
          ) : (
            <span style={{ marginLeft: '0.5rem', color: colors.mediumGray }}>
              No operating hours specified
            </span>
          )}
        </div>

        {/* Update History Section */}
        {hasUpdateHistory && (
          <div style={{ 
            marginBottom: '1rem',
            padding: '1rem',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
            border: '2px solid #6f42c1'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '1rem'
            }}>
              <h4 style={{ 
                color: '#6f42c1', 
                margin: 0,
                fontSize: '1.1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                Update History ({updateHistory.length})
              </h4>
              <button
                onClick={() => setShowUpdateHistory(!showUpdateHistory)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6f42c1',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  textDecoration: 'underline',
                  fontWeight: '500'
                }}
              >
                {showUpdateHistory ? 'Hide History' : 'Show History'}
              </button>
            </div>

            {showUpdateHistory && (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem',
                maxHeight: '400px',
                overflowY: 'auto',
                paddingRight: '0.5rem'
              }}>
                {updateHistory.map((update, updateIndex) => (
                  <div key={updateIndex} style={{
                    backgroundColor: 'white',
                    padding: '1rem',
                    borderRadius: '6px',
                    border: '2px solid #e9ecef',
                    borderLeft: '4px solid #6f42c1'
                  }}>
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '0.75rem',
                      flexWrap: 'wrap',
                      gap: '0.5rem'
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        <div style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          backgroundColor: '#6f42c1',
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.7rem',
                          fontWeight: 'bold'
                        }}>
                          {updateIndex + 1}
                        </div>
                        <div>
                          <div style={{ 
                            fontWeight: 'bold', 
                            color: colors.darkNavy,
                            fontSize: '0.9rem'
                          }}>
                            Field Updated: <span style={{ color: '#6f42c1' }}>{update.field}</span>
                          </div>
                          <div style={{ 
                            color: colors.mediumGray, 
                            fontSize: '0.8rem' 
                          }}>
                            Updated by: {update.updatedBy}
                          </div>
                        </div>
                      </div>
                      
                      <div style={{ 
                        color: colors.mediumGray, 
                        fontSize: '0.8rem',
                        textAlign: 'right'
                      }}>
                        {formatDate(update.updatedAt)}
                        {update.requestId && (
                          <div style={{ fontSize: '0.7rem', fontStyle: 'italic' }}>
                            Request ID: {update.requestId}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '1rem',
                      fontSize: '0.85rem'
                    }}>
                      <div>
                        <div style={{
                          fontWeight: 'bold',
                          color: '#dc3545',
                          marginBottom: '0.25rem'
                        }}>
                          Old Value:
                        </div>
                        <div style={{
                          padding: '0.5rem',
                          backgroundColor: '#fff5f5',
                          border: '1px solid #fecaca',
                          borderRadius: '4px',
                          color: '#991b1b',
                          fontSize: '0.8rem',
                          fontFamily: 'monospace',
                          wordBreak: 'break-all',
                          maxHeight: '100px',
                          overflowY: 'auto'
                        }}>
                          {update.oldValue || 'N/A'}
                        </div>
                      </div>
                      
                      <div>
                        <div style={{
                          fontWeight: 'bold',
                          color: '#16a34a',
                          marginBottom: '0.25rem'
                        }}>
                          New Value:
                        </div>
                        <div style={{
                          padding: '0.5rem',
                          backgroundColor: '#f0fdf4',
                          border: '1px solid #bbf7d0',
                          borderRadius: '4px',
                          color: '#166534',
                          fontSize: '0.8rem',
                          fontFamily: 'monospace',
                          wordBreak: 'break-all',
                          maxHeight: '100px',
                          overflowY: 'auto'
                        }}>
                          {update.newValue || 'N/A'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!showUpdateHistory && (
              <div style={{ 
                color: colors.mediumGray,
                fontSize: '0.9rem',
                textAlign: 'center',
                fontStyle: 'italic'
              }}>
                This business has {updateHistory.length} recorded update{updateHistory.length !== 1 ? 's' : ''}. 
                Click "Show History" to view details.
              </div>
            )}
          </div>
        )}

        {/* Reviews Section */}
        {reviews.length > 0 && (
          <div style={{ 
            marginBottom: '1rem',
            padding: '1rem',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
            border: '1px solid #e9ecef'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: '1rem'
            }}>
              <h4 style={{ 
                color: colors.darkNavy, 
                margin: 0,
                fontSize: '1.1rem'
              }}>
                Customer Reviews
              </h4>
              {reviews.length > 3 && (
                <button
                  onClick={() => setShowAllReviews(!showAllReviews)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: colors.mediumBlue,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    textDecoration: 'underline'
                  }}
                >
                  {showAllReviews ? 'Show Less' : `View All ${reviews.length} Reviews`}
                </button>
              )}
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              ...(showAllReviews && reviews.length > 3 && {
                maxHeight: '400px',
                overflowY: 'auto',
                paddingRight: '1rem',
              }),
            }}>
              {reviewsToShow.map((review, reviewIndex) => (
                <div key={reviewIndex} style={{
                  backgroundColor: 'white',
                  padding: '1rem',
                  borderRadius: '6px',
                  border: '1px solid #e0e0e0'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '0.5rem',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {/* User Avatar */}
                      {review.userImage ? (
                        <img
                          src={review.userImage}
                          alt={review.userName || 'User'}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '2px solid #e0e0e0'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          backgroundColor: colors.mediumBlue,
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.9rem',
                          fontWeight: 'bold'
                        }}>
                          {(review.userName || 'U').charAt(0).toUpperCase()}
                        </div>
                      )}
                      
                      <div>
                        <div style={{ 
                          fontWeight: 'bold', 
                          color: colors.darkNavy,
                          fontSize: '0.9rem'
                        }}>
                          {review.userName || 'Anonymous User'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          {renderStars(review.rating || 0, '14px')}
                          <span style={{ 
                            color: colors.mediumGray, 
                            fontSize: '0.8rem',
                            marginLeft: '0.25rem'
                          }}>
                            {review.rating || 0}/5
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {review.timestamp && (
                      <div style={{ 
                        color: colors.mediumGray, 
                        fontSize: '0.8rem' 
                      }}>
                        {formatDate(review.timestamp)}
                      </div>
                    )}
                  </div>
                  
                  {review.comment && (
                    <div style={{ 
                      color: colors.mediumGray,
                      fontSize: '0.9rem',
                      lineHeight: '1.4',
                      fontStyle: review.comment.startsWith('"') && review.comment.endsWith('"') ? 'italic' : 'normal'
                    }}>
                      {review.comment}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No Reviews Message */}
        {reviews.length === 0 && (
          <div style={{ 
            marginBottom: '1rem',
            padding: '1rem',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
            border: '1px solid #e9ecef',
            textAlign: 'center'
          }}>
            <div style={{ 
              color: colors.mediumGray,
              fontSize: '0.9rem'
            }}>
              <span style={{ fontSize: '1.5rem', display: 'block', marginBottom: '0.5rem' }}>⭐</span>
              No reviews yet. Be the first to review this business!
            </div>
          </div>
        )}

        {/* Contact Links */}
        <div style={{ 
          display: 'flex', 
          gap: '1rem', 
          flexWrap: 'wrap',
          marginTop: '1rem',
          marginBottom: '1rem'
        }}>
          {business.website && (
            <a 
              href={business.website.startsWith('http') ? business.website : `https://${business.website}`} 
              target="_blank" 
              rel="noopener noreferrer"
              style={{
                backgroundColor: colors.mediumBlue,
                color: 'white',
                padding: '0.5rem 1rem',
                borderRadius: '5px',
                textDecoration: 'none',
                fontSize: '0.9rem'
              }}
            >
              Visit Website
            </a>
          )}
          {business.facebook && (
            <a 
              href={business.facebook.startsWith('http') ? business.facebook : `https://${business.facebook}`} 
              target="_blank" 
              rel="noopener noreferrer"
              style={{
                backgroundColor: '#4267B2',
                color: 'white',
                padding: '0.5rem 1rem',
                borderRadius: '5px',
                textDecoration: 'none',
                fontSize: '0.9rem'
              }}
            >
              Facebook
            </a>
          )}
          {business.locationUrl && (
            <a 
              href={business.locationUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              style={{
                backgroundColor: '#34A853',
                color: 'white',
                padding: '0.5rem 1rem',
                borderRadius: '5px',
                textDecoration: 'none',
                fontSize: '0.9rem'
              }}
            >
              View Location
            </a>
          )}
          {business.whatsapp && (
            <a 
              href={`https://wa.me/${business.whatsapp.replace(/\D/g, '')}`}
              target="_blank" 
              rel="noopener noreferrer"
              style={{
                backgroundColor: '#25D366',
                color: 'white',
                padding: '0.5rem 1rem',
                borderRadius: '5px',
                textDecoration: 'none',
                fontSize: '0.9rem'
              }}
            >
              WhatsApp
            </a>
          )}
        </div>

        {/* Action Buttons */}
        <div style={{
          borderTop: '2px solid #f0f0f0',
          paddingTop: '1.5rem',
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '1rem',
          flexWrap: 'wrap'
        }}>
          {/* Edit Button */}
          <button
            onClick={() => handleEditBusiness(business)}
            style={{
              backgroundColor: colors.mediumBlue,
              color: 'white',
              border: 'none',
              padding: '0.7rem 1.5rem',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = colors.darkNavy;
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = colors.mediumBlue;
            }}
          >
            Edit Business
          </button>

          {/* Delete Button */}
          <button
            onClick={() => handleDeleteBusiness(business)}
            disabled={deletingBusinessId === business.id}
            style={{
              backgroundColor: deletingBusinessId === business.id ? '#6c757d' : '#dc3545',
              color: 'white',
              border: 'none',
              padding: '0.7rem 1.5rem',
              borderRadius: '8px',
              cursor: deletingBusinessId === business.id ? 'not-allowed' : 'pointer',
              fontSize: '0.9rem',
              fontWeight: '600',
              opacity: deletingBusinessId === business.id ? 0.6 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'background-color 0.2s'
            }}
            onMouseEnter={(e) => {
              if (deletingBusinessId !== business.id) {
                e.target.style.backgroundColor = '#c82333';
              }
            }}
            onMouseLeave={(e) => {
              if (deletingBusinessId !== business.id) {
                e.target.style.backgroundColor = '#dc3545';
              }
            }}
          >
            {deletingBusinessId === business.id ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid #ffffff',
                  borderTop: '2px solid transparent',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                Deleting...
              </>
            ) : (
              <>
                Delete Permanently
              </>
            )}
          </button>
        </div>

        {/* Detailed View */}
        {viewMode === 'detailed' && (
          <div style={{
            marginTop: '1.5rem',
            padding: '1rem',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px',
            fontSize: '0.9rem',
            borderTop: '2px solid #f0f0f0'
          }}>
            <strong style={{ color: colors.darkNavy, display: 'block', marginBottom: '0.5rem' }}>
              📋 Raw Data (All Fields):
            </strong>
            <pre style={{
              backgroundColor: '#e9ecef',
              padding: '1rem',
              borderRadius: '4px',
              overflow: 'auto',
              fontSize: '0.8rem',
              whiteSpace: 'pre-wrap',
              maxHeight: '400px',
              border: '1px solid #dee2e6'
            }}>
              {JSON.stringify(business, null, 2)}
            </pre>
          </div>
        )}

        {/* CSS for spinning animation */}
        <style jsx>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }

          @media (max-width: 768px) {
            .business-card {
              padding: 1rem !important;
            }
            .main-content-grid {
              grid-template-columns: 1fr !important;
            }
            .action-buttons {
              flex-direction: column !important;
              gap: 0.5rem !important;
            }
            .contact-links {
              justify-content: center !important;
            }
          }
        `}</style>
      </div>

      {/* Image Preview Modal */}
      {showImagePreview && business.imageUrl && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            cursor: 'pointer',
            padding: '2rem'
          }}
          onClick={closeImagePreview}
        >
          {/* Close Button */}
          <button
            onClick={closeImagePreview}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '50%',
              width: '48px',
              height: '48px',
              color: 'white',
              cursor: 'pointer',
              fontSize: '1.5rem',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s',
              zIndex: 10000
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
              e.target.style.borderColor = 'rgba(255, 255, 255, 0.5)';
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
              e.target.style.borderColor = 'rgba(255, 255, 255, 0.3)';
            }}
          >
            ×
          </button>

          {/* ESC Key Hint */}
          <div
            style={{
              position: 'absolute',
              top: '1rem',
              left: '1rem',
              backgroundColor: 'rgba(0, 0, 0, 0.7)',
              color: 'white',
              padding: '0.5rem 1rem',
              borderRadius: '20px',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            <kbd style={{
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              padding: '0.2rem 0.4rem',
              borderRadius: '3px',
              fontSize: '0.8rem'
            }}>
              ESC
            </kbd>
            to close
          </div>

          {/* Image Container */}
          <div
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
            onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on image
          >
            {/* Image */}
            <img
              src={business.imageUrl}
              alt={business.name || 'Business Image Preview'}
              style={{
                maxWidth: '100%',
                maxHeight: '80vh',
                objectFit: 'contain',
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                transition: 'opacity 0.2s',
                opacity: imageLoaded ? 1 : 0
              }}
              onLoad={() => setImageLoaded(true)}
              onError={(e) => {
                e.target.style.display = 'none';
                e.target.nextSibling.style.display = 'flex';
              }}
            />

            {/* Loading/Error State */}
            <div
              style={{
                display: imageLoaded ? 'none' : 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                color: 'white',
                fontSize: '1.1rem'
              }}
            >
              <div style={{
                width: '40px',
                height: '40px',
                border: '3px solid rgba(255, 255, 255, 0.3)',
                borderTop: '3px solid white',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                marginBottom: '1rem'
              }}></div>
              Loading image...
            </div>

            {/* Error State */}
            <div
              style={{
                display: 'none',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                color: 'white',
                fontSize: '1.1rem',
                textAlign: 'center'
              }}
            >
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📷</div>
              <div style={{ marginBottom: '0.5rem' }}>Failed to load image</div>
              <div style={{ fontSize: '0.9rem', opacity: 0.7 }}>
                The image might be unavailable or corrupted
              </div>
            </div>

            {/* Business Name Caption */}
            {business.name && (
              <div
                style={{
                  marginTop: '1rem',
                  padding: '0.75rem 1.5rem',
                  backgroundColor: 'rgba(0, 0, 0, 0.7)',
                  color: 'white',
                  borderRadius: '25px',
                  fontSize: '1rem',
                  fontWeight: '500',
                  textAlign: 'center',
                  maxWidth: '80vw',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {business.name}
              </div>
            )}
          </div>

          {/* Instructions */}
          <div
            style={{
              position: 'absolute',
              bottom: '2rem',
              left: '50%',
              transform: 'translateX(-50%)',
              color: 'rgba(255, 255, 255, 0.7)',
              fontSize: '0.9rem',
              textAlign: 'center'
            }}
          >
            Click anywhere outside the image to close
          </div>
        </div>
      )}
    </>
  );
};

export default BusinessCard;