// pages/AddBusinessRequest.js
import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, query, orderBy, updateDoc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from './../../configs/FirebaseConfigs';
import { colors } from '../../utils/colors';
import ImageUpload, { uploadBusinessImages } from '../../components/ImageUpload';
import AlertNotification from '../../components/AlertNotification';

// Sri Lankan districts list
const DISTRICTS = [
  'Colombo','Gampaha','Kalutara','Kandy','Matale','Nuwara Eliya','Galle','Matara','Hambantota','Jaffna','Kilinochchi','Mannar',
  'Vavuniya','Mullaitivu','Trincomalee','Batticaloa','Ampara','Kurunegala','Puttalam','Anuradhapura','Polonnaruwa','Badulla',
  'Monaragala','Ratnapura','Kegalle'
];

const AddBusinessRequest = () => {
  const [temporaryBusinesses, setTemporaryBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState(new Set());
  const [adminImages, setAdminImages] = useState({}); // Store single admin image for each business
  const [editingBusiness, setEditingBusiness] = useState(null); // Track which business is being edited
  const [editData, setEditData] = useState({}); // Store edit form data
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [locationsLoading, setLocationsLoading] = useState(true);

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
    fetchTemporaryBusinesses();
    fetchCategories();
    fetchLocations();
  }, []);

  // Fetch categories from Firestore
  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const categoryCollection = collection(db, 'Category');
      const categorySnapshot = await getDocs(categoryCollection);
      const categoryList = categorySnapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name
      }));
      setCategories(categoryList);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Fetch locations from Firestore Locations collection
  const fetchLocations = async () => {
    try {
      setLocationsLoading(true);
      const locationsCollection = collection(db, 'Locations');
      const locationsSnapshot = await getDocs(locationsCollection);
      
      const allLocations = new Set();
      
      locationsSnapshot.docs.forEach(doc => {
        const data = doc.data();
        Object.keys(data).forEach(key => {
          if (key.startsWith('name') && data[key]) {
            allLocations.add(data[key]);
          }
        });
      });
      
      const locationList = Array.from(allLocations).sort();
      setLocations(locationList);
    } catch (error) {
      console.error('Error fetching locations:', error);
    } finally {
      setLocationsLoading(false);
    }
  };

  // Check if category is new
  const isNewCategory = (categoryName) => {
    return !categories.some(cat => cat.name.toLowerCase() === categoryName.toLowerCase());
  };

  // Check if location is new
  const isNewLocation = (locationName) => {
    return !locations.some(loc => loc.toLowerCase() === locationName.toLowerCase());
  };

  const fetchTemporaryBusinesses = async () => {
    try {
      setLoading(true);
      const tempCollection = collection(db, 'Temporary-AddBusiness-Requests');
      const tempSnapshot = await getDocs(tempCollection);
      
      const tempBusinesses = tempSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      setTemporaryBusinesses(tempBusinesses);
    } catch (error) {
      console.error('Error fetching temporary businesses:', error);
      showAlert('error', 'Loading Error', 'Error loading business requests. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  // Edit functions
  const startEditing = (business) => {
    setEditingBusiness(business.id);
    setEditData({
      name: business.name || '',
      address: business.address || '',
      about: business.about || '',
      contact: business.contact ? business.contact.replace('+94', '') : '',
      whatsapp: business.whatsapp ? business.whatsapp.replace('+94', '') : '',
      email: business.email || '',
      facebook: business.facebook || '',
      website: business.website || '',
      category: business.category || '',
      location: business.location || '',
      district: business.district || '',
      locationUrl: business.locationUrl || '',
      alwaysOpen: business.alwaysOpen || false,
      operatingTimes: business.operatingTimes || {
        sunday: { isOpen: false, openTime: '', closeTime: '' },
        monday: { isOpen: false, openTime: '', closeTime: '' },
        tuesday: { isOpen: false, openTime: '', closeTime: '' },
        wednesday: { isOpen: false, openTime: '', closeTime: '' },
        thursday: { isOpen: false, openTime: '', closeTime: '' },
        friday: { isOpen: false, openTime: '', closeTime: '' },
        saturday: { isOpen: false, openTime: '', closeTime: '' }
      }
    });
  };

  const cancelEditing = () => {
    setEditingBusiness(null);
    setEditData({});
  };

  const saveEdit = async (businessId) => {
    try {
      const docRef = doc(db, 'Temporary-AddBusiness-Requests', businessId);
      
      // Prepare update data
      const updateData = {
        name: editData.name?.trim() || '',
        address: editData.address?.trim() || '',
        about: editData.about?.trim() || '',
        contact: editData.contact ? `+94${editData.contact}` : '',
        whatsapp: editData.whatsapp ? `+94${editData.whatsapp}` : '',
        email: editData.email?.toLowerCase().trim() || '',
        facebook: editData.facebook?.trim() || '',
        website: editData.website?.trim() || '',
        category: editData.category || '',
        location: editData.location || '',
        district: editData.district || '',
        locationUrl: editData.locationUrl?.trim() || '',
        alwaysOpen: Boolean(editData.alwaysOpen),
        operatingTimes: editData.alwaysOpen ? null : editData.operatingTimes,
        lastUpdated: new Date().toISOString()
      };

      await updateDoc(docRef, updateData);
      
      showAlert('success', 'Updated Successfully', 'Business details have been updated.');
      
      setEditingBusiness(null);
      setEditData({});
      fetchTemporaryBusinesses();
      
    } catch (error) {
      console.error('Error updating business:', error);
      showAlert('error', 'Update Failed', 'Failed to update business details. Please try again.');
    }
  };

  const handleEditInputChange = (field, value) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEditDayToggle = (day) => {
    setEditData(prev => ({
      ...prev,
      operatingTimes: {
        ...prev.operatingTimes,
        [day]: {
          ...prev.operatingTimes[day],
          isOpen: !prev.operatingTimes[day].isOpen,
          openTime: !prev.operatingTimes[day].isOpen ? prev.operatingTimes[day].openTime : '',
          closeTime: !prev.operatingTimes[day].isOpen ? prev.operatingTimes[day].closeTime : ''
        }
      }
    }));
  };

  const handleEditTimeChange = (day, timeType, value) => {
    setEditData(prev => ({
      ...prev,
      operatingTimes: {
        ...prev.operatingTimes,
        [day]: {
          ...prev.operatingTimes[day],
          [timeType]: value
        }
      }
    }));
  };

  // Parse business ID to get the numeric part
  const parseBusinessId = (businessId) => {
    if (!businessId || typeof businessId !== 'string') return null;
    
    const match = businessId.match(/^BSN-(\d+)$/);
    if (!match) return null;
    
    return parseInt(match[1], 10);
  };

  // Generate next business ID in format BSN-XXXXXX
  const generateBusinessId = async () => {
    try {
      const businessCollection = collection(db, 'BusinessList');
      const q = query(businessCollection, orderBy('business_ID', 'desc'));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return 'BSN-000001';
      }
      
      const lastDoc = snapshot.docs[0];
      const lastId = lastDoc.data().business_ID;
      
      console.log('Last business ID:', lastId);
      
      const parsed = parseBusinessId(lastId);
      if (!parsed) {
        console.log('Could not parse last ID, starting fresh');
        return 'BSN-000001';
      }
      
      const nextNumber = parsed + 1;
      const paddedNumber = nextNumber.toString().padStart(6, '0');
      const newId = `BSN-${paddedNumber}`;
      console.log('Generated new ID:', newId);
      
      return newId;
      
    } catch (error) {
      console.error('Error generating business ID:', error);
      return 'BSN-000001';
    }
  };

  // Delete temporary images from Firebase Storage
  const deleteTemporaryImages = async (imageUrls) => {
    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0) {
      return;
    }

    console.log('Deleting temporary images:', imageUrls.length);
    
    for (const imageUrl of imageUrls) {
      try {
        // Extract storage path from URL
        const urlParts = imageUrl.split('/');
        const encodedPath = urlParts[urlParts.length - 1].split('?')[0];
        const decodedPath = decodeURIComponent(encodedPath);
        
        // Create reference to the file
        const imageRef = ref(storage, decodedPath);
        
        // Delete the file
        await deleteObject(imageRef);
        console.log('Deleted temporary image:', decodedPath);
      } catch (error) {
        console.error('Error deleting temporary image:', imageUrl, error);
        // Continue with other deletions even if one fails
      }
    }
  };

  const handleAddToPermanent = async (tempBusiness) => {
    if (processingIds.has(tempBusiness.id)) return;
    
    // Check if admin has uploaded the required image
    const adminImagesForBusiness = adminImages[tempBusiness.id];
    if (!adminImagesForBusiness || !Array.isArray(adminImagesForBusiness) || adminImagesForBusiness.length === 0) {
      showAlert('error', 'Image Required', 'Please upload the permanent business image before approving.');
      return;
    }

    const categoryIsNew = !categoriesLoading && isNewCategory(tempBusiness.category);
    const locationIsNew = !locationsLoading && isNewLocation(tempBusiness.location);
    
    if (categoryIsNew || locationIsNew) {
      const newFields = [];
      if (categoryIsNew) newFields.push('Category');
      if (locationIsNew) newFields.push('Location');
      
      showAlert('error', 'Update Required', 
        `Please update the following field(s) before approval: ${newFields.join(', ')}. New fields must be reviewed and updated first.`
      );
      return;
    }

    const adminImage = adminImagesForBusiness[0]; // Get the single admin image
    if (!adminImage.uploaded || !adminImage.downloadURL) {
      showAlert('error', 'Upload Incomplete', 'Please wait for the admin image to finish uploading.');
      return;
    }
    
    setProcessingIds(prev => new Set([...prev, tempBusiness.id]));
    
    try {
      // Generate new business ID in BSN-XXXXXX format
      const businessId = await generateBusinessId();
      
      console.log('Adding business with ID:', businessId);
      console.log('Using admin image URL:', adminImage.downloadURL);
      
      // Prepare permanent business data with only the admin uploaded image
      const permanentBusinessData = {
        about: tempBusiness.about || '',
        address: tempBusiness.address || '',
        business_ID: businessId,
        category: tempBusiness.category || '',
        contact: tempBusiness.contact || '',
        district: tempBusiness.district || '',
        email: tempBusiness.email || '',
        facebook: tempBusiness.facebook || '',
        location: tempBusiness.location || '',
        name: tempBusiness.name || '',
        website: tempBusiness.website || '',
        whatsapp: tempBusiness.whatsapp || '',
        Always_Open: tempBusiness.alwaysOpen || false,
        Operating_Times: tempBusiness.alwaysOpen ? null : (tempBusiness.operatingTimes || null),
        imageUrl: [adminImage.downloadURL], // Only admin image as permanent image
        status: 'approved',
        createdAt: new Date(),
        approvedAt: new Date(),
        originalTempId: tempBusiness.id,
        locationUrl: tempBusiness.locationUrl || ''
      };

      console.log('Business data to save:', {
        business_ID: permanentBusinessData.business_ID,
        name: permanentBusinessData.name,
        imageUrl: permanentBusinessData.imageUrl
      });

      // Add to BusinessList collection
      const businessCollection = collection(db, 'BusinessList');
      const docRef = await addDoc(businessCollection, permanentBusinessData);
      
      console.log('Business added to permanent collection with doc ID:', docRef.id);
      
      // Delete temporary images from Firebase Storage
      if (tempBusiness.imageUrl && Array.isArray(tempBusiness.imageUrl)) {
        await deleteTemporaryImages(tempBusiness.imageUrl);
      }
      
      // Remove from Temporary-AddBusiness-Requests
      await deleteDoc(doc(db, 'Temporary-AddBusiness-Requests', tempBusiness.id));
      
      console.log('Removed from temporary collection and cleaned up temporary images');
      
      showAlert('success', 'Business Approved', 
        `Business "${tempBusiness.name}" has been approved and added with ID: ${businessId}. Temporary images have been cleaned up.`
      );
      
      // Clear admin images for this business
      setAdminImages(prev => {
        const newImages = { ...prev };
        delete newImages[tempBusiness.id];
        return newImages;
      });
      
      // Refresh data
      await fetchTemporaryBusinesses();
      
    } catch (error) {
      console.error('Error adding business to permanent collection:', error);
      showAlert('error', 'Approval Failed', `Error approving business: ${error.message}. Please try again.`);
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(tempBusiness.id);
        return newSet;
      });
    }
  };

  const handleRejectTemporary = async (tempBusinessId, businessName) => {
    if (window.confirm(`Are you sure you want to reject "${businessName}"? This will permanently delete the request and clean up all images.`)) {
      setProcessingIds(prev => new Set([...prev, tempBusinessId]));
      
      try {
        // Get the temporary business data to access image URLs
        const tempBusiness = temporaryBusinesses.find(b => b.id === tempBusinessId);
        
        // Delete temporary images from Firebase Storage
        if (tempBusiness && tempBusiness.imageUrl && Array.isArray(tempBusiness.imageUrl)) {
          await deleteTemporaryImages(tempBusiness.imageUrl);
        }
        
        // Delete admin images if any were uploaded
        const adminImagesForBusiness = adminImages[tempBusinessId];
        if (adminImagesForBusiness && Array.isArray(adminImagesForBusiness)) {
          for (const adminImage of adminImagesForBusiness) {
            if (adminImage.storageRef) {
              try {
                await deleteObject(adminImage.storageRef);
                console.log('Deleted admin image from storage');
              } catch (error) {
                console.error('Error deleting admin image:', error);
              }
            }
          }
        }
        
        // Remove from Temporary-AddBusiness-Requests
        await deleteDoc(doc(db, 'Temporary-AddBusiness-Requests', tempBusinessId));
        
        // Clear admin images for this business
        setAdminImages(prev => {
          const newImages = { ...prev };
          delete newImages[tempBusinessId];
          return newImages;
        });
        
        showAlert('success', 'Request Rejected', `Business request for "${businessName}" has been rejected and all images have been cleaned up.`);
        await fetchTemporaryBusinesses();
      } catch (error) {
        console.error('Error rejecting business:', error);
        showAlert('error', 'Rejection Failed', 'Error rejecting business request. Please try again.');
      } finally {
        setProcessingIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(tempBusinessId);
          return newSet;
        });
      }
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      let date;
      if (timestamp.toDate) {
        date = timestamp.toDate();
      } else if (typeof timestamp === 'string') {
        date = new Date(timestamp);
      } else {
        date = new Date(timestamp);
      }
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'N/A';
    }
  };

  const handleAdminImageChange = (businessId, images) => {
    console.log(`Admin images changed for business ${businessId}:`, Array.isArray(images) ? images.length : 'not an array');
    
    // Ensure images is always an array and limit to 1 image
    const validImages = Array.isArray(images) ? images.slice(0, 1) : [];
    
    setAdminImages(prev => ({
      ...prev,
      [businessId]: validImages
    }));
  };

  // Form field component for editing
  const EditFormField = ({ 
    label, 
    type = 'text', 
    field, 
    placeholder, 
    required = false, 
    options,
    isLoading = false
  }) => {
    const renderPhoneInput = () => (
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <span style={{
          color: colors.darkNavy,
          fontWeight: '500',
          fontSize: '0.9rem',
          whiteSpace: 'nowrap',
          marginRight: '0.5rem'
        }}>
          +94
        </span>
        <input
          type="text"
          value={editData[field] || ''}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, '');
            if (value.length <= 9) {
              handleEditInputChange(field, value);
            }
          }}
          placeholder="712345678"
          maxLength="9"
          style={{
            flex: 1,
            padding: '0.6rem 0.8rem',
            border: `1px solid ${colors.lightBlue}`,
            borderRadius: '6px',
            fontSize: '0.9rem',
            boxSizing: 'border-box'
          }}
        />
      </div>
    );

    return (
      <div style={{ marginBottom: '1rem' }}>
        <label style={{
          display: 'block',
          marginBottom: '0.4rem',
          color: colors.darkNavy,
          fontWeight: '600',
          fontSize: '0.9rem'
        }}>
          {label} {required && <span style={{ color: 'red' }}>*</span>}
        </label>
        
        {(field === 'contact' || field === 'whatsapp') ? renderPhoneInput() : 
        type === 'textarea' ? (
          <textarea
            value={editData[field] || ''}
            onChange={(e) => handleEditInputChange(field, e.target.value)}
            placeholder={placeholder}
            rows="3"
            style={{
              width: '100%',
              padding: '0.6rem 0.8rem',
              border: `1px solid ${colors.lightBlue}`,
              borderRadius: '6px',
              fontSize: '0.9rem',
              resize: 'vertical',
              boxSizing: 'border-box',
              fontFamily: 'inherit'
            }}
          />
        ) : type === 'select' ? (
          <select
            value={editData[field] || ''}
            onChange={(e) => handleEditInputChange(field, e.target.value)}
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '0.6rem 0.8rem',
              border: `1px solid ${colors.lightBlue}`,
              borderRadius: '6px',
              fontSize: '0.9rem',
              boxSizing: 'border-box',
              backgroundColor: isLoading ? '#f0f0f0' : 'white',
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
          >
            <option value="">{isLoading ? `Loading ${label.toLowerCase()}...` : `Select ${label}`}</option>
            {options?.map((option, index) => (
              <option key={index} value={typeof option === 'object' ? option.name : option}>
                {typeof option === 'object' ? option.name : option}
              </option>
            ))}
          </select>
        ) : type === 'checkbox' ? (
          <label style={{
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: '500'
          }}>
            <input
              type="checkbox"
              checked={editData[field] || false}
              onChange={(e) => handleEditInputChange(field, e.target.checked)}
              style={{
                marginRight: '0.5rem',
                transform: 'scale(1.2)'
              }}
            />
            Always Open (24/7)
          </label>
        ) : (
          <input
            type={type}
            value={editData[field] || ''}
            onChange={(e) => {
              let value = e.target.value;
              if (type === 'email') {
                value = value.replace(/[^a-zA-Z0-9@._-]/g, '').toLowerCase();
              }
              handleEditInputChange(field, value);
            }}
            placeholder={placeholder}
            style={{
              width: '100%',
              padding: '0.6rem 0.8rem',
              border: `1px solid ${colors.lightBlue}`,
              borderRadius: '6px',
              fontSize: '0.9rem',
              boxSizing: 'border-box'
            }}
          />
        )}
      </div>
    );
  };

  // Operating Hours Edit Component
  const OperatingHoursEdit = () => {
    const daysOfWeek = [
      { key: 'sunday', label: 'Sunday' },
      { key: 'monday', label: 'Monday' },
      { key: 'tuesday', label: 'Tuesday' },
      { key: 'wednesday', label: 'Wednesday' },
      { key: 'thursday', label: 'Thursday' },
      { key: 'friday', label: 'Friday' },
      { key: 'saturday', label: 'Saturday' }
    ];

    return (
      <div style={{ marginBottom: '1.5rem' }}>
        <h4 style={{ color: colors.darkNavy, marginBottom: '1rem', fontSize: '1rem' }}>
          Operating Hours
        </h4>
        
        <EditFormField
          label="Always Open"
          field="alwaysOpen"
          type="checkbox"
        />

        {!editData.alwaysOpen && (
          <div style={{ marginTop: '1rem' }}>
            {daysOfWeek.map(({ key, label }) => (
              <div key={key} style={{
                display: 'grid',
                gridTemplateColumns: '100px 1fr 1fr',
                gap: '0.5rem',
                alignItems: 'center',
                marginBottom: '0.8rem',
                padding: '0.8rem',
                border: `1px solid ${colors.lightBlue}`,
                borderRadius: '6px',
                backgroundColor: editData.operatingTimes?.[key]?.isOpen ? '#f8f9ff' : '#f5f5f5'
              }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  fontWeight: '500'
                }}>
                  <input
                    type="checkbox"
                    checked={editData.operatingTimes?.[key]?.isOpen || false}
                    onChange={() => handleEditDayToggle(key)}
                    style={{
                      marginRight: '0.3rem',
                      transform: 'scale(1.1)'
                    }}
                  />
                  {label}
                </label>
                
                <input
                  type="time"
                  value={editData.operatingTimes?.[key]?.openTime || ''}
                  onChange={(e) => handleEditTimeChange(key, 'openTime', e.target.value)}
                  disabled={!editData.operatingTimes?.[key]?.isOpen}
                  style={{
                    padding: '0.4rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    backgroundColor: editData.operatingTimes?.[key]?.isOpen ? 'white' : '#f0f0f0'
                  }}
                />
                
                <input
                  type="time"
                  value={editData.operatingTimes?.[key]?.closeTime || ''}
                  onChange={(e) => handleEditTimeChange(key, 'closeTime', e.target.value)}
                  disabled={!editData.operatingTimes?.[key]?.isOpen}
                  style={{
                    padding: '0.4rem',
                    border: `1px solid ${colors.lightBlue}`,
                    borderRadius: '4px',
                    fontSize: '0.8rem',
                    backgroundColor: editData.operatingTimes?.[key]?.isOpen ? 'white' : '#f0f0f0'
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const BusinessRequestCard = ({ business, index }) => {
    const isProcessing = processingIds.has(business.id);
    const adminImagesForBusiness = adminImages[business.id];
    const hasAdminImage = adminImagesForBusiness && Array.isArray(adminImagesForBusiness) && adminImagesForBusiness.length > 0;
    const isEditing = editingBusiness === business.id;
    
    // Check if category or location is new
    const categoryIsNew = !categoriesLoading && isNewCategory(business.category);
    const locationIsNew = !locationsLoading && isNewLocation(business.location);

    const hasNewFields = categoryIsNew || locationIsNew;
    const canApprove = hasAdminImage && !hasNewFields;

    return (
      <div style={{
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '15px',
        boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
        marginBottom: '2rem',
        border: '3px solid #007bff',
        position: 'relative'
      }}>
        {/* Card Number */}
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
          boxShadow: '0 4px 8px rgba(0,0,0,0.2)'
        }}>
          #{index + 1}
        </div>

        {/* Header with Edit Button */}
        <div style={{ marginBottom: '1.5rem', marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ 
                color: colors.darkNavy, 
                margin: '0 0 0.5rem 0',
                fontSize: '1.5rem',
                fontWeight: 'bold'
              }}>
                {business.name}
              </h3>
              <div style={{
                display: 'inline-block',
                backgroundColor: '#e8f4ff',
                color: colors.mediumBlue,
                padding: '0.3rem 0.8rem',
                borderRadius: '15px',
                fontSize: '0.8rem',
                fontWeight: '500'
              }}>
                Submitted: {formatDate(business.submissionDate || business.requestDate || business.createdAt)}
              </div>
            </div>
            
            {!isEditing && (
              <button
                onClick={() => startEditing(business)}
                style={{
                  backgroundColor: colors.mediumBlue,
                  color: 'white',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
                title="Edit business details"
              >
               Edit Details
              </button>
            )}
          </div>
        </div>

        {isEditing ? (
          // Edit Mode
          <div style={{
            border: '2px solid #28a745',
            borderRadius: '12px',
            padding: '1.5rem',
            backgroundColor: '#f8fff8',
            marginBottom: '2rem'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h4 style={{
                color: '#28a745',
                margin: '0',
                fontSize: '1.2rem',
                fontWeight: 'bold'
              }}>
                ✏️ Editing Business Details
              </h4>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => saveEdit(business.id)}
                  style={{
                    backgroundColor: '#28a745',
                    color: 'white',
                    border: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}
                >
                  💾 Save
                </button>
                <button
                  onClick={cancelEditing}
                  style={{
                    backgroundColor: '#6c757d',
                    color: 'white',
                    border: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: '500'
                  }}
                >
                  ❌ Cancel
                </button>
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
              marginBottom: '1.5rem'
            }}>
              <div>
                <EditFormField
                  label="Business Name"
                  field="name"
                  placeholder="Enter business name"
                  required
                />
                <EditFormField
                  label="Contact Number"
                  field="contact"
                  type="tel"
                  placeholder="712345678"
                  required
                />
                <EditFormField
                  label="Address"
                  field="address"
                  placeholder="Enter full business address"
                  required
                />
                <EditFormField
                  label="Category"
                  field="category"
                  type="select"
                  required
                  options={categories}
                  isLoading={categoriesLoading}
                />
              </div>
              
              <div>
                <EditFormField
                  label="Location"
                  field="location"
                  type="select"
                  required
                  options={locations}
                  isLoading={locationsLoading}
                />
                <EditFormField
                  label="District"
                  field="district"
                  type="select"
                  required
                  options={DISTRICTS}
                />
                <EditFormField
                  label="Email"
                  field="email"
                  type="email"
                  placeholder="business@example.com"
                  required
                />
                <EditFormField
                  label="WhatsApp Number"
                  field="whatsapp"
                  type="tel"
                  placeholder="712345678 (optional)"
                />
              </div>
            </div>

            <EditFormField
              label="About Business"
              field="about"
              type="textarea"
              placeholder="Describe your business..."
              required
            />

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
              marginBottom: '1.5rem'
            }}>
              <EditFormField
                label="Facebook Page"
                field="facebook"
                type="url"
                placeholder="https://facebook.com/your-page"
              />
              <EditFormField
                label="Website"
                field="website"
                type="url"
                placeholder="https://your-website.com"
              />
            </div>

            <EditFormField
              label="Location URL"
              field="locationUrl"
              type="url"
              placeholder="https://maps.google.com/..."
              required
            />

            <OperatingHoursEdit />
          </div>
        ) : (
          // View Mode
          <>
            {/* Business Details Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '2rem',
              marginBottom: '2rem'
            }}>
              <div>
                <h4 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>Basic Information</h4>
                <div style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Category:</strong> {business.category}
                    {categoryIsNew && (
                      <span style={{
                        marginLeft: '0.5rem',
                        backgroundColor: '#ff6b35',
                        color: 'white',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '10px',
                        fontSize: '0.7rem',
                        fontWeight: 'bold'
                      }}>
                        NEW
                      </span>
                    )}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Location:</strong> {business.location}
                    {locationIsNew && (
                      <span style={{
                        marginLeft: '0.5rem',
                        backgroundColor: '#ff6b35',
                        color: 'white',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '10px',
                        fontSize: '0.7rem',
                        fontWeight: 'bold'
                      }}>
                        NEW
                      </span>
                    )}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>District:</strong> {business.district}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Contact:</strong> {business.contact}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Email:</strong> {business.email || 'N/A'}
                  </p>
                </div>
              </div>
              
              <div>
                <h4 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>Additional Details</h4>
                <div style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Address:</strong> {business.address}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>WhatsApp:</strong> {business.whatsapp || 'N/A'}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Website:</strong> {business.website ? (
                      <a href={business.website} target="_blank" rel="noopener noreferrer" 
                         style={{ color: colors.mediumBlue, textDecoration: 'none' }}>
                        View Website
                      </a>
                    ) : 'N/A'}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Facebook:</strong> {business.facebook ? (
                      <a href={business.facebook} target="_blank" rel="noopener noreferrer"
                         style={{ color: colors.mediumBlue, textDecoration: 'none' }}>
                        View Page
                      </a>
                    ) : 'N/A'}
                  </p>
                  <p style={{ margin: '0.5rem 0', color: colors.mediumGray }}>
                    <strong>Location URL:</strong> {business.locationUrl ? (
                      <a href={business.locationUrl} target="_blank" rel="noopener noreferrer"
                         style={{ color: colors.mediumBlue, textDecoration: 'none' }}>
                        View Map
                      </a>
                    ) : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {/* About Section */}
            <div style={{ marginBottom: '2rem' }}>
              <h4 style={{ color: colors.darkNavy, marginBottom: '0.5rem' }}>About Business</h4>
              <p style={{ 
                margin: '0', 
                color: colors.mediumGray, 
                lineHeight: '1.6',
                backgroundColor: '#f8f9fa',
                padding: '1rem',
                borderRadius: '8px',
                borderLeft: `4px solid ${colors.mediumBlue}`
              }}>
                {business.about}
              </p>
            </div>

            {/* Operating Hours Section - Updated to show in weekday order */}
            <div style={{ marginBottom: '2rem' }}>
              <h4 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>Operating Hours</h4>
              {business.alwaysOpen ? (
                <div style={{ 
                  padding: '1rem', 
                  backgroundColor: '#e8f5e8', 
                  borderRadius: '8px',
                  color: '#2d5a2d',
                  fontWeight: '500'
                }}>
                  ✅ Always Open (24/7)
                </div>
              ) : (
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                  gap: '0.5rem',
                  fontSize: '0.9rem' 
                }}>
                  {/* Order by weekdays: Sunday, Monday, Tuesday, etc. */}
                  {['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].map(day => {
                    const dayLabel = day.charAt(0).toUpperCase() + day.slice(1);
                    const hours = business.operatingTimes?.[day];
                    return (
                      <div key={day} style={{ 
                        padding: '0.5rem',
                        backgroundColor: hours?.isOpen ? '#f0f8ff' : '#f8f8f8',
                        borderRadius: '6px',
                        borderLeft: `3px solid ${hours?.isOpen ? colors.mediumBlue : '#ccc'}`
                      }}>
                        <strong>{dayLabel}:</strong>{' '}
                        {hours?.isOpen 
                          ? `${hours.openTime} - ${hours.closeTime}` 
                          : 'Closed'
                        }
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* User Submitted Images - For Preview and Download Only */}
        {business.imageUrl && Array.isArray(business.imageUrl) && business.imageUrl.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h4 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>
              User Submitted Images ({business.imageUrl.length}) - Preview Only
            </h4>
            <div style={{
              padding: '1rem',
              backgroundColor: '#fff3cd',
              borderRadius: '8px',
              border: '1px solid #ffeaa7',
              marginBottom: '1rem',
              fontSize: '0.9rem',
              color: '#856404'
            }}>
              ℹ️ These images are for preview and download only. They will be deleted after approval. The permanent business image should be uploaded below.
            </div>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '1rem' 
            }}>
              {business.imageUrl.map((imageUrl, index) => (
                <div key={index} style={{ 
                  border: '2px solid #ffeaa7', 
                  borderRadius: '12px', 
                  overflow: 'hidden',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.1)' 
                }}>
                  <img 
                    src={imageUrl} 
                    alt={`Business ${index + 1}`}
                    style={{ width: '100%', height: '150px', objectFit: 'cover' }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.innerHTML = '<p style="padding: 1rem; text-align: center; color: #666;">Image failed to load</p>';
                    }}
                  />
                  <div style={{ padding: '1rem', backgroundColor: '#f8f9fa' }}>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => window.open(imageUrl, '_blank')}
                        style={{
                          backgroundColor: '#6c757d',
                          color: 'white',
                          border: 'none',
                          padding: '0.5rem 0.7rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s'
                        }}
                        title="View in new tab"
                      >
                        🔗
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Admin Permanent Image Upload Section - REQUIRED */}
        <div style={{ marginBottom: '2rem' }}>
          <h4 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>
            Permanent Business Image (Required) *
          </h4>
          <div style={{
            padding: '1.5rem',
            border: hasAdminImage ? '2px solid #28a745' : '2px dashed #dc3545',
            borderRadius: '12px',
            backgroundColor: hasAdminImage ? '#f8fff8' : '#fff8f8'
          }}>
            <div style={{
              marginBottom: '1rem',
              padding: '1rem',
              backgroundColor: hasAdminImage ? '#d4edda' : '#f8d7da',
              borderRadius: '8px',
              color: hasAdminImage ? '#155724' : '#721c24',
              fontSize: '0.9rem',
              fontWeight: '500'
            }}>
              {hasAdminImage ? 
                '✅ Permanent image uploaded. This will be the main business image in the directory.' :
                '⚠️ Required: Upload ONE permanent image that will represent this business in the directory.'
              }
            </div>
            
            <ImageUpload
              images={Array.isArray(adminImages[business.id]) ? adminImages[business.id] : []}
              setImages={(images) => handleAdminImageChange(business.id, images)}
              maxImages={1} // Only 1 image allowed
              businessId={business.id} // Use business ID for immediate upload
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          justifyContent: 'flex-end',
          marginTop: '2rem',
          paddingTop: '1.5rem',
          borderTop: '2px solid #f0f0f0'
        }}>
          <button
            onClick={() => handleRejectTemporary(business.id, business.name)}
            disabled={isProcessing}
            style={{
              backgroundColor: isProcessing ? '#cccccc' : '#dc3545',
              color: 'white',
              border: 'none',
              padding: '1rem 2rem',
              borderRadius: '8px',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              fontSize: '1rem',
              transition: 'background-color 0.2s'
            }}
          >
            {isProcessing ? '⏳ Processing...' : 'Reject'}
          </button>
          <button
            onClick={() => handleAddToPermanent(business)}
            disabled={isProcessing || !canApprove}
            style={{
              backgroundColor: isProcessing ? '#cccccc' : 
                              !hasAdminImage ? '#6c757d' : 
                              hasNewFields ? '#ffc107' : '#28a745', // Yellow for new fields
              color: hasNewFields ? '#000' : 'white',
              border: 'none',
              padding: '1rem 2rem',
              borderRadius: '8px',
              cursor: isProcessing || !canApprove ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              fontSize: '1rem',
              transition: 'background-color 0.2s'
            }}
            title={
              !hasAdminImage ? 'Please upload permanent image first' :
              hasNewFields ? 'Please update new category/location fields first' :
              'Approve business'
            }
          >
            {isProcessing ? '⏳ Approving...' : 
            !hasAdminImage ? '📷 Upload Image First' :
            hasNewFields ? '⚠️ Update Fields First' :
            'Approve'}
          </button>
        </div>
      </div>
    );
  };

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
            <div style={{
              width: '60px',
              height: '60px',
              border: `4px solid ${colors.lightBlue}`,
              borderTop: `4px solid ${colors.mediumBlue}`,
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem auto'
            }}></div>
            <h2 style={{ color: colors.darkNavy, margin: '0' }}>Loading business requests...</h2>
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

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          
          @media (max-width: 768px) {
            .add-business-request-main {
              padding: 1.5rem !important;
            }
            .business-card {
              padding: 1rem !important;
            }
            .business-details-grid {
              grid-template-columns: 1fr !important;
            }
            .action-buttons {
              flex-direction: column !important;
            }
            .action-buttons button {
              width: 100% !important;
            }
          }
        `}
      </style>
      
      <main className="add-business-request-main" style={{
        flex: 1,
        padding: '3rem',
        backgroundColor: colors.lightGray,
        minHeight: '60vh',
        width: '100%'
      }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{
              color: colors.darkNavy,
              marginBottom: '0.5rem',
              fontSize: '2.5rem',
              fontWeight: 'bold'
            }}>
              Business Approval Dashboard
            </h1>
            <p style={{ 
              color: colors.mediumGray, 
              fontSize: '1.2rem',
              marginBottom: '2rem',
              lineHeight: '1.5'
            }}>
              Review and approve new business submissions. Upload one permanent image per business that will be stored permanently.
              User submitted images are for reference only and will be cleaned up after processing.
            </p>
            <div style={{
              display: 'flex',
              gap: '1.5rem',
              flexWrap: 'wrap',
              alignItems: 'center'
            }}>
              <div style={{
                backgroundColor: colors.mediumBlue,
                color: 'white',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(0,123,255,0.3)'
              }}>
                📊 Total Pending Requests: {temporaryBusinesses.length}
              </div>
            </div>
          </div>

          {temporaryBusinesses.length === 0 ? (
            <div style={{
              backgroundColor: 'white',
              padding: '4rem',
              borderRadius: '15px',
              textAlign: 'center',
              color: colors.mediumGray,
              boxShadow: '0 8px 25px rgba(0,0,0,0.1)'
            }}>
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📝</div>
              <h3 style={{ marginBottom: '1rem', color: colors.darkNavy, fontSize: '1.5rem' }}>
                No Pending Business Requests
              </h3>
              <p style={{ fontSize: '1.1rem' }}>
                There are no business requests waiting for approval at the moment.
                New submissions will appear here for review.
              </p>
            </div>
          ) : (
            <div>
              {temporaryBusinesses.map((business, index) => (
                <BusinessRequestCard
                  key={business.id}
                  business={business}
                  index={index}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
};

export default AddBusinessRequest;