//Backend_Management.js
import React, { useState } from 'react';
import { Settings, Tag, MapPin, Image, Info } from 'lucide-react';
import CategoryManagement from '../../components/Category_Management'; 
import LocationManagement from '../../components/Location_Management'; 
import ImageManagement from '../../components/Image_Management'; 

const colors = {
  darkestBlue: '#1B262C',
  darkBlue: '#0F4C75',
  mediumBlue: '#3282B8',
  lightBlue: '#BBE1FA',
  white: '#FFFFFF',
  lightGray: '#F8F9FA',
  mediumGray: '#6C757D',
  darkNavy: '#2C3E50'
};

const BackendManagement = () => {
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);

  const managementCards = [
    {
      id: 'categories',
      title: 'Category Management',
      description: 'Add, edit, or remove business categories. Manage the classification system used throughout the platform to organize businesses effectively.',
      icon: Tag,
      color: colors.mediumBlue,
      lightColor: colors.lightBlue,
      features: ['Add new categories', 'Edit existing ones', 'Remove unused categories', 'Organize business types'],
      onClick: () => setShowCategoryModal(true), // This will now open the CategoryManagement component
      stats: '24 Active Categories'
    },
    {
      id: 'locations',
      title: 'Location Management',
      description: 'Manage districts, cities, and location data. Control the geographical organization system for business listings and location-based searches.',
      icon: MapPin,
      color: colors.darkBlue,
      lightColor: colors.lightBlue,
      features: ['Add districts', 'Manage cities', 'Organize geographical data', 'Location hierarchies'],
      onClick: () => setShowLocationModal(true),
      stats: '156 Locations'
    },
    {
      id: 'images',
      title: 'Image Management',
      description: 'View, organize, and manage all images stored in Firebase Storage. Monitor storage usage and maintain media files efficiently.',
      icon: Image,
      color: colors.darkestBlue,
      lightColor: colors.lightBlue,
      features: ['View all images', 'Organize by folders', 'Delete unused files', 'Monitor storage usage'],
      onClick: () => setShowImageModal(true),
      stats: '2.3GB Storage Used'
    }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: `linear-gradient(135deg, ${colors.lightBlue}15 0%, ${colors.mediumBlue}10 100%)`,
      padding: '2rem',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        
        {/* Header Section */}
        <div style={{
          background: `linear-gradient(135deg, ${colors.darkestBlue} 0%, ${colors.darkBlue} 100%)`,
          borderRadius: '20px',
          padding: '3rem 2rem',
          marginBottom: '2rem',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(27, 38, 44, 0.3)'
        }}>
          {/* Background Pattern */}
          <div style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: '300px',
            height: '300px',
            background: `radial-gradient(circle, ${colors.mediumBlue}20 0%, transparent 70%)`,
            borderRadius: '50%',
            transform: 'translate(30%, -30%)'
          }}></div>
          
          <div style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: '2rem'
          }}>
            <div style={{
              background: `linear-gradient(135deg, ${colors.mediumBlue} 0%, ${colors.lightBlue} 100%)`,
              padding: '1.5rem',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Settings size={40} color={colors.darkestBlue} />
            </div>
            
            <div>
              <h1 style={{
                color: colors.white,
                fontSize: '3rem',
                fontWeight: '700',
                margin: 0,
                marginBottom: '0.5rem',
                letterSpacing: '-0.02em'
              }}>
                Backend Management
              </h1>
              <p style={{
                color: colors.lightBlue,
                fontSize: '1.2rem',
                margin: 0,
                opacity: 0.9,
                maxWidth: '600px'
              }}>
                Manage system-wide settings including categories, location data, and media files for the business directory.
              </p>
            </div>
          </div>
        </div>

        {/* Management Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
          gap: '2rem',
          marginBottom: '2rem'
        }}>
          {managementCards.map((card) => {
            const IconComponent = card.icon;
            return (
              <div key={card.id} style={{
                background: colors.white,
                borderRadius: '20px',
                padding: '2.5rem',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 20px 40px rgba(0,0,0,0.08)',
                border: `2px solid ${card.lightColor}40`,
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px)';
                e.currentTarget.style.boxShadow = '0 32px 64px rgba(0,0,0,0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.08)';
              }}
              >
                {/* Background Gradient */}
                <div style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: '200px',
                  height: '200px',
                  background: `radial-gradient(circle, ${card.color}08 0%, transparent 70%)`,
                  borderRadius: '50%',
                  transform: 'translate(25%, -25%)'
                }}></div>
                
                <div style={{ position: 'relative', zIndex: 1 }}>
                  {/* Header */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '1rem'
                    }}>
                      <div style={{
                        background: `linear-gradient(135deg, ${card.color} 0%, ${card.color}90 100%)`,
                        padding: '1rem',
                        borderRadius: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <IconComponent size={28} color={colors.white} />
                      </div>
                      
                      <div style={{
                        background: `${card.color}10`,
                        padding: '0.5rem 1rem',
                        borderRadius: '20px',
                        fontSize: '0.85rem',
                        color: card.color,
                        fontWeight: '600'
                      }}>
                        {card.stats}
                      </div>
                    </div>
                    
                    <h2 style={{
                      color: colors.darkNavy,
                      fontSize: '1.5rem',
                      fontWeight: '700',
                      margin: 0,
                      marginBottom: '0.75rem'
                    }}>
                      {card.title}
                    </h2>
                    
                    <p style={{
                      color: colors.mediumGray,
                      fontSize: '1rem',
                      lineHeight: '1.6',
                      margin: 0
                    }}>
                      {card.description}
                    </p>
                  </div>

                  {/* Features */}
                  <div style={{
                    background: `${card.color}05`,
                    borderRadius: '12px',
                    padding: '1.25rem',
                    marginBottom: '1.5rem',
                    border: `1px solid ${card.color}15`
                  }}>
                    <p style={{
                      color: colors.darkNavy,
                      fontWeight: '600',
                      fontSize: '0.9rem',
                      margin: 0,
                      marginBottom: '0.75rem'
                    }}>
                      Key Features:
                    </p>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '0.5rem'
                    }}>
                      {card.features.map((feature, index) => (
                        <div key={index} style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem'
                        }}>
                          <div style={{
                            width: '6px',
                            height: '6px',
                            background: card.color,
                            borderRadius: '50%'
                          }}></div>
                          <span style={{
                            color: colors.mediumGray,
                            fontSize: '0.85rem'
                          }}>
                            {feature}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={card.onClick}
                    style={{
                      width: '100%',
                      background: `linear-gradient(135deg, ${card.color} 0%, ${card.color}dd 100%)`,
                      color: colors.white,
                      border: 'none',
                      padding: '1rem 2rem',
                      borderRadius: '12px',
                      fontSize: '1rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = 'translateY(-1px)';
                      e.target.style.boxShadow = `0 8px 25px ${card.color}40`;
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    <IconComponent size={20} />
                    Manage {card.title.split(' ')[0]}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Information Panel */}
        <div style={{
          background: colors.white,
          borderRadius: '20px',
          padding: '2.5rem',
          boxShadow: '0 20px 40px rgba(0,0,0,0.08)',
          border: `2px solid ${colors.lightBlue}30`
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '2rem'
          }}>
            <div style={{
              background: `linear-gradient(135deg, ${colors.mediumBlue} 0%, ${colors.darkBlue} 100%)`,
              padding: '1rem',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Info size={24} color={colors.white} />
            </div>
            <h3 style={{
              color: colors.darkNavy,
              fontSize: '1.5rem',
              fontWeight: '700',
              margin: 0
            }}>
              Management Guidelines
            </h3>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem'
          }}>
            {[
              {
                title: 'Category Management',
                tips: [
                  'Categories help organize businesses for easier discovery',
                  'Remove unused categories to keep the system clean',
                  'Consider business types when creating new categories',
                  'Changes affect all business listings immediately'
                ]
              },
              {
                title: 'Location Management',
                tips: [
                  'Maintain accurate geographical hierarchies',
                  'Ensure consistency in location naming',
                  'Consider adding new areas as the business grows',
                  'Location data affects search and filtering capabilities'
                ]
              },
              {
                title: 'Image Management',
                tips: [
                  'Regularly clean up unused images to save storage',
                  'Organize images in folders for better management',
                  'Monitor storage usage to control costs',
                  'Backup important images before deletion'
                ]
              }
            ].map((section, index) => (
              <div key={index}>
                <h4 style={{
                  color: colors.darkNavy,
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  margin: 0,
                  marginBottom: '1rem'
                }}>
                  {section.title}:
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {section.tips.map((tip, tipIndex) => (
                    <div key={tipIndex} style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.75rem'
                    }}>
                      <div style={{
                        width: '8px',
                        height: '8px',
                        background: colors.mediumBlue,
                        borderRadius: '50%',
                        marginTop: '0.5rem',
                        flexShrink: 0
                      }}></div>
                      <span style={{
                        color: colors.mediumGray,
                        fontSize: '0.95rem',
                        lineHeight: '1.5'
                      }}>
                        {tip}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Management Modal - Now uses the imported CategoryManagement component */}
        <CategoryManagement 
          isOpen={showCategoryModal} 
          onClose={() => setShowCategoryModal(false)} 
        />

        {/* Location Management Modal - Now uses the imported LocationManagement component */}
        <LocationManagement 
          isOpen={showLocationModal} 
          onClose={() => setShowLocationModal(false)} 
        />

        {/* Image Management Modal - Now uses the imported ImageManagement component */}
        <ImageManagement 
          isOpen={showImageModal} 
          onClose={() => setShowImageModal(false)} 
        />
      </div>
    </div>
  );
};

export default BackendManagement;