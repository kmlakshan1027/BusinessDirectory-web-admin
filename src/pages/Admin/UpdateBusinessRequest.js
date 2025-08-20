// pages/UpdateBusinessRequest.js
import React, { useState, useEffect } from 'react';
import { collection, getDocs, deleteDoc, doc, query, where, updateDoc, orderBy, addDoc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '../../configs/FirebaseConfigs';
import { colors } from '../../utils/colors';
import ImageUpload from '../../components/ImageUpload';
import AlertNotification from '../../components/AlertNotification';

// Sri Lankan districts list
const DISTRICTS = [
  'Colombo','Gampaha','Kalutara','Kandy','Matale','Nuwara Eliya','Galle','Matara','Hambantota','Jaffna','Kilinochchi','Mannar',
  'Vavuniya','Mullaitivu','Trincomalee','Batticaloa','Ampara','Kurunegala','Puttalam','Anuradhapura','Polonnaruwa','Badulla',
  'Monaragala','Ratnapura','Kegalle'
];

const UpdateBusinessRequest = () => {
  const [updateRequests, setUpdateRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState(new Set());
  const [expandedRequests, setExpandedRequests] = useState(new Set());
  const [editingRequest, setEditingRequest] = useState(null);
  const [editData, setEditData] = useState({});
  const [adminImages, setAdminImages] = useState({}); // For image update requests

  // Data for dropdowns
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [districts, setDistricts] = useState(DISTRICTS);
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

  const daysOfWeek = [
    { key: 'sunday', label: 'Sunday' },
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
    { key: 'saturday', label: 'Saturday' }
  ];

  // Field mappings for database fields
  const fieldMappings = {
    'Business Name': 'name',
    'About/Description': 'about',
    'Address': 'address',
    'Contact Number': 'contact',
    'WhatsApp Number': 'whatsapp',
    'Email': 'email',
    'Category': 'category',
    'Location': 'location',
    'District': 'district',
    'Facebook Page': 'facebook',
    'Website': 'website',
    'Location URL': 'locationUrl',
    'Operating Hours': 'operatingTimes',
    'Business Images': 'imageUrl'
  };

  useEffect(() => {
    fetchUpdateRequests();
    fetchCategoriesAndLocations();
  }, []);

  const fetchCategoriesAndLocations = async () => {
    try {
      // Fetch categories
      setCategoriesLoading(true);
      const categoryCollection = collection(db, 'Category');
      const categorySnapshot = await getDocs(categoryCollection);
      const categoryList = categorySnapshot.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name
      }));
      setCategories(categoryList);
      setCategoriesLoading(false);

      // Fetch locations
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
      
      setLocations(Array.from(allLocations).sort());
      setLocationsLoading(false);
    } catch (error) {
      console.error('Error fetching categories and locations:', error);
      showAlert('error', 'Loading Error', 'Error loading categories and locations.');
    }
  };

  const fetchUpdateRequests = async () => {
    try {
      setLoading(true);
      const updateCollection = collection(db, 'Temporary-Update-Requests');
      const q = query(updateCollection, orderBy('requestedAt', 'desc'));
      const updateSnapshot = await getDocs(q);
      
      const updateRequestsData = updateSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Fetch corresponding business data for each request
      const requestsWithBusinessData = await Promise.all(
        updateRequestsData.map(async (request) => {
          try {
            const businessCollection = collection(db, 'BusinessList');
            const businessQuery = query(businessCollection, where('business_ID', '==', request.businessId));
            const businessSnapshot = await getDocs(businessQuery);
            
            if (!businessSnapshot.empty) {
              const businessData = businessSnapshot.docs[0].data();
              return {
                ...request,
                businessData: {
                  docId: businessSnapshot.docs[0].id,
                  ...businessData
                },
                businessExists: true
              };
            } else {
              return {
                ...request,
                businessExists: false
              };
            }
          } catch (error) {
            console.error('Error fetching business data for request:', request.id, error);
            return {
              ...request,
              businessExists: false
            };
          }
        })
      );

      setUpdateRequests(requestsWithBusinessData);
    } catch (error) {
      console.error('Error fetching update requests:', error);
      showAlert('error', 'Loading Error', 'Error loading update requests. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  // Check if category or location is new
  const isNewCategory = (categoryName) => {
    return !categories.some(cat => cat.name.toLowerCase() === categoryName.toLowerCase());
  };

  const isNewLocation = (locationName) => {
    return !locations.some(loc => loc.toLowerCase() === locationName.toLowerCase());
  };

  // Add new category if needed
  const addNewCategoryIfNeeded = async (categoryName) => {
    try {
      const existingCategory = categories.find(cat => 
        cat.name.toLowerCase() === categoryName.toLowerCase()
      );
      
      if (!existingCategory) {
        await addDoc(collection(db, 'Category'), {
          name: categoryName,
          createdAt: new Date(),
          createdBy: 'admin'
        });
        console.log('New category added:', categoryName);
        await fetchCategoriesAndLocations();
      }
    } catch (error) {
      console.error('Error adding new category:', error);
    }
  };

  // Edit functions
  const startEditing = (request) => {
    setEditingRequest(request.id);
    
    // Initialize edit data based on the field being updated
    let initialData = {};
    
    switch (request.fieldToUpdate) {
      case 'Business Name':
        initialData.name = request.newValue || '';
        break;
      case 'About/Description':
        initialData.about = request.newValue || '';
        break;
      case 'Address':
        initialData.address = request.newValue || '';
        break;
      case 'Contact Number':
        initialData.contact = request.newValue ? request.newValue.replace('+94', '') : '';
        break;
      case 'WhatsApp Number':
        initialData.whatsapp = request.newValue ? request.newValue.replace('+94', '') : '';
        break;
      case 'Email':
        initialData.email = request.newValue || '';
        break;
      case 'Category':
        initialData.category = request.newValue || '';
        break;
      case 'Location':
        try {
          const locationData = JSON.parse(request.newValue || '{}');
          initialData.location = locationData.location || request.newValue || '';
          initialData.district = locationData.district || '';
        } catch {
          initialData.location = request.newValue || '';
          initialData.district = '';
        }
        break;
      case 'District':
        initialData.district = request.newValue || '';
        break;
      case 'Facebook Page':
        initialData.facebook = request.newValue || '';
        break;
      case 'Website':
        initialData.website = request.newValue || '';
        break;
      case 'Location URL':
        initialData.locationUrl = request.newValue || '';
        break;
      case 'Operating Hours':
        try {
          const operatingData = JSON.parse(request.newValue || '{}');
          initialData.alwaysOpen = operatingData.alwaysOpen || false;
          initialData.operatingTimes = operatingData.operatingTimes || {
            sunday: { isOpen: false, openTime: '', closeTime: '' },
            monday: { isOpen: false, openTime: '', closeTime: '' },
            tuesday: { isOpen: false, openTime: '', closeTime: '' },
            wednesday: { isOpen: false, openTime: '', closeTime: '' },
            thursday: { isOpen: false, openTime: '', closeTime: '' },
            friday: { isOpen: false, openTime: '', closeTime: '' },
            saturday: { isOpen: false, openTime: '', closeTime: '' }
          };
        } catch {
          initialData.alwaysOpen = false;
          initialData.operatingTimes = {
            sunday: { isOpen: false, openTime: '', closeTime: '' },
            monday: { isOpen: false, openTime: '', closeTime: '' },
            tuesday: { isOpen: false, openTime: '', closeTime: '' },
            wednesday: { isOpen: false, openTime: '', closeTime: '' },
            thursday: { isOpen: false, openTime: '', closeTime: '' },
            friday: { isOpen: false, openTime: '', closeTime: '' },
            saturday: { isOpen: false, openTime: '', closeTime: '' }
          };
        }
        break;
      default:
        initialData.customChange = request.newValue || '';
    }
    
    setEditData(initialData);
  };

  const cancelEditing = () => {
    setEditingRequest(null);
    setEditData({});
  };

  const saveEdit = async (requestId) => {
    try {
      const request = updateRequests.find(r => r.id === requestId);
      if (!request) return;

      const docRef = doc(db, 'Temporary-Update-Requests', requestId);
      
      let updateData = {};
      let newValue = '';

      // Prepare update data based on field type
      switch (request.fieldToUpdate) {
        case 'Business Name':
          newValue = editData.name?.trim() || '';
          updateData.newValue = newValue;
          break;
        case 'About/Description':
          newValue = editData.about?.trim() || '';
          updateData.newValue = newValue;
          break;
        case 'Address':
          newValue = editData.address?.trim() || '';
          updateData.newValue = newValue;
          break;
        case 'Contact Number':
          newValue = editData.contact ? `+94${editData.contact}` : '';
          updateData.newValue = newValue;
          break;
        case 'WhatsApp Number':
          newValue = editData.whatsapp ? `+94${editData.whatsapp}` : '';
          updateData.newValue = newValue;
          break;
        case 'Email':
          newValue = editData.email?.toLowerCase().trim() || '';
          updateData.newValue = newValue;
          break;
        case 'Category':
          newValue = editData.category || '';
          updateData.newValue = newValue;
          break;
        case 'Location':
          const locationData = {
            location: editData.location || '',
            district: editData.district || ''
          };
          newValue = JSON.stringify(locationData);
          updateData.newValue = newValue;
          break;
        case 'District':
          newValue = editData.district || '';
          updateData.newValue = newValue;
          break;
        case 'Facebook Page':
          newValue = editData.facebook?.trim() || '';
          updateData.newValue = newValue;
          break;
        case 'Website':
          newValue = editData.website?.trim() || '';
          updateData.newValue = newValue;
          break;
        case 'Location URL':
          newValue = editData.locationUrl?.trim() || '';
          updateData.newValue = newValue;
          break;
        case 'Operating Hours':
          const operatingData = {
            alwaysOpen: Boolean(editData.alwaysOpen),
            operatingTimes: editData.alwaysOpen ? null : editData.operatingTimes
          };
          newValue = JSON.stringify(operatingData);
          updateData.newValue = newValue;
          break;
        default:
          newValue = editData.customChange || '';
          updateData.newValue = newValue;
      }

      updateData.lastUpdated = new Date();

      await updateDoc(docRef, updateData);
      
      showAlert('success', 'Updated Successfully', 'Update request has been modified.');
      
      setEditingRequest(null);
      setEditData({});
      fetchUpdateRequests();
      
    } catch (error) {
      console.error('Error updating request:', error);
      showAlert('error', 'Update Failed', 'Failed to update request. Please try again.');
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

  // Delete temporary images from Firebase Storage
  const deleteTemporaryImages = async (imageUrls) => {
    if (!imageUrls || !Array.isArray(imageUrls) || imageUrls.length === 0) {
      return;
    }

    for (const imageUrl of imageUrls) {
      try {
        const urlParts = imageUrl.split('/');
        const encodedPath = urlParts[urlParts.length - 1].split('?')[0];
        const decodedPath = decodeURIComponent(encodedPath);
        const imageRef = ref(storage, decodedPath);
        await deleteObject(imageRef);
      } catch (error) {
        console.error('Error deleting temporary image:', imageUrl, error);
      }
    }
  };

  const handleApproveUpdate = async (request) => {
    if (processingIds.has(request.id)) return;

    if (!request.businessExists || !request.businessData) {
      showAlert('error', 'Business Not Found', 'Cannot update: Business not found in the system.');
      return;
    }

        const categoryIsNew = !categoriesLoading && request.fieldToUpdate === 'Category' && isNewCategory(request.newValue);
        const locationIsNew = !locationsLoading && request.fieldToUpdate === 'Location' && (() => {
      try {
        const locationData = JSON.parse(request.newValue);
      return isNewLocation(locationData.location);
    } catch {
      return isNewLocation(request.newValue);
    }
    })();

    if (categoryIsNew || locationIsNew) {
    showAlert('error', 'New Field Detected', 
      `This ${request.fieldToUpdate.toLowerCase()} is new and needs to be added to the system first. Please edit the request or add the new ${request.fieldToUpdate.toLowerCase()} manually before approving.`);
    return;
    }

    // For image updates, check if admin has uploaded new images
    if (request.fieldToUpdate === 'Business Images') {
      const adminImagesForRequest = adminImages[request.id];
      if (!adminImagesForRequest || !Array.isArray(adminImagesForRequest) || adminImagesForRequest.length === 0) {
        showAlert('error', 'Images Required', 'Please upload the new business images before approving.');
        return;
      }

      // Check if all images are uploaded
      const allUploaded = adminImagesForRequest.every(img => img.uploaded && img.downloadURL);
      if (!allUploaded) {
        showAlert('error', 'Upload Incomplete', 'Please wait for all images to finish uploading.');
        return;
      }
    }

    // Check for new categories or locations
    if (request.fieldToUpdate === 'Category' && isNewCategory(request.newValue)) {
      const confirmWithNotification = window.confirm(
        `NOTICE: "${request.newValue}" is a new category not in the current list.\n\nDo you want to proceed with the update? This new category will be added to the system.`
      );
      
      if (!confirmWithNotification) return;
      await addNewCategoryIfNeeded(request.newValue);
    }

    if (request.fieldToUpdate === 'Location') {
      try {
        const locationData = JSON.parse(request.newValue);
        if (isNewLocation(locationData.location)) {
          const confirmWithNotification = window.confirm(
            `NOTICE: "${locationData.location}" is a new location not in the current list.\n\nDo you want to proceed with the update?`
          );
          if (!confirmWithNotification) return;
        }
      } catch (error) {
        // Handle non-JSON location values
        if (isNewLocation(request.newValue)) {
          const confirmWithNotification = window.confirm(
            `NOTICE: "${request.newValue}" is a new location not in the current list.\n\nDo you want to proceed with the update?`
          );
          if (!confirmWithNotification) return;
        }
      }
    }

    let confirmMessage = `Are you sure you want to approve this update for "${request.businessName}"?\n\nField: ${request.fieldToUpdate}`;
    
    if (request.fieldToUpdate !== 'Business Images') {
      confirmMessage += `\nNew Value: ${request.newValue}`;
    }
    
    if (!window.confirm(confirmMessage)) return;
    
    setProcessingIds(prev => new Set([...prev, request.id]));
    
    try {
      const businessRef = doc(db, 'BusinessList', request.businessData.docId);
      let updateData = {};
      let newValue = request.newValue;

      // Prepare update data based on field type
      switch (request.fieldToUpdate) {
        case 'Business Name':
          updateData.name = request.newValue;
          break;
        case 'About/Description':
          updateData.about = request.newValue;
          break;
        case 'Address':
          updateData.address = request.newValue;
          break;
        case 'Contact Number':
          updateData.contact = request.newValue;
          break;
        case 'WhatsApp Number':
          updateData.whatsapp = request.newValue;
          break;
        case 'Email':
          updateData.email = request.newValue.toLowerCase();
          break;
        case 'Category':
          updateData.category = request.newValue;
          break;
        case 'Location':
          try {
            const locationData = JSON.parse(request.newValue);
            updateData.location = locationData.location;
            if (locationData.district) {
              updateData.district = locationData.district;
            }
          } catch {
            updateData.location = request.newValue;
          }
          break;
        case 'District':
          updateData.district = request.newValue;
          break;
        case 'Facebook Page':
          updateData.facebook = request.newValue;
          break;
        case 'Website':
          updateData.website = request.newValue;
          break;
        case 'Location URL':
          updateData.locationUrl = request.newValue;
          break;
        case 'Operating Hours':
          try {
            const operatingData = JSON.parse(request.newValue);
            updateData.Always_Open = operatingData.alwaysOpen;
            updateData.Operating_Times = operatingData.alwaysOpen ? null : operatingData.operatingTimes;
          } catch {
            // Handle legacy format
            updateData.Operating_Times = request.newValue;
          }
          break;
        case 'Business Images':
          const adminImagesForRequest = adminImages[request.id];
          const newImageUrls = adminImagesForRequest.map(img => img.downloadURL);
          updateData.imageUrl = newImageUrls;
          
          // Delete old images if they exist
          if (request.businessData.imageUrl && Array.isArray(request.businessData.imageUrl)) {
            await deleteTemporaryImages(request.businessData.imageUrl);
          }
          
          newValue = `Updated with ${newImageUrls.length} new images`;
          break;
      }

      // Add metadata about the update
      updateData.lastUpdatedAt = new Date();
      updateData.lastUpdateBy = 'admin';
      updateData.updateHistory = request.businessData.updateHistory || [];
      updateData.updateHistory.push({
        field: request.fieldToUpdate,
        oldValue: request.businessData[fieldMappings[request.fieldToUpdate]] || 'N/A',
        newValue: newValue,
        updatedAt: new Date(),
        updatedBy: 'admin',
        requestId: request.id
      });

      await updateDoc(businessRef, updateData);
      
      // Remove the request from Temporary-Update-Request
      await deleteDoc(doc(db, 'Temporary-Update-Requests', request.id));
      
      // Clear admin images for this request
      if (request.fieldToUpdate === 'Business Images') {
        setAdminImages(prev => {
          const newImages = { ...prev };
          delete newImages[request.id];
          return newImages;
        });
      }
      
      showAlert('success', 'Update Approved', `Update for "${request.businessName}" has been approved successfully.`);
      await fetchUpdateRequests();
      
    } catch (error) {
      console.error('Error approving update:', error);
      showAlert('error', 'Approval Failed', `Error approving update: ${error.message}. Please try again.`);
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(request.id);
        return newSet;
      });
    }
  };

  const handleRejectUpdate = async (request) => {
    if (processingIds.has(request.id)) return;

    const reason = window.prompt(`Why are you rejecting this update request for "${request.businessName}"?\n\nEnter rejection reason:`);
    
    if (reason === null) return;
    
    if (!reason.trim()) {
      showAlert('error', 'Reason Required', 'Please provide a reason for rejection.');
      return;
    }
    
    setProcessingIds(prev => new Set([...prev, request.id]));
    
    try {
      // If this is an image update request, clean up admin uploaded images
      if (request.fieldToUpdate === 'Business Images') {
        const adminImagesForRequest = adminImages[request.id];
        if (adminImagesForRequest && Array.isArray(adminImagesForRequest)) {
          for (const adminImage of adminImagesForRequest) {
            if (adminImage.storageRef) {
              try {
                await deleteObject(adminImage.storageRef);
              } catch (error) {
                console.error('Error deleting admin image:', error);
              }
            }
          }
        }
        
        // Clear admin images for this request
        setAdminImages(prev => {
          const newImages = { ...prev };
          delete newImages[request.id];
          return newImages;
        });
      }
      
      await deleteDoc(doc(db, 'Temporary-Update-Requests', request.id));
      
      showAlert('success', 'Request Rejected', `Update request rejected. Reason: ${reason}`);
      await fetchUpdateRequests();
      
    } catch (error) {
      console.error('Error rejecting update request:', error);
      showAlert('error', 'Rejection Failed', 'Error rejecting update request. Please try again.');
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(request.id);
        return newSet;
      });
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    } catch (error) {
      return 'N/A';
    }
  };

  const toggleRequestExpansion = (requestId) => {
    setExpandedRequests(prev => {
      const newSet = new Set(prev);
      if (newSet.has(requestId)) {
        newSet.delete(requestId);
      } else {
        newSet.add(requestId);
      }
      return newSet;
    });
  };

  const handleAdminImageChange = (requestId, images) => {
    setAdminImages(prev => ({
      ...prev,
      [requestId]: Array.isArray(images) ? images : []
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
    isLoading = false,
    rows = 3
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
            rows={rows}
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

  const renderRequestedValue = (request) => {
    if (request.fieldToUpdate === 'Location') {
      try {
        const locationData = JSON.parse(request.newValue);
        return (
          <div style={{ 
            backgroundColor: '#f0f8ff',
            padding: '1rem',
            borderRadius: '6px',
            border: '1px solid #b0d4f1',
            marginTop: '0.5rem'
          }}>
            <div style={{ 
              marginBottom: locationData.district ? '0.8rem' : '0', 
              display: 'flex', 
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem'
            }}>
              <strong style={{ color: colors.darkNavy }}>📍 Requested Location:</strong> 
              <span style={{ 
                backgroundColor: '#e3f2fd',
                color: '#1976d2',
                padding: '0.2rem 0.6rem',
                borderRadius: '12px',
                fontSize: '0.9rem',
                fontWeight: '500'
              }}>
                {locationData.location || 'Not specified'}
              </span>
            </div>
            {locationData.district && (
              <div style={{ 
                display: 'flex', 
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem'
              }}>
                <strong style={{ color: colors.darkNavy }}>🏛️ Requested District:</strong>
                <span style={{ 
                  backgroundColor: '#e8f5e8',
                  color: '#388e3c',
                  padding: '0.2rem 0.6rem',
                  borderRadius: '12px',
                  fontSize: '0.9rem',
                  fontWeight: '500'
                }}>
                  {locationData.district}
                </span>
              </div>
            )}
          </div>
        );
      } catch (error) {
        // If not JSON, treat as simple location string
        return (
          <div style={{ 
            margin: '0.5rem 0', 
            color: colors.mediumGray, 
            lineHeight: '1.5',
            backgroundColor: 'white',
            padding: '0.8rem',
            borderRadius: '5px',
            border: '1px solid #e0e0e0',
            fontFamily: 'monospace',
            fontSize: '0.9rem'
          }}>
            {request.newValue || 'No value provided'}
          </div>
        );
      }
    } else if (request.fieldToUpdate === 'Operating Hours') {
      try {
        const operatingData = JSON.parse(request.newValue);
        return (
          <div style={{ 
            backgroundColor: '#f0f8ff',
            padding: '1rem',
            borderRadius: '6px',
            border: '1px solid #b0d4f1',
            marginTop: '0.5rem'
          }}>
            {operatingData.alwaysOpen ? (
              <div style={{ 
                padding: '1rem', 
                backgroundColor: '#e8f5e8', 
                borderRadius: '8px',
                color: '#2d5a2d',
                fontWeight: '500'
              }}>
                Always Open (24/7)
              </div>
            ) : (
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                gap: '0.5rem',
                fontSize: '0.9rem' 
              }}>
                {daysOfWeek.map(({ key, label }) => {
                  const hours = operatingData.operatingTimes?.[key];
                  return (
                    <div key={key} style={{ 
                      padding: '0.5rem',
                      backgroundColor: hours?.isOpen ? '#f0f8ff' : '#f8f8f8',
                      borderRadius: '6px',
                      borderLeft: `3px solid ${hours?.isOpen ? colors.mediumBlue : '#ccc'}`
                    }}>
                      <strong>{label}:</strong>{' '}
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
        );
      } catch (error) {
        return (
          <div style={{ 
            margin: '0.5rem 0', 
            color: colors.mediumGray, 
            lineHeight: '1.5',
            backgroundColor: 'white',
            padding: '0.8rem',
            borderRadius: '5px',
            border: '1px solid #e0e0e0',
            fontFamily: 'monospace',
            fontSize: '0.9rem'
          }}>
            {request.newValue || 'No value provided'}
          </div>
        );
      }
    } else if (request.fieldToUpdate === 'Business Images') {
      // Handle image URLs - could be array or JSON string
      let imageUrls = [];
      try {
        if (typeof request.newValue === 'string') {
          imageUrls = JSON.parse(request.newValue);
        } else if (Array.isArray(request.newValue)) {
          imageUrls = request.newValue;
        }
      } catch (error) {
        // If parsing fails, check if it's a simple string
        if (request.newValue) {
          imageUrls = [request.newValue];
        }
      }

      if (Array.isArray(imageUrls) && imageUrls.length > 0) {
        return (
          <div style={{ 
            backgroundColor: '#f0f8ff',
            padding: '1rem',
            borderRadius: '6px',
            border: '1px solid #b0d4f1',
            marginTop: '0.5rem'
          }}>
            <strong style={{ color: colors.darkNavy, display: 'block', marginBottom: '1rem' }}>
              📸 Requested Images ({imageUrls.length}) - Preview Only
            </strong>
            <div style={{
              padding: '1rem',
              backgroundColor: '#fff3cd',
              borderRadius: '8px',
              border: '1px solid #ffeaa7',
              marginBottom: '1rem',
              fontSize: '0.9rem',
              color: '#856404'
            }}>
              ℹ️ These are user-submitted images for reference. Upload new permanent images below.
            </div>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
              gap: '1rem' 
            }}>
              {imageUrls.map((imageUrl, index) => (
                <div key={index} style={{ 
                  border: '2px solid #ffeaa7', 
                  borderRadius: '12px', 
                  overflow: 'hidden',
                  boxShadow: '0 4px 8px rgba(0,0,0,0.1)' 
                }}>
                  <img 
                    src={imageUrl} 
                    alt={`Requested Image ${index + 1}`}
                    style={{ width: '100%', height: '150px', objectFit: 'cover' }}
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.innerHTML = '<p style="padding: 1rem; text-align: center; color: #666;">Image failed to load</p>';
                    }}
                  />
                  <div style={{ padding: '1rem', backgroundColor: '#f8f9fa' }}>
                    <button
                      onClick={() => window.open(imageUrl, '_blank')}
                      style={{
                        backgroundColor: '#6c757d',
                        color: 'white',
                        border: 'none',
                        padding: '0.5rem 0.7rem',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.8rem'
                      }}
                      title="View in new tab"
                    >
                      🔗 View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      } else {
        return (
          <div style={{ 
            margin: '0.5rem 0', 
            color: colors.mediumGray, 
            lineHeight: '1.5',
            backgroundColor: 'white',
            padding: '0.8rem',
            borderRadius: '5px',
            border: '1px solid #e0e0e0',
            fontFamily: 'monospace',
            fontSize: '0.9rem'
          }}>
            No images provided
          </div>
        );
      }
    } else {
      return (
        <div style={{ 
          margin: '0.5rem 0', 
          color: colors.mediumGray, 
          lineHeight: '1.5',
          backgroundColor: 'white',
          padding: '0.8rem',
          borderRadius: '5px',
          border: '1px solid #e0e0e0',
          fontFamily: 'monospace',
          fontSize: '0.9rem'
        }}>
          {request.newValue || 'No value provided'}
        </div>
      );
    }
  };

  const renderEditForm = (request) => {
    switch (request.fieldToUpdate) {
      case 'Business Name':
        return (
          <EditFormField
            label="New Business Name"
            field="name"
            placeholder="Enter new business name"
            required
          />
        );

      case 'About/Description':
        return (
          <EditFormField
            label="New Description"
            field="about"
            type="textarea"
            placeholder="Enter new business description"
            rows={4}
            required
          />
        );

      case 'Address':
        return (
          <EditFormField
            label="New Address"
            field="address"
            type="textarea"
            placeholder="Enter new business address"
            rows={3}
            required
          />
        );

      case 'Contact Number':
        return (
          <EditFormField
            label="New Contact Number"
            field="contact"
            type="tel"
            placeholder="712345678"
            required
          />
        );

      case 'WhatsApp Number':
        return (
          <EditFormField
            label="New WhatsApp Number"
            field="whatsapp"
            type="tel"
            placeholder="712345678"
            required
          />
        );

      case 'Email':
        return (
          <EditFormField
            label="New Email"
            field="email"
            type="email"
            placeholder="business@example.com"
            required
          />
        );

      case 'Category':
        return (
          <EditFormField
            label="New Category"
            field="category"
            type="select"
            required
            options={categories}
            isLoading={categoriesLoading}
          />
        );

      case 'Location':
        return (
          <div>
            <EditFormField
              label="New Location"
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
              options={districts}
            />
          </div>
        );

      case 'District':
        return (
          <EditFormField
            label="New District"
            field="district"
            type="select"
            required
            options={districts}
          />
        );

      case 'Facebook Page':
        return (
          <EditFormField
            label="New Facebook Page"
            field="facebook"
            type="url"
            placeholder="https://facebook.com/your-page"
            required
          />
        );

      case 'Website':
        return (
          <EditFormField
            label="New Website"
            field="website"
            type="url"
            placeholder="https://your-website.com"
            required
          />
        );

      case 'Location URL':
        return (
          <EditFormField
            label="New Location URL"
            field="locationUrl"
            type="url"
            placeholder="https://maps.google.com/..."
            required
          />
        );

      case 'Operating Hours':
        return <OperatingHoursEdit />;

      default:
        return (
          <EditFormField
            label="New Value"
            field="customChange"
            type="textarea"
            placeholder="Enter the new value..."
            required
          />
        );
    }
  };

  const UpdateRequestCard = ({ request, index }) => {
    const isProcessing = processingIds.has(request.id);
    const isExpanded = expandedRequests.has(request.id);
    const isEditing = editingRequest === request.id;
    const adminImagesForRequest = adminImages[request.id];
    const hasAdminImages = adminImagesForRequest && Array.isArray(adminImagesForRequest) && adminImagesForRequest.length > 0;

    // Check if category or location is new
    const categoryIsNew = !categoriesLoading && request.fieldToUpdate === 'Category' && isNewCategory(request.newValue);
    const locationIsNew = !locationsLoading && request.fieldToUpdate === 'Location' && (() => {
      try {
        const locationData = JSON.parse(request.newValue);
        return isNewLocation(locationData.location);
      } catch {
        return isNewLocation(request.newValue);
      }
    })();
    
    return (
      <div style={{ 
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '15px',
        boxShadow: '0 8px 25px rgba(0,0,0,0.1)',
        marginBottom: '2rem',
        border: `3px solid ${request.businessExists ? '#28a745' : '#dc3545'}`,
        position: 'relative'
      }}>
        {/* Card Number */}
        <div style={{
          position: 'absolute',
          top: '-15px',
          left: '20px',
          backgroundColor: request.businessExists ? '#28a745' : '#dc3545',
          color: 'white',
          padding: '0.5rem 1rem',
          borderRadius: '20px',
          fontWeight: 'bold',
          fontSize: '1rem',
          boxShadow: '0 4px 8px rgba(0,0,0,0.2)'
        }}>
          #{index + 1}
        </div>

        {/* Header Section */}
        <div style={{ 
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '1.5rem',
          marginTop: '1rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
            <h3 style={{ 
              color: colors.darkNavy, 
              margin: '0 0 0.5rem 0',
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}>
              {request.businessName}
            </h3>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{
                backgroundColor: request.businessExists ? '#d4edda' : '#f8d7da',
                color: request.businessExists ? '#155724' : '#721c24',
                padding: '0.3rem 0.8rem',
                borderRadius: '15px',
                fontSize: '0.8rem',
                fontWeight: '500'
              }}>
                {request.businessExists ? '✓ Business Found' : '✗ Business Not Found'}
              </div>
              <div style={{
                backgroundColor: '#e8f4ff',
                color: colors.mediumBlue,
                padding: '0.3rem 0.8rem',
                borderRadius: '15px',
                fontSize: '0.8rem',
                fontWeight: '500'
              }}>
                📅 {formatDate(request.requestedAt)}
              </div>
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <strong style={{ color: colors.darkNavy }}>Business ID:</strong> 
              <span style={{ 
                marginLeft: '0.5rem',
                color: colors.mediumBlue,
                fontWeight: '500'
              }}>
                {request.businessId}
              </span>
            </div>
            <div style={{ marginTop: '0.3rem' }}>
              <strong style={{ color: colors.darkNavy }}>Update Field:</strong> 
              <span style={{ 
                marginLeft: '0.5rem',
                backgroundColor: colors.mediumBlue,
                color: 'white',
                padding: '0.2rem 0.6rem',
                borderRadius: '12px',
                fontSize: '0.8rem',
                fontWeight: '500'
              }}>
                {request.fieldToUpdate}
                {(categoryIsNew || locationIsNew) && (
                  <span style={{
                    marginLeft: '0.3rem',
                    backgroundColor: '#ff6b35',
                    padding: '0.1rem 0.4rem',
                    borderRadius: '8px',
                    fontSize: '0.7rem',
                    animation: 'pulse 2s infinite'
                  }}>
                    NEW
                  </span>
                )}
              </span>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
            <button
              onClick={() => toggleRequestExpansion(request.id)}
              style={{ 
                backgroundColor: colors.mediumBlue,
                color: 'white',
                border: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: '500'
              }}
            >
              {isExpanded ? '▲ Collapse' : '▼ View Details'}
            </button>
            
            {!isEditing && request.businessExists && (
              <button
                onClick={() => startEditing(request)}
                style={{
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  fontWeight: '500'
                }}
                title="Edit update details"
              >
                Edit
              </button>
            )}
          </div>
        </div>

        {/* User's Requested Value */}
        <div style={{ 
          backgroundColor: '#f8f9ff',
          padding: '1rem',
          borderRadius: '8px',
          border: `1px solid ${colors.lightBlue}`,
          marginBottom: '1rem'
        }}>
          <strong style={{ color: colors.darkNavy, display: 'block', marginBottom: '0.5rem' }}>
            📝 User's Requested Value:
          </strong>
          {renderRequestedValue(request)}
        </div>

        {/* Current Value Display */}
        {request.businessData && (
          <div style={{ 
            backgroundColor: '#f0f8ff',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #b0d4f1',
            marginBottom: '1rem'
          }}>
            <strong style={{ color: colors.darkNavy, display: 'block', marginBottom: '0.5rem' }}>
              📋 Current Value in System:
            </strong>
            <div style={{ 
              margin: '0', 
              color: colors.mediumGray, 
              lineHeight: '1.5',
              backgroundColor: 'white',
              padding: '0.8rem',
              borderRadius: '5px',
              border: '1px solid #e0e0e0',
              fontFamily: 'monospace',
              fontSize: '0.9rem'
            }}>
              {(() => {
                const fieldKey = fieldMappings[request.fieldToUpdate];
                let currentValue = request.businessData[fieldKey];
                
                if (request.fieldToUpdate === 'Operating Hours') {
                  if (request.businessData.Always_Open) {
                    return 'Always Open (24/7)';
                  } else if (request.businessData.Operating_Times) {
                    return JSON.stringify(request.businessData.Operating_Times, null, 2);
                  } else {
                    return 'No operating hours set';
                  }
                } else if (request.fieldToUpdate === 'Business Images') {
                  if (Array.isArray(currentValue) && currentValue.length > 0) {
                    return `${currentValue.length} image(s) currently stored`;
                  } else {
                    return 'No images currently stored';
                  }
                }
                
                return currentValue || 'No current value';
              })()}
            </div>
          </div>
        )}

        {/* Expanded Business Details */}
        {isExpanded && request.businessData && (
          <div style={{ 
            backgroundColor: '#fff8e1',
            padding: '1rem',
            borderRadius: '8px',
            border: '1px solid #ffcc02',
            marginBottom: '1rem'
          }}>
            <strong style={{ color: colors.darkNavy, display: 'block', marginBottom: '1rem' }}>
              📋 Complete Business Information:
            </strong>
            <div style={{ 
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '1rem',
              fontSize: '0.9rem'
            }}>
              <div>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Name:</strong> {request.businessData.name || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Category:</strong> {request.businessData.category || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>District:</strong> {request.businessData.district || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Location:</strong> {request.businessData.location || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Contact:</strong> {request.businessData.contact || 'N/A'}
                </p>
              </div>
              <div>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Email:</strong> {request.businessData.email || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>WhatsApp:</strong> {request.businessData.whatsapp || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Website:</strong> {request.businessData.website || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Facebook:</strong> {request.businessData.facebook || 'N/A'}
                </p>
                <p style={{ margin: '0.25rem 0', color: colors.mediumGray }}>
                  <strong>Images:</strong> {Array.isArray(request.businessData.imageUrl) ? 
                    `${request.businessData.imageUrl.length} image(s)` : 'None'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Edit Mode */}
        {isEditing && request.businessExists && (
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
                Editing Update Details
              </h4>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => saveEdit(request.id)}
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
                  Cancel
                </button>
              </div>
            </div>

            {renderEditForm(request)}
          </div>
        )}

        {/* Image Upload Section - For Business Images updates only */}
        {request.fieldToUpdate === 'Business Images' && request.businessExists && (
          <div style={{ marginBottom: '2rem' }}>
            <h4 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>
              New Business Images (Required) *
            </h4>
            <div style={{
              padding: '1.5rem',
              border: hasAdminImages ? '2px solid #28a745' : '2px dashed #dc3545',
              borderRadius: '12px',
              backgroundColor: hasAdminImages ? '#f8fff8' : '#fff8f8'
            }}>
              <div style={{
                marginBottom: '1rem',
                padding: '1rem',
                backgroundColor: hasAdminImages ? '#d4edda' : '#f8d7da',
                borderRadius: '8px',
                color: hasAdminImages ? '#155724' : '#721c24',
                fontSize: '0.9rem',
                fontWeight: '500'
              }}>
                {hasAdminImages ? 
                  `✅ ${adminImagesForRequest.length} new image(s) uploaded. These will replace the current business images.` :
                  '⚠️ Required: Upload new images to replace the current business images.'
                }
              </div>
              
              <ImageUpload
                images={Array.isArray(adminImages[request.id]) ? adminImages[request.id] : []}
                setImages={(images) => handleAdminImageChange(request.id, images)}
                maxImages={5}
                businessId={request.id}
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          justifyContent: 'flex-end',
          marginTop: '2rem',
          paddingTop: '1.5rem',
          borderTop: '2px solid #f0f0f0',
          flexWrap: 'wrap'
        }}>
          <button
            onClick={() => handleRejectUpdate(request)}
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
          
          {request.businessExists ? (
          <button
            onClick={() => handleApproveUpdate(request)}
            disabled={
              isProcessing || 
              (request.fieldToUpdate === 'Business Images' && !hasAdminImages) ||
              (categoryIsNew || locationIsNew) // ADD THIS LINE
            }
            style={{
              backgroundColor: isProcessing ? '#cccccc' : 
                            (request.fieldToUpdate === 'Business Images' && !hasAdminImages) ? '#6c757d' :
                            (categoryIsNew || locationIsNew) ? '#6c757d' : '#28a745', // ADD THIS CONDITION
              color: 'white',
              border: 'none',
              padding: '1rem 2rem',
              borderRadius: '8px',
              cursor: isProcessing || 
                    (request.fieldToUpdate === 'Business Images' && !hasAdminImages) ||
                    (categoryIsNew || locationIsNew) ? 'not-allowed' : 'pointer', // ADD THIS CONDITION
              fontWeight: '600',
              fontSize: '1rem',
              transition: 'background-color 0.2s'
            }}
            title={
              (request.fieldToUpdate === 'Business Images' && !hasAdminImages) ? 'Please upload new images first' :
              (categoryIsNew || locationIsNew) ? `This ${request.fieldToUpdate.toLowerCase()} is new. Please edit the request first.` :
              'Approve update'
            }
          >
            {isProcessing ? '⏳ Processing...' : 
            (request.fieldToUpdate === 'Business Images' && !hasAdminImages) ? '📷 Upload Images First' :
            (categoryIsNew || locationIsNew) ? `Edit ${request.fieldToUpdate} First` : // ADD THIS LINE
            'Approve Update'}
          </button>

          ) : (
            <div style={{ 
              backgroundColor: '#f8d7da',
              color: '#721c24',
              padding: '1rem 2rem',
              borderRadius: '8px',
              fontSize: '1rem',
              fontWeight: '500',
              textAlign: 'center'
            }}>
              Cannot update: Business not found
            </div>
          )}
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
            <h2 style={{ color: colors.darkNavy, margin: '0' }}>Loading update requests...</h2>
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
            .update-business-request-main {
              padding: 1.5rem !important;
            }
            .update-request-card {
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
      
      <main className="update-business-request-main" style={{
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
              Business Update Requests Dashboard
            </h1>
            <p style={{ 
              color: colors.mediumGray, 
              fontSize: '1.2rem',
              marginBottom: '2rem',
              lineHeight: '1.5'
            }}>
              Review and approve business information update requests from users. 
              For image updates, upload new permanent images that will replace the current ones.
              Edit update details before approval if needed.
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
                📊 Total Update Requests: {updateRequests.length}
              </div>
              <div style={{
                backgroundColor: '#28a745',
                color: 'white',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(40,167,69,0.3)'
              }}>
                Valid Requests: {updateRequests.filter(r => r.businessExists).length}
              </div>
              <div style={{
                backgroundColor: '#dc3545',
                color: 'white',
                padding: '1rem 1.5rem',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(220,53,69,0.3)'
              }}>
                Invalid Requests: {updateRequests.filter(r => !r.businessExists).length}
              </div>
            </div>
          </div>

          {updateRequests.length === 0 ? (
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
                No Update Requests
              </h3>
              <p style={{ fontSize: '1.1rem' }}>
                There are no business update requests waiting for review at the moment.
                New update submissions will appear here for approval.
              </p>
            </div>
          ) : (
            <div>
              {updateRequests.map((request, index) => (
                <UpdateRequestCard
                  key={request.id}
                  request={request}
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

export default UpdateBusinessRequest;