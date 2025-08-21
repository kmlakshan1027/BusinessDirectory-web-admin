// components/Location_Management.js
import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../configs/FirebaseConfigs';
import { colors } from '../utils/colors';

const LocationManagement = ({ isOpen, onClose }) => {
  // Location Management States
  const [activeTab, setActiveTab] = useState('view');
  const [districts, setDistricts] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedDistrictData, setSelectedDistrictData] = useState(null);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);
  const [newLocationName, setNewLocationName] = useState('');
  const [processingLocation, setProcessingLocation] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Edit states
  const [editingLocationKey, setEditingLocationKey] = useState(null);
  const [editLocationName, setEditLocationName] = useState('');
  const [deletingLocationKey, setDeletingLocationKey] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchDistricts();
    }
  }, [isOpen]);

  const fetchDistricts = async () => {
    try {
      setLoadingDistricts(true);
      const locationsCollection = collection(db, 'Locations');
      const locationsSnapshot = await getDocs(locationsCollection);
      
      const districtsData = locationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Sort districts alphabetically by document ID (district name)
      districtsData.sort((a, b) => a.id.localeCompare(b.id));
      
      setDistricts(districtsData);
      console.log('Districts loaded:', districtsData);
    } catch (error) {
      console.error('Error fetching districts:', error);
      alert('Error loading districts: ' + error.message);
    } finally {
      setLoadingDistricts(false);
    }
  };

  const fetchLocationsForDistrict = async (districtId) => {
    if (!districtId) {
      setSelectedDistrictData(null);
      return;
    }

    try {
      setLoadingLocations(true);
      const districtDocRef = doc(db, 'Locations', districtId);
      const districtDoc = await getDoc(districtDocRef);
      
      if (districtDoc.exists()) {
        const data = districtDoc.data();
        console.log('District data:', data);
        setSelectedDistrictData({ id: districtId, ...data });
      } else {
        console.log('District document does not exist');
        setSelectedDistrictData({ id: districtId });
      }
    } catch (error) {
      console.error('Error fetching locations for district:', error);
      alert('Error loading locations: ' + error.message);
    } finally {
      setLoadingLocations(false);
    }
  };

  const handleDistrictChange = (districtId) => {
    setSelectedDistrict(districtId);
    fetchLocationsForDistrict(districtId);
    // Reset editing state when changing districts
    setEditingLocationKey(null);
    setEditLocationName('');
    setSearchTerm(''); // Reset search when changing districts
  };

  const getLocationsFromDistrictData = (districtData) => {
    if (!districtData) return [];
    
    // Get all name fields (name1, name2, name3, etc.)
    const locations = [];
    Object.keys(districtData).forEach(key => {
      if (key.startsWith('name') && key !== 'name' && districtData[key]) {
        locations.push({
          key: key,
          name: districtData[key],
          number: parseInt(key.replace('name', '')) || 0
        });
      }
    });
    
    // Sort by number
    locations.sort((a, b) => a.number - b.number);
    return locations;
  };

  const getNextNameKey = (districtData) => {
    if (!districtData) return 'name1';
    
    let maxNumber = 0;
    Object.keys(districtData).forEach(key => {
      if (key.startsWith('name') && key !== 'name') {
        const number = parseInt(key.replace('name', ''));
        if (!isNaN(number) && number > maxNumber) {
          maxNumber = number;
        }
      }
    });
    
    return `name${maxNumber + 1}`;
  };

  const handleAddLocation = async () => {
    if (!selectedDistrict) {
      alert('Please select a district first');
      return;
    }

    if (!newLocationName.trim()) {
      alert('Location name is required');
      return;
    }

    setProcessingLocation(true);

    try {
      const districtDocRef = doc(db, 'Locations', selectedDistrict);
      const districtDoc = await getDoc(districtDocRef);
      
      let currentData = {};
      if (districtDoc.exists()) {
        currentData = districtDoc.data();
      }

      // Check if location already exists
      const existingLocations = getLocationsFromDistrictData(currentData);
      const locationExists = existingLocations.some(loc => 
        loc.name.toLowerCase().trim() === newLocationName.toLowerCase().trim()
      );

      if (locationExists) {
        alert('This location already exists in the selected district');
        return;
      }

      // Get next available name key
      const nextKey = getNextNameKey(currentData);
      
      // Update document with new location
      const updateData = {
        ...currentData,
        [nextKey]: newLocationName.trim()
      };

      await updateDoc(districtDocRef, updateData);

      console.log('Location added successfully');
      alert(`Location "${newLocationName}" added to ${selectedDistrict} successfully!`);
      
      // Reset form
      setNewLocationName('');
      
      // Refresh locations for current district and switch to view tab
      await fetchLocationsForDistrict(selectedDistrict);
      setActiveTab('view');
      
    } catch (error) {
      console.error('Error adding location:', error);
      alert(`Error adding location: ${error.message}`);
    } finally {
      setProcessingLocation(false);
    }
  };

  const startEditLocation = (locationKey, locationName) => {
    console.log('Starting edit for location:', locationKey, locationName);
    setEditingLocationKey(locationKey);
    setEditLocationName(locationName);
  };

  const cancelEditLocation = () => {
    console.log('Cancelling location edit');
    setEditingLocationKey(null);
    setEditLocationName('');
  };

  const saveEditLocation = async (locationKey) => {
    console.log('Saving location:', locationKey);
    
    if (!editLocationName.trim()) {
      alert('Location name is required');
      return;
    }

    if (!selectedDistrict) {
      alert('No district selected');
      return;
    }

    setProcessingLocation(true);

    try {
      const districtDocRef = doc(db, 'Locations', selectedDistrict);
      const districtDoc = await getDoc(districtDocRef);
      
      if (!districtDoc.exists()) {
        throw new Error('District document not found');
      }

      const currentData = districtDoc.data();
      
      // Check if new name already exists (excluding current location)
      const existingLocations = getLocationsFromDistrictData(currentData);
      const nameExists = existingLocations.some(loc => 
        loc.key !== locationKey && 
        loc.name.toLowerCase().trim() === editLocationName.toLowerCase().trim()
      );

      if (nameExists) {
        alert('This location name already exists in the selected district');
        return;
      }

      // Update the specific location
      const updateData = {
        ...currentData,
        [locationKey]: editLocationName.trim()
      };

      await updateDoc(districtDocRef, updateData);

      console.log('Location updated successfully');
      alert('Location updated successfully!');
      
      cancelEditLocation();
      await fetchLocationsForDistrict(selectedDistrict);
      
    } catch (error) {
      console.error('Error updating location:', error);
      alert(`Error updating location: ${error.message}`);
    } finally {
      setProcessingLocation(false);
    }
  };

  const handleDeleteLocation = async (locationKey, locationName) => {
    console.log('Attempting to delete location:', locationKey, locationName);

    const isConfirmed = window.confirm(
      `Are you sure you want to permanently delete the location "${locationName}" from ${selectedDistrict}?\n\nThis action cannot be undone.`
    );

    if (!isConfirmed) {
      console.log('Location deletion cancelled by user.');
      return;
    }

    setDeletingLocationKey(locationKey);

    try {
      const districtDocRef = doc(db, 'Locations', selectedDistrict);
      const districtDoc = await getDoc(districtDocRef);
      
      if (!districtDoc.exists()) {
        throw new Error('District document not found');
      }

      const currentData = districtDoc.data();
      
      // Remove the location field
      const updateData = { ...currentData };
      delete updateData[locationKey];

      await updateDoc(districtDocRef, updateData);

      console.log('Successfully deleted location from Firestore:', locationKey);
      alert(`Location "${locationName}" has been deleted successfully from ${selectedDistrict}.`);

      // Refresh the locations for current district
      await fetchLocationsForDistrict(selectedDistrict);

    } catch (error) {
      console.error('Error deleting location:', error);
      alert(`Failed to delete location. Error: ${error.message}`);
    } finally {
      setDeletingLocationKey(null);
    }
  };

  const handleClose = () => {
    // Reset all states when closing
    setEditingLocationKey(null);
    setNewLocationName('');
    setEditLocationName('');
    setSelectedDistrict('');
    setSelectedDistrictData(null);
    setActiveTab('view');
    setSearchTerm('');
    onClose();
  };

  if (!isOpen) return null;

  const currentLocations = getLocationsFromDistrictData(selectedDistrictData);
  
  // Filter locations based on search term
  const filteredLocations = currentLocations.filter(location =>
    location.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>

      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '12px',
          width: '95vw',
          maxWidth: '1200px',
          height: '95vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)'
        }}>
          {/* Modal Header */}
          <div style={{
            padding: '24px 32px',
            borderBottom: '2px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#f8fafc'
          }}>
            <h2 style={{ 
              margin: 0, 
              fontSize: '24px', 
              fontWeight: '700',
              color: '#1f2937',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}>
              Location Management
            </h2>
            <button
              onClick={handleClose}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '28px',
                cursor: 'pointer',
                color: '#6b7280',
                padding: '8px',
                borderRadius: '6px',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#f3f4f6'}
              onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
            >
              ×
            </button>
          </div>

          {/* Tabs */}
          <div style={{
            display: 'flex',
            borderBottom: '2px solid #e5e7eb',
            backgroundColor: '#f8fafc'
          }}>
            <button
              onClick={() => setActiveTab('view')}
              style={{
                flex: 1,
                padding: '16px 24px',
                border: 'none',
                backgroundColor: activeTab === 'view' ? '#fff' : 'transparent',
                color: activeTab === 'view' ? '#1f2937' : '#6b7280',
                cursor: 'pointer',
                fontWeight: activeTab === 'view' ? '600' : '500',
                fontSize: '16px',
                borderBottom: activeTab === 'view' ? '3px solid #3b82f6' : '3px solid transparent',
                transition: 'all 0.2s'
              }}
            >
              View Locations
            </button>
            <button
              onClick={() => setActiveTab('add')}
              style={{
                flex: 1,
                padding: '16px 24px',
                border: 'none',
                backgroundColor: activeTab === 'add' ? '#fff' : 'transparent',
                color: activeTab === 'add' ? '#1f2937' : '#6b7280',
                cursor: 'pointer',
                fontWeight: activeTab === 'add' ? '600' : '500',
                fontSize: '16px',
                borderBottom: activeTab === 'add' ? '3px solid #3b82f6' : '3px solid transparent',
                transition: 'all 0.2s'
              }}
            >
              Add Location
            </button>
          </div>

          {/* District Selection & Search Bar - Combined Horizontal Layout */}
          <div style={{
            padding: '24px 32px',
            borderBottom: '2px solid #e5e7eb',
            backgroundColor: '#f8fafc'
          }}>
            <div style={{
              display: 'flex',
              gap: '20px',
              alignItems: 'flex-end'
            }}>
              {/* District Selection */}
              <div style={{ flex: 1, minWidth: '300px' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontWeight: '600',
                  color: '#374151',
                  fontSize: '14px'
                }}>
                  Select District
                </label>
                {loadingDistricts ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px 16px',
                    color: '#6b7280',
                    backgroundColor: '#fff',
                    borderRadius: '8px',
                    border: '2px solid #d1d5db',
                    height: '52px'
                  }}>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid #e5e7eb',
                      borderTop: '2px solid #3b82f6',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }}></div>
                    <span style={{ fontSize: '14px' }}>Loading districts...</span>
                  </div>
                ) : (
                  <select
                    value={selectedDistrict}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: '2px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '16px',
                      outline: 'none',
                      backgroundColor: 'white',
                      cursor: 'pointer',
                      transition: 'border-color 0.2s',
                      height: '52px'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                  >
                    <option value="">Choose a District...</option>
                    {districts.map(district => (
                      <option key={district.id} value={district.id}>
                        {district.id} ({getLocationsFromDistrictData(district).length} locations)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Search Bar - Only show in view tab when district is selected */}
              {activeTab === 'view' && selectedDistrict && (
                <div style={{ flex: 1, minWidth: '280px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600',
                    color: '#374151',
                    fontSize: '14px'
                  }}>
                    Search Locations
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      placeholder="Search locations..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '14px 16px 14px 44px',
                        border: '2px solid #d1d5db',
                        borderRadius: '8px',
                        fontSize: '16px',
                        outline: 'none',
                        transition: 'border-color 0.2s',
                        height: '52px',
                        boxSizing: 'border-box'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                      onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          fontSize: '16px',
                          color: '#6b7280',
                          cursor: 'pointer',
                          padding: '4px',
                          borderRadius: '4px'
                        }}
                        title="Clear search"
                      >
                        ❌
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Modal Content - Enhanced scrolling area */}
          <div style={{ 
            padding: '32px', 
            flex: 1, 
            overflow: 'auto',
            minHeight: 0 // This ensures flex child can shrink
          }}>
            {activeTab === 'view' && (
              <div>
                {!selectedDistrict ? (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '80px 20px', 
                    color: '#6b7280' 
                  }}>
                    <div style={{ fontSize: '64px', marginBottom: '20px' }}>🏛️</div>
                    <p style={{ fontSize: '20px', margin: '0 0 12px 0', fontWeight: '500' }}>
                      Select a District
                    </p>
                    <p style={{ fontSize: '16px', margin: 0 }}>
                      Choose a district from the dropdown above to view its locations
                    </p>
                  </div>
                ) : loadingLocations ? (
                  <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      border: '4px solid #e5e7eb',
                      borderTop: '4px solid #3b82f6',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite',
                      margin: '0 auto 24px'
                    }}></div>
                    <p style={{ color: '#6b7280', fontSize: '18px', margin: 0, fontWeight: '500' }}>
                      Loading locations...
                    </p>
                  </div>
                ) : filteredLocations.length === 0 ? (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '80px 20px', 
                    color: '#6b7280' 
                  }}>
                    <div style={{ fontSize: '64px', marginBottom: '20px' }}>
                      {searchTerm ? '' : ''}
                    </div>
                    <p style={{ fontSize: '20px', margin: '0 0 16px 0', fontWeight: '500' }}>
                      {searchTerm ? 'No locations found' : `No locations in ${selectedDistrict}`}
                    </p>
                    <p style={{ fontSize: '16px', margin: '0 0 24px 0' }}>
                      {searchTerm 
                        ? 'Try adjusting your search terms' 
                        : 'This district doesn\'t have any locations yet'
                      }
                    </p>
                    {!searchTerm && (
                      <button
                        onClick={() => setActiveTab('add')}
                        style={{
                          backgroundColor: '#3b82f6',
                          color: 'white',
                          border: 'none',
                          padding: '12px 24px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '16px',
                          fontWeight: '500',
                          transition: 'background-color 0.2s'
                        }}
                        onMouseEnter={(e) => e.target.style.backgroundColor = '#2563eb'}
                        onMouseLeave={(e) => e.target.style.backgroundColor = '#3b82f6'}
                      >
                        Add First Location
                      </button>
                    )}
                  </div>
                ) : (
                  <div>
                    {/* Results header */}
                    <div style={{
                      marginBottom: '24px',
                      padding: '16px 20px',
                      backgroundColor: '#f0f9ff',
                      borderRadius: '8px',
                      border: '1px solid #bae6fd'
                    }}>
                      <h3 style={{
                        margin: '0 0 8px 0',
                        fontSize: '18px',
                        fontWeight: '600',
                        color: '#0c4a6e'
                      }}>
                        {searchTerm ? 'Search Results' : `Locations in ${selectedDistrict}`}
                      </h3>
                      <p style={{
                        margin: 0,
                        fontSize: '14px',
                        color: '#075985'
                      }}>
                        Showing {filteredLocations.length} of {currentLocations.length} locations
                        {searchTerm && ` matching "${searchTerm}"`}
                      </p>
                    </div>

                    {/* Location grid */}
                    <div style={{ 
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                      gap: '16px'
                    }}>
                      {filteredLocations.map(location => (
                        <div
                          key={location.key}
                          style={{
                            border: '2px solid #e5e7eb',
                            borderRadius: '12px',
                            padding: '20px',
                            backgroundColor: editingLocationKey === location.key ? '#f0f9ff' : 'white',
                            transition: 'all 0.2s',
                            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)'
                          }}
                        >
                          {editingLocationKey === location.key ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                              <div>
                                <label style={{
                                  display: 'block',
                                  marginBottom: '8px',
                                  fontSize: '14px',
                                  fontWeight: '500',
                                  color: '#374151'
                                }}>
                                  Edit Location Name
                                </label>
                                <input
                                  type="text"
                                  value={editLocationName}
                                  onChange={(e) => setEditLocationName(e.target.value)}
                                  style={{
                                    width: '100%',
                                    padding: '12px 16px',
                                    border: '2px solid #d1d5db',
                                    borderRadius: '8px',
                                    fontSize: '16px',
                                    outline: 'none'
                                  }}
                                  placeholder="Location name"
                                  autoFocus
                                />
                              </div>
                              <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                  onClick={() => saveEditLocation(location.key)}
                                  disabled={processingLocation}
                                  style={{
                                    backgroundColor: '#10b981',
                                    color: 'white',
                                    border: 'none',
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    cursor: processingLocation ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    opacity: processingLocation ? 0.6 : 1,
                                    flex: 1
                                  }}
                                >
                                  {processingLocation ? 'Saving...' : '✅ Save'}
                                </button>
                                <button
                                  onClick={cancelEditLocation}
                                  disabled={processingLocation}
                                  style={{
                                    backgroundColor: '#6b7280',
                                    color: 'white',
                                    border: 'none',
                                    padding: '10px 20px',
                                    borderRadius: '8px',
                                    cursor: processingLocation ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    opacity: processingLocation ? 0.6 : 1,
                                    flex: 1
                                  }}
                                >
                                  ❌ Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div style={{ marginBottom: '16px' }}>
                                <h4 style={{ 
                                  margin: '0 0 8px 0', 
                                  fontSize: '18px',
                                  fontWeight: '600',
                                  color: '#1f2937'
                                }}>
                                  {location.name}
                                </h4>
                                <div style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '4px'
                                }}>
                                  <p style={{ 
                                    margin: 0, 
                                    fontSize: '13px', 
                                    color: '#6b7280',
                                    backgroundColor: '#f3f4f6',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    display: 'inline-block'
                                  }}>
                                    Field ID: {location.key}
                                  </p>
                                  <p style={{ 
                                    margin: 0, 
                                    fontSize: '13px', 
                                    color: '#6b7280',
                                    backgroundColor: '#f3f4f6',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    display: 'inline-block'
                                  }}>
                                    District: {selectedDistrict}
                                  </p>
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                  onClick={() => startEditLocation(location.key, location.name)}
                                  disabled={processingLocation || editingLocationKey !== null}
                                  style={{
                                    backgroundColor: '#3b82f6',
                                    color: 'white',
                                    border: 'none',
                                    padding: '8px 16px',
                                    borderRadius: '6px',
                                    cursor: (processingLocation || editingLocationKey !== null) ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    opacity: (processingLocation || editingLocationKey !== null) ? 0.6 : 1,
                                    flex: 1
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteLocation(location.key, location.name)}
                                  disabled={processingLocation || deletingLocationKey === location.key || editingLocationKey !== null}
                                  style={{
                                    backgroundColor: '#ef4444',
                                    color: 'white',
                                    border: 'none',
                                    padding: '8px 16px',
                                    borderRadius: '6px',
                                    cursor: (processingLocation || deletingLocationKey === location.key || editingLocationKey !== null) ? 'not-allowed' : 'pointer',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    opacity: (processingLocation || deletingLocationKey === location.key || editingLocationKey !== null) ? 0.6 : 1,
                                    flex: 1
                                  }}
                                >
                                  {deletingLocationKey === location.key ? 'Deleting...' : 'Delete'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'add' && (
              <div>
                {!selectedDistrict ? (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '80px 20px', 
                    color: '#6b7280' 
                  }}>
                    <div style={{ fontSize: '64px', marginBottom: '20px' }}>🏛️</div>
                    <p style={{ fontSize: '20px', margin: '0 0 12px 0', fontWeight: '500' }}>
                      Select a District First
                    </p>
                    <p style={{ fontSize: '16px', margin: 0 }}>
                      Choose a district from the dropdown above to add a location
                    </p>
                  </div>
                ) : (
                  <div style={{ 
                    maxWidth: '800px', 
                    margin: '0 auto',
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '32px' 
                  }}>
                    {/* Add Location Form */}
                    <div style={{
                      backgroundColor: '#f8fafc',
                      padding: '32px',
                      borderRadius: '12px',
                      border: '2px solid #e2e8f0'
                    }}>
                      <h3 style={{
                        margin: '0 0 24px 0',
                        fontSize: '20px',
                        fontWeight: '600',
                        color: '#1f2937',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        Add New Location to {selectedDistrict}
                      </h3>
                      
                      <div>
                        <label style={{
                          display: 'block',
                          marginBottom: '12px',
                          fontWeight: '600',
                          color: '#374151',
                          fontSize: '16px'
                        }}>
                          Location Name
                        </label>
                        <input
                          type="text"
                          value={newLocationName}
                          onChange={(e) => setNewLocationName(e.target.value)}
                          placeholder="Enter location name..."
                          style={{
                            width: '100%',
                            padding: '16px 20px',
                            border: '2px solid #d1d5db',
                            borderRadius: '8px',
                            fontSize: '16px',
                            outline: 'none',
                            transition: 'border-color 0.2s'
                          }}
                          onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                          onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter' && newLocationName.trim()) {
                              handleAddLocation();
                            }
                          }}
                        />
                      </div>

                      <button
                        onClick={handleAddLocation}
                        disabled={processingLocation || !newLocationName.trim()}
                        style={{
                          backgroundColor: (!newLocationName.trim() || processingLocation) ? '#d1d5db' : '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '16px 32px',
                          borderRadius: '8px',
                          cursor: (processingLocation || !newLocationName.trim()) ? 'not-allowed' : 'pointer',
                          fontSize: '16px',
                          fontWeight: '600',
                          marginTop: '20px',
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          transition: 'background-color 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          if (!processingLocation && newLocationName.trim()) {
                            e.target.style.backgroundColor = '#059669';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!processingLocation && newLocationName.trim()) {
                            e.target.style.backgroundColor = '#10b981';
                          }
                        }}
                      >
                        {processingLocation ? (
                          <>
                            <div style={{
                              width: '16px',
                              height: '16px',
                              border: '2px solid #ffffff',
                              borderTop: '2px solid transparent',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite'
                            }}></div>
                            Adding Location...
                          </>
                        ) : (
                          <>
                            Add Location
                          </>
                        )}
                      </button>
                    </div>

                    {/* Current Locations Preview */}
                    {currentLocations.length > 0 && (
                      <div style={{
                        border: '2px solid #e5e7eb',
                        borderRadius: '12px',
                        padding: '24px',
                        backgroundColor: '#ffffff'
                      }}>
                        <h4 style={{
                          margin: '0 0 20px 0',
                          fontSize: '18px',
                          fontWeight: '600',
                          color: '#374151',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}>
                          📋 Current Locations in {selectedDistrict} ({currentLocations.length})
                        </h4>
                        <div style={{
                          maxHeight: '300px',
                          overflowY: 'auto',
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                          gap: '12px'
                        }}>
                          {currentLocations.map((location, index) => (
                            <div key={location.key} style={{
                              padding: '12px 16px',
                              backgroundColor: '#f8fafc',
                              borderRadius: '8px',
                              fontSize: '14px',
                              color: '#374151',
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}>
                              <span style={{
                                backgroundColor: '#3b82f6',
                                color: 'white',
                                borderRadius: '50%',
                                width: '24px',
                                height: '24px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '12px',
                                fontWeight: '600',
                                flexShrink: 0
                              }}>
                                {index + 1}
                              </span>
                              <span style={{ flex: 1 }}>{location.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Success after adding */}
                    {currentLocations.length === 0 && (
                      <div style={{
                        textAlign: 'center',
                        padding: '40px 20px',
                        backgroundColor: '#fef7cd',
                        border: '2px solid #f59e0b',
                        borderRadius: '12px'
                      }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏗️</div>
                        <p style={{
                          fontSize: '16px',
                          color: '#92400e',
                          margin: 0,
                          fontWeight: '500'
                        }}>
                          This district is ready for its first location!
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default LocationManagement;