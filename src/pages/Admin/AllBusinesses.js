// pages/AllBusinesses.js 
import React, { useState, useEffect, useCallback } from 'react';
import { collection, getDocs, orderBy, query, doc, deleteDoc, updateDoc, limit } from 'firebase/firestore';
import { db } from '../../configs/FirebaseConfigs';
import { colors } from '../../utils/colors';
import BusinessCard from '../../components/BusinessCard';
import AlertNotification from '../../components/AlertNotification';

const AllBusinesses = () => {
  const [allBusinesses, setAllBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'detailed'
  const [deletingBusinessId, setDeletingBusinessId] = useState(null);
  
  // Edit Modal State
  const [editingBusiness, setEditingBusiness] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Alert state
  const [alert, setAlert] = useState({
    isVisible: false,
    type: 'success',
    title: '',
    message: '',
    duration: 5000
  });

  // Alert functions
  const showAlert = (type, title, message, duration = 5000) => {
    setAlert({
      isVisible: true,
      type,
      title,
      message,
      duration
    });
  };

  const closeAlert = () => {
    setAlert(prev => ({ ...prev, isVisible: false }));
  };

  useEffect(() => {
    fetchAllBusinesses();
  }, []);

  const fetchAllBusinesses = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Starting to fetch all businesses...');
      console.log('Firebase db:', db);

      const businessCollection = collection(db, 'BusinessList');
      console.log('Business collection created');

      // Get all businesses without any limits or complex queries first
      let businessSnapshot;
      try {
        console.log('Attempting to get all documents without orderBy...');
        businessSnapshot = await getDocs(businessCollection);
        console.log('Successfully fetched documents without orderBy');
      } catch (simpleQueryError) {
        console.error('Simple query failed:', simpleQueryError);
        throw simpleQueryError;
      }
      
      console.log('Documents found:', businessSnapshot.docs.length);
      console.log('Document IDs:', businessSnapshot.docs.map(doc => doc.id));

      if (businessSnapshot.empty) {
        console.warn('No documents found in BusinessList collection');
        setAllBusinesses([]);
        setCategories([]);
        setDistricts([]);
        return;
      }

      const businesses = businessSnapshot.docs.map(doc => {
        const data = doc.data();
        console.log('Business data for doc', doc.id, ':', data);
        return {
          id: doc.id,
          ...data
        };
      });

      console.log('Total businesses processed:', businesses.length);

      // Sort manually by creation date, approved date, or alphabetically
      businesses.sort((a, b) => {
        // First try to sort by approvedAt if exists
        if (a.approvedAt && b.approvedAt) {
          const dateA = a.approvedAt?.toDate?.() || new Date(0);
          const dateB = b.approvedAt?.toDate?.() || new Date(0);
          return dateB - dateA;
        }
        // Then try createdAt
        if (a.createdAt && b.createdAt) {
          const dateA = a.createdAt?.toDate?.() || new Date(0);
          const dateB = b.createdAt?.toDate?.() || new Date(0);
          return dateB - dateA;
        }
        // Fallback to alphabetical by name
        return (a.name || '').localeCompare(b.name || '');
      });

      setAllBusinesses(businesses);
      
      // Extract unique categories and districts for filters
      const uniqueCategories = [...new Set(businesses.map(b => b.category).filter(Boolean))];
      const uniqueDistricts = [...new Set(businesses.map(b => b.district).filter(Boolean))];
      
      setCategories(uniqueCategories.sort());
      setDistricts(uniqueDistricts.sort());
      
      console.log('Successfully loaded', businesses.length, 'businesses');
      console.log('Categories found:', uniqueCategories);
      console.log('Districts found:', uniqueDistricts);
      
    } catch (error) {
      console.error('Error fetching all businesses:', error);
      console.error('Error details:', {
        code: error.code,
        message: error.message,
        stack: error.stack
      });
      
      setError({
        message: error.message,
        code: error.code,
        details: error.toString()
      });
      
      showAlert('error', 'Loading Error', 'Error loading businesses. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  // Add a debug function to test connection
  const testFirebaseConnection = async () => {
    try {
      console.log('Testing Firebase connection...');
      const businessCollection = collection(db, 'BusinessList');
      
      // Try to get just one document to test connection
      const testQuery = query(businessCollection, limit(1));
      const testSnapshot = await getDocs(testQuery);
      
      console.log('Test connection successful');
      console.log('Test snapshot empty:', testSnapshot.empty);
      console.log('Test snapshot size:', testSnapshot.size);
      
      if (!testSnapshot.empty) {
        const testDoc = testSnapshot.docs[0];
        console.log('Test document ID:', testDoc.id);
        console.log('Test document data:', testDoc.data());
      }
      
      // Now try to get all documents
      const allSnapshot = await getDocs(businessCollection);
      console.log('All documents count:', allSnapshot.size);
      
    } catch (error) {
      console.error('Firebase connection test failed:', error);
    }
  };

  const handleDeleteBusiness = async (business) => {
    // Confirm deletion
    const confirmDeletion = window.confirm(
      `Are you sure you want to permanently delete "${business.name}"?\n\n` +
      `⚠️ WARNING: This action cannot be undone!\n` +
      `The business will be permanently removed from the system.`
    );

    if (!confirmDeletion) return;

    // Double confirmation for safety
    const doubleConfirm = window.confirm(
      `FINAL CONFIRMATION:\n\n` +
      `You are about to permanently delete "${business.name}".\n` +
      `This action is irreversible and the data cannot be recovered.\n\n` +
      `Click OK to proceed with permanent deletion.`
    );

    if (!doubleConfirm) return;

    try {
      setDeletingBusinessId(business.id);
      console.log('Starting permanent business deletion for:', business.id);

      // Delete directly from BusinessList collection - no backup storage
      const businessDocRef = doc(db, 'BusinessList', business.id);
      await deleteDoc(businessDocRef);
      console.log('Successfully permanently deleted from BusinessList:', business.id);

      // Update local state
      setAllBusinesses(prevBusinesses => 
        prevBusinesses.filter(b => b.id !== business.id)
      );

      // Show success message
      showAlert('success', 'Business Deleted', `Business "${business.name}" has been permanently deleted from the system.`);

    } catch (error) {
      console.error('Error deleting business:', error);
      showAlert('error', 'Delete Failed', `Error deleting business: ${error.message}. Please try again or contact support if the problem persists.`);
    } finally {
      setDeletingBusinessId(null);
    }
  };

  // Edit Modal Functions
  const handleEditBusiness = (business) => {
    setEditingBusiness(business);
    setEditFormData({
      name: business.name || '',
      category: business.category || '',
      district: business.district || '',
      location: business.location || '',
      address: business.address || '',
      contact: business.contact || '',
      email: business.email || '',
      whatsapp: business.whatsapp || '',
      website: business.website || '',
      facebook: business.facebook || '',
      about: business.about || '',
      imageUrl: business.imageUrl || '',
      locationUrl: business.locationUrl || '',
      status: business.status || 'pending',
      alwaysOpen: business.alwaysOpen || false,
      operatingTimes: business.operatingTimes || {
        monday: { isOpen: false, openTime: '', closeTime: '' },
        tuesday: { isOpen: false, openTime: '', closeTime: '' },
        wednesday: { isOpen: false, openTime: '', closeTime: '' },
        thursday: { isOpen: false, openTime: '', closeTime: '' },
        friday: { isOpen: false, openTime: '', closeTime: '' },
        saturday: { isOpen: false, openTime: '', closeTime: '' },
        sunday: { isOpen: false, openTime: '', closeTime: '' }
      }
    });
  };

// Fixed handleSaveEdit function for AllBusinesses.js
const handleSaveEdit = async () => {
  try {
    setSavingEdit(true);
    
    const businessDocRef = doc(db, 'BusinessList', editingBusiness.id);
    
    // Prepare update data - filter out undefined values
    const updateData = {
      ...editFormData,
      updatedAt: new Date(),
      // Keep original creation data - only include if they exist
      ...(editingBusiness.createdAt && { createdAt: editingBusiness.createdAt }),
      ...(editingBusiness.business_ID && { business_ID: editingBusiness.business_ID }),
      ...(editingBusiness.originalTempID && { originalTempID: editingBusiness.originalTempID })
    };

    // Remove any undefined values from updateData
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    console.log('Updating business with data:', updateData);

    await updateDoc(businessDocRef, updateData);

    // Update local state
    setAllBusinesses(prevBusinesses => 
      prevBusinesses.map(b => 
        b.id === editingBusiness.id 
          ? { ...b, ...updateData }
          : b
      )
    );

    showAlert('success', 'Business Updated', `Business "${editFormData.name}" has been successfully updated.`);
    setEditingBusiness(null);
    setEditFormData({});

  } catch (error) {
    console.error('Error updating business:', error);
    showAlert('error', 'Update Failed', `Error updating business: ${error.message}`);
  } finally {
    setSavingEdit(false);
  }
};

  const handleEditFormChange = (field, value) => {
    setEditFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleOperatingHoursChange = (day, field, value) => {
    setEditFormData(prev => ({
      ...prev,
      operatingTimes: {
        ...prev.operatingTimes,
        [day]: {
          ...prev.operatingTimes[day],
          [field]: value
        }
      }
    }));
  };

  // Filter businesses based on search and filter criteria
  const filteredBusinesses = allBusinesses.filter(business => {
    const matchesSearch = !searchTerm || 
      (business.name && business.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (business.business_ID && business.business_ID.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (business.category && business.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (business.district && business.district.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (business.originalTempID && business.originalTempID.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesCategory = !filterCategory || business.category === filterCategory;
    const matchesDistrict = !filterDistrict || business.district === filterDistrict;
    const matchesStatus = !filterStatus || business.status === filterStatus;
    
    return matchesSearch && matchesCategory && matchesDistrict && matchesStatus;
  });

  if (loading) {
    return (
      <>
        <AlertNotification
          isVisible={alert.isVisible}
          onClose={closeAlert}
          type={alert.type}
          title={alert.title}
          message={alert.message}
          duration={alert.duration}
          position="top-center"
        />
        <main style={{
          flex: 1,
          padding: '3rem',
          backgroundColor: colors.lightGray,
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ color: colors.darkNavy }}>Loading all businesses...</h2>
            <p style={{ color: colors.mediumGray, marginTop: '1rem' }}>
              Please wait while we fetch the data from Firebase...
            </p>
            <button
              onClick={testFirebaseConnection}
              style={{
                backgroundColor: colors.mediumBlue,
                color: 'white',
                border: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '5px',
                cursor: 'pointer',
                marginTop: '1rem'
              }}
            >
              Test Connection (Check Console)
            </button>
          </div>
        </main>
      </>
    );
  }

  // Show error state
  if (error) {
    return (
      <>
        <AlertNotification
          isVisible={alert.isVisible}
          onClose={closeAlert}
          type={alert.type}
          title={alert.title}
          message={alert.message}
          duration={alert.duration}
          position="top-center"
        />
        <main style={{
          flex: 1,
          padding: '3rem',
          backgroundColor: colors.lightGray,
          minHeight: '60vh'
        }}>
          <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
            <div style={{
              backgroundColor: 'white',
              padding: '3rem',
              borderRadius: '15px',
              boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
              border: '2px solid #dc3545'
            }}>
              <h1 style={{ color: '#dc3545', marginBottom: '1rem' }}>
                Error Loading All Businesses
              </h1>
              <p style={{ color: colors.mediumGray, marginBottom: '1.5rem', fontSize: '1.1rem' }}>
                We encountered an issue while trying to load all businesses.
              </p>
              
              <div style={{
                backgroundColor: '#f8f9fa',
                padding: '1.5rem',
                borderRadius: '8px',
                marginBottom: '2rem',
                textAlign: 'left'
              }}>
                <h3 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>Error Details:</h3>
                <p style={{ color: colors.mediumGray, marginBottom: '0.5rem' }}>
                  <strong>Code:</strong> {error.code || 'Unknown'}
                </p>
                <p style={{ color: colors.mediumGray, marginBottom: '0.5rem' }}>
                  <strong>Message:</strong> {error.message || 'Unknown error'}
                </p>
                <details style={{ marginTop: '1rem' }}>
                  <summary style={{ cursor: 'pointer', color: colors.mediumBlue }}>
                    Show Full Error Details
                  </summary>
                  <pre style={{ 
                    marginTop: '1rem', 
                    padding: '1rem', 
                    backgroundColor: '#e9ecef',
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    overflow: 'auto'
                  }}>
                    {error.details}
                  </pre>
                </details>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  onClick={fetchAllBusinesses}
                  style={{
                    backgroundColor: colors.mediumBlue,
                    color: 'white',
                    border: 'none',
                    padding: '1rem 2rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '1.1rem',
                    fontWeight: '500'
                  }}
                >
                  Try Again
                </button>
                <button
                  onClick={testFirebaseConnection}
                  style={{
                    backgroundColor: colors.mediumGray,
                    color: 'white',
                    border: 'none',
                    padding: '1rem 2rem',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '1.1rem',
                    fontWeight: '500'
                  }}
                >
                  Test Connection
                </button>
              </div>
            </div>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      {/* Alert Notification */}
      <AlertNotification
        isVisible={alert.isVisible}
        onClose={closeAlert}
        type={alert.type}
        title={alert.title}
        message={alert.message}
        duration={alert.duration}
        position="top-center"
      />

      {/* Edit Modal */}
      {editingBusiness && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '15px',
            padding: '2rem',
            maxWidth: '800px',
            maxHeight: '90vh',
            width: '100%',
            overflowY: 'auto',
            position: 'relative'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '2rem',
              paddingBottom: '1rem',
              borderBottom: '2px solid #f0f0f0'
            }}>
              <h2 style={{ color: colors.darkNavy, margin: 0 }}>
                Edit Business: {editingBusiness.name}
              </h2>
              <button
                onClick={() => setEditingBusiness(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: colors.mediumGray,
                  padding: '0.5rem'
                }}
              >
                ✕
              </button>
            </div>

            {/* Edit Form */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem'
            }}>
              {/* Basic Information */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Business Name *
                </label>
                <input
                  type="text"
                  value={editFormData.name}
                  onChange={(e) => handleEditFormChange('name', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Category
                </label>
                <select
                  value={editFormData.category}
                  onChange={(e) => handleEditFormChange('category', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">Select Category</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  District
                </label>
                <select
                  value={editFormData.district}
                  onChange={(e) => handleEditFormChange('district', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">Select District</option>
                  {districts.map(dist => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Status
                </label>
                <select
                  value={editFormData.status}
                  onChange={(e) => handleEditFormChange('status', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Location
                </label>
                <input
                  type="text"
                  value={editFormData.location}
                  onChange={(e) => handleEditFormChange('location', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Contact
                </label>
                <input
                  type="text"
                  value={editFormData.contact}
                  onChange={(e) => handleEditFormChange('contact', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Email
                </label>
                <input
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => handleEditFormChange('email', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  WhatsApp
                </label>
                <input
                  type="text"
                  value={editFormData.whatsapp}
                  onChange={(e) => handleEditFormChange('whatsapp', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Website
                </label>
                <input
                  type="text"
                  value={editFormData.website}
                  onChange={(e) => handleEditFormChange('website', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Facebook
                </label>
                <input
                  type="text"
                  value={editFormData.facebook}
                  onChange={(e) => handleEditFormChange('facebook', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Image URL
                </label>
                <input
                  type="text"
                  value={editFormData.imageUrl}
                  onChange={(e) => handleEditFormChange('imageUrl', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                  Location URL
                </label>
                <input
                  type="text"
                  value={editFormData.locationUrl}
                  onChange={(e) => handleEditFormChange('locationUrl', e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>
            </div>

            {/* Address */}
            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                Address
              </label>
              <textarea
                value={editFormData.address}
                onChange={(e) => handleEditFormChange('address', e.target.value)}
                rows={3}
                style={{
                  width: '100%',
                  padding: '0.7rem',
                  border: `1px solid ${colors.lightBlue}`,
                  borderRadius: '6px',
                  fontSize: '1rem',
                  resize: 'vertical'
                }}
              />
            </div>

            {/* About */}
            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', color: colors.darkNavy }}>
                About
              </label>
              <textarea
                value={editFormData.about}
                onChange={(e) => handleEditFormChange('about', e.target.value)}
                rows={4}
                style={{
                  width: '100%',
                  padding: '0.7rem',
                  border: `1px solid ${colors.lightBlue}`,
                  borderRadius: '6px',
                  fontSize: '1rem',
                  resize: 'vertical'
                }}
              />
            </div>

            {/* Operating Hours */}
            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '1rem', fontWeight: 'bold', color: colors.darkNavy }}>
                Operating Hours
              </label>
              
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    checked={editFormData.alwaysOpen}
                    onChange={(e) => handleEditFormChange('alwaysOpen', e.target.checked)}
                  />
                  <span>Always Open (24/7)</span>
                </label>
              </div>

              {!editFormData.alwaysOpen && (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {Object.entries(editFormData.operatingTimes || {}).map(([day, hours]) => (
                    <div key={day} style={{
                      display: 'grid',
                      gridTemplateColumns: '100px 100px 1fr 1fr',
                      gap: '1rem',
                      alignItems: 'center',
                      padding: '0.5rem',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '6px'
                    }}>
                      <div style={{ fontWeight: 'bold', textTransform: 'capitalize' }}>
                        {day}:
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="checkbox"
                          checked={hours?.isOpen || false}
                          onChange={(e) => handleOperatingHoursChange(day, 'isOpen', e.target.checked)}
                        />
                        <span>Open</span>
                      </label>
                      <input
                        type="time"
                        value={hours?.openTime || ''}
                        onChange={(e) => handleOperatingHoursChange(day, 'openTime', e.target.value)}
                        disabled={!hours?.isOpen}
                        style={{
                          padding: '0.5rem',
                          border: `1px solid ${colors.lightBlue}`,
                          borderRadius: '4px',
                          opacity: hours?.isOpen ? 1 : 0.5
                        }}
                      />
                      <input
                        type="time"
                        value={hours?.closeTime || ''}
                        onChange={(e) => handleOperatingHoursChange(day, 'closeTime', e.target.value)}
                        disabled={!hours?.isOpen}
                        style={{
                          padding: '0.5rem',
                          border: `1px solid ${colors.lightBlue}`,
                          borderRadius: '4px',
                          opacity: hours?.isOpen ? 1 : 0.5
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div style={{
              display: 'flex',
              gap: '1rem',
              justifyContent: 'flex-end',
              paddingTop: '1rem',
              borderTop: '2px solid #f0f0f0'
            }}>
              <button
                onClick={() => setEditingBusiness(null)}
                disabled={savingEdit}
                style={{
                  backgroundColor: colors.mediumGray,
                  color: 'white',
                  border: 'none',
                  padding: '1rem 2rem',
                  borderRadius: '8px',
                  cursor: savingEdit ? 'not-allowed' : 'pointer',
                  fontWeight: '600',
                  opacity: savingEdit ? 0.6 : 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={savingEdit || !editFormData.name}
                style={{
                  backgroundColor: savingEdit ? colors.mediumGray : colors.mediumBlue,
                  color: 'white',
                  border: 'none',
                  padding: '1rem 2rem',
                  borderRadius: '8px',
                  cursor: (savingEdit || !editFormData.name) ? 'not-allowed' : 'pointer',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  opacity: (savingEdit || !editFormData.name) ? 0.6 : 1
                }}
              >
                {savingEdit ? (
                  <>
                    <div style={{
                      width: '16px',
                      height: '16px',
                      border: '2px solid white',
                      borderTop: '2px solid transparent',
                      borderRadius: '50%',
                      animation: 'spin 1s linear infinite'
                    }}></div>
                    Saving...
                  </>
                ) : (
                  'Save Changes'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @media (max-width: 768px) {
            .all-businesses-main {
              padding: 1.5rem !important;
            }
            .filters-grid {
              grid-template-columns: 1fr !important;
            }
            .stats-grid {
              grid-template-columns: repeat(2, 1fr) !important;
            }
          }
        `}
      </style>
      
      <main className="all-businesses-main" style={{
        flex: 1,
        padding: '3rem',
        backgroundColor: colors.lightGray,
        minHeight: '60vh',
        width: '100%'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{
              color: colors.darkNavy,
              marginBottom: '0.5rem',
              fontSize: '2rem',
              fontWeight: 'bold'
            }}>
              All Businesses - Complete Management
            </h1>
            <p style={{ 
              color: colors.mediumGray, 
              fontSize: '1.1rem',
              marginBottom: '1rem'
            }}>
              Comprehensive view of all businesses in the system with complete data visualization, editing, and permanent deletion functionality.
            </p>

            {/* Action Buttons Row */}
            <div style={{
              display: 'flex',
              gap: '1rem',
              flexWrap: 'wrap',
              alignItems: 'center',
              marginBottom: '1rem'
            }}>
              {/* View Mode Toggle */}
              <div>
                <button
                  onClick={() => setViewMode('card')}
                  style={{
                    backgroundColor: viewMode === 'card' ? colors.mediumBlue : 'white',
                    color: viewMode === 'card' ? 'white' : colors.mediumBlue,
                    border: `1px solid ${colors.mediumBlue}`,
                    padding: '0.5rem 1rem',
                    borderRadius: '5px 0 0 5px',
                    cursor: 'pointer',
                    fontSize: '0.9rem'
                  }}
                >
                  Card View
                </button>
                <button
                  onClick={() => setViewMode('detailed')}
                  style={{
                    backgroundColor: viewMode === 'detailed' ? colors.mediumBlue : 'white',
                    color: viewMode === 'detailed' ? 'white' : colors.mediumBlue,
                    border: `1px solid ${colors.mediumBlue}`,
                    borderLeft: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: '0 5px 5px 0',
                    cursor: 'pointer',
                    fontSize: '0.9rem'
                  }}
                >
                  Detailed View (All Fields)
                </button>
              </div>

              {/* Stats */}
              <div style={{
                backgroundColor: colors.mediumBlue,
                color: 'white',
                padding: '0.8rem 1.2rem',
                borderRadius: '8px',
                fontWeight: '500'
              }}>
                Showing: {filteredBusinesses.length} of {allBusinesses.length} businesses
              </div>
            </div>
          </div>

          {/* Search and Filters */}
          <div style={{
            backgroundColor: 'white',
            padding: '1.5rem',
            borderRadius: '10px',
            marginBottom: '2rem',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <div className="filters-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem'
            }}>
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: '500',
                  color: colors.darkNavy
                }}>
                  Search Businesses
                </label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, ID, category, district, temp ID..."
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                />
              </div>
              
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: '500',
                  color: colors.darkNavy
                }}>
                  Filter by Status
                </label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">All Status</option>
                  <option value="approved">Approved</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: '500',
                  color: colors.darkNavy
                }}>
                  Filter by Category
                </label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: '500',
                  color: colors.darkNavy
                }}>
                  Filter by District
                </label>
                <select
                  value={filterDistrict}
                  onChange={(e) => setFilterDistrict(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '6px',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">All Districts</option>
                  {districts.map(district => (
                    <option key={district} value={district}>{district}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Refresh Button */}
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <button
                onClick={fetchAllBusinesses}
                style={{
                  backgroundColor: colors.mediumBlue,
                  color: 'white',
                  border: 'none',
                  padding: '0.7rem 1.5rem',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: '500'
                }}
              >
                🔄 Refresh Data
              </button>
            </div>
          </div>

          {/* Results */}
          {filteredBusinesses.length === 0 ? (
            <div style={{
              backgroundColor: 'white',
              padding: '3rem',
              borderRadius: '10px',
              textAlign: 'center',
              color: colors.mediumGray,
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
            }}>
              <h3 style={{ marginBottom: '1rem', color: colors.darkNavy }}>
                {allBusinesses.length === 0 ? 'No Businesses Found' : 'No Results Found'}
              </h3>
              <p>
                {allBusinesses.length === 0 
                  ? 'There are no businesses in the system yet. Expected documents from Firebase.'
                  : 'Try adjusting your search or filter criteria.'
                }
              </p>
              {(searchTerm || filterCategory || filterDistrict || filterStatus) && (
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setFilterCategory('');
                    setFilterDistrict('');
                    setFilterStatus('');
                  }}
                  style={{
                    backgroundColor: colors.mediumBlue,
                    color: 'white',
                    border: 'none',
                    padding: '0.7rem 1.5rem',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    marginTop: '1rem'
                  }}
                >
                  Clear All Filters
                </button>
              )}
              {allBusinesses.length === 0 && (
                <div style={{ marginTop: '1rem' }}>
                  <button
                    onClick={testFirebaseConnection}
                    style={{
                      backgroundColor: colors.mediumGray,
                      color: 'white',
                      border: 'none',
                      padding: '0.7rem 1.5rem',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      marginRight: '1rem'
                    }}
                  >
                    Test Firebase Connection
                  </button>
                  <button
                    onClick={fetchAllBusinesses}
                    style={{
                      backgroundColor: colors.mediumBlue,
                      color: 'white',
                      border: 'none',
                      padding: '0.7rem 1.5rem',
                      borderRadius: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    Retry Fetch
                  </button>
                </div>
              )}
            </div>
          ) : (
            filteredBusinesses.map((business, index) => (
              <BusinessCard
                key={business.id}
                business={business}
                index={index}
                viewMode={viewMode}
                deletingBusinessId={deletingBusinessId}
                handleDeleteBusiness={handleDeleteBusiness}
                handleEditBusiness={handleEditBusiness}
              />
            ))
          )}
        </div>
      </main>
    </>
  );
};

export default AllBusinesses;