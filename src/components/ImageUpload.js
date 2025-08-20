// components/ImageUpload.js
import React, { useState } from 'react';
import { ref, uploadBytes, deleteObject, getDownloadURL } from 'firebase/storage';
import { storage } from '../configs/FirebaseConfigs.js';
import { colors } from '../utils/colors.js';

const ImageUpload = ({ 
  images, 
  setImages, 
  validationErrors, 
  setValidationErrors,
  maxImages = 1, // Changed default to 1 for permanent images
  businessId = null // For admin uploads, we can pass businessId directly
}) => {
  const [uploading, setUploading] = useState(false);

  // Validate image file
  const validateImage = (file) => {
    const errors = [];
    
    // Check file type
    if (!file.type.startsWith('image/')) {
      errors.push('Please select only image files');
    }
    
    // Check file size (5MB = 5 * 1024 * 1024 bytes)
    if (file.size > 5 * 1024 * 1024) {
      errors.push('Image size must be less than 5MB');
    }
    
    return errors;
  };

  // Handle file selection with immediate upload for admin
  const handleFileSelect = async (event) => {
    const files = Array.from(event.target.files);
    
    // Check maximum images limit
    const currentImages = Array.isArray(images) ? images : [];
    if (currentImages.length + files.length > maxImages) {
      alert(`You can upload maximum ${maxImages} image${maxImages > 1 ? 's' : ''}. Currently you have ${currentImages.length} image${currentImages.length !== 1 ? 's' : ''}.`);
      return;
    }

    // If maxImages is 1, replace existing image
    if (maxImages === 1 && currentImages.length > 0) {
      // Remove existing image first
      await removeImage(currentImages[0].id);
    }

    setUploading(true);
    
    try {
      const newImages = [];
      
      for (const file of files) {
        // Validate each file
        const fileErrors = validateImage(file);
        if (fileErrors.length > 0) {
          alert(`Error with file ${file.name}: ${fileErrors.join(', ')}`);
          continue;
        }

        // If businessId is provided (admin upload), upload immediately
        if (businessId) {
          try {
            const uploadedImage = await uploadSingleImage(file, businessId);
            newImages.push(uploadedImage);
          } catch (uploadError) {
            console.error('Error uploading image:', uploadError);
            alert(`Failed to upload ${file.name}: ${uploadError.message}`);
          }
        } else {
          // For regular business submission, just store file for later upload
          const imageObject = {
            id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            file: file,
            name: file.name,
            size: file.size,
            preview: URL.createObjectURL(file),
            uploaded: false,
            storageRef: null,
            downloadURL: null
          };
          
          newImages.push(imageObject);
        }

        // If maxImages is 1, break after first successful upload
        if (maxImages === 1 && newImages.length === 1) {
          break;
        }
      }
      
      if (newImages.length > 0) {
        if (maxImages === 1) {
          // Replace existing images
          setImages(newImages);
        } else {
          // Add to existing images
          setImages(prev => {
            const previousImages = Array.isArray(prev) ? prev : [];
            return [...previousImages, ...newImages];
          });
        }
        
        // Clear validation errors if any
        if (validationErrors?.images) {
          setValidationErrors(prev => ({
            ...prev,
            images: undefined
          }));
        }
      }
      
    } catch (error) {
      console.error('Error processing images:', error);
      alert('Error processing images. Please try again.');
    } finally {
      setUploading(false);
      // Clear the input value to allow selecting the same file again
      event.target.value = '';
    }
  };

  // Upload single image immediately (for admin use)
  const uploadSingleImage = async (file, busId) => {
    if (!busId) {
      throw new Error('Business ID is required for immediate upload');
    }

    // Generate unique filename with business prefix
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substr(2, 9);
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `permanent_${busId}_${timestamp}_${randomId}_${baseName}.${fileExtension}`;
    
    // Create storage path for permanent images
    const storagePath = `business-images/permanent/${fileName}`;
    const imageRef = ref(storage, storagePath);
    
    console.log(`Uploading permanent image to path: ${storagePath}`);
    
    // Upload metadata
    const metadata = {
      contentType: file.type || 'image/jpeg',
      customMetadata: {
        businessId: busId,
        originalName: file.name,
        uploadTime: new Date().toISOString(),
        imageType: 'permanent'
      }
    };
    
    // Upload file to Firebase Storage
    const uploadResult = await uploadBytes(imageRef, file, metadata);
    console.log(`Permanent image upload completed for ${fileName}`);
    
    // Get download URL
    const downloadURL = await getDownloadURL(imageRef);
    console.log(`Download URL obtained: ${downloadURL}`);
    
    // Create image object
    return {
      id: `img_${timestamp}_${randomId}`,
      file: file,
      name: file.name,
      size: file.size,
      preview: URL.createObjectURL(file),
      uploaded: true,
      storageRef: imageRef,
      downloadURL: downloadURL,
      fileName: fileName,
      storagePath: storagePath,
      imageType: 'permanent'
    };
  };

  // Remove image
  const removeImage = async (imageId) => {
    try {
      const currentImages = Array.isArray(images) ? images : [];
      const imageToRemove = currentImages.find(img => img.id === imageId);
      
      if (imageToRemove) {
        // Clean up preview URL
        if (imageToRemove.preview) {
          URL.revokeObjectURL(imageToRemove.preview);
        }
        
        // If image was uploaded to Firebase, delete it
        if (imageToRemove.uploaded && imageToRemove.storageRef) {
          try {
            await deleteObject(imageToRemove.storageRef);
            console.log('Permanent image deleted from Firebase Storage');
          } catch (deleteError) {
            console.error('Error deleting image from storage:', deleteError);
            // Continue with removal from state even if Firebase deletion fails
          }
        }
        
        // Remove from state
        setImages(prev => {
          const prevImages = Array.isArray(prev) ? prev : [];
          return prevImages.filter(img => img.id !== imageId);
        });
      }
    } catch (error) {
      console.error('Error removing image:', error);
      alert('Error removing image. Please try again.');
    }
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div style={{ marginBottom: '2rem' }}>
      {/* Upload Button */}
      {Array.isArray(images) && images.length < maxImages && (
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{
            display: 'inline-block',
            padding: '1rem 2rem',
            backgroundColor: uploading ? '#cccccc' : colors.lightBlue,
            color: 'white',
            borderRadius: '8px',
            cursor: uploading ? 'not-allowed' : 'pointer',
            fontSize: '1rem',
            fontWeight: '600',
            transition: 'background-color 0.3s',
            opacity: uploading ? 0.7 : 1
          }}>
            {uploading ? '⏳ Uploading...' : maxImages === 1 ? '📷 Upload Permanent Image' : '+ Add Images'}
            <input
              type="file"
              multiple={maxImages > 1}
              accept="image/*"
              onChange={handleFileSelect}
              disabled={uploading}
              style={{ display: 'none' }}
            />
          </label>
          <div style={{
            marginTop: '0.5rem',
            fontSize: '0.85rem',
            color: colors.mediumBlue
          }}>
            {Array.isArray(images) ? images.length : 0}/{maxImages} image{maxImages > 1 ? 's' : ''} selected
          </div>
        </div>
      )}

      {/* Images Preview */}
      {Array.isArray(images) && images.length > 0 && (
        <div style={{
          display: maxImages === 1 ? 'block' : 'grid',
          gridTemplateColumns: maxImages === 1 ? 'none' : 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '1rem'
        }}>
          {images.map((image) => (
            <div key={image.id} style={{
              border: `3px solid ${image.uploaded ? '#28a745' : colors.lightBlue}`,
              borderRadius: '12px',
              overflow: 'hidden',
              backgroundColor: 'white',
              position: 'relative',
              maxWidth: maxImages === 1 ? '300px' : 'none',
              margin: maxImages === 1 ? '0 auto' : '0'
            }}>
              {/* Image Preview */}
              <div style={{
                width: '100%',
                height: maxImages === 1 ? '200px' : '150px',
                overflow: 'hidden',
                position: 'relative'
              }}>
                <img
                  src={image.preview}
                  alt={image.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                />
                
                {/* Upload Status Indicator */}
                <div style={{
                  position: 'absolute',
                  top: '0.5rem',
                  right: '0.5rem',
                  backgroundColor: image.uploaded ? '#28a745' : businessId ? '#FF9800' : '#2196F3',
                  color: 'white',
                  padding: '0.3rem 0.6rem',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}>
                  {image.uploaded ? '✅ Uploaded' : businessId ? '⏳ Uploading...' : '📁 Ready'}
                </div>

              </div>
              
              {/* Image Details */}
              <div style={{
                padding: '1rem'
              }}>
                <div style={{
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  color: colors.darkNavy,
                  marginBottom: '0.4rem',
                  wordBreak: 'break-word'
                }}>
                  {image.name.length > 25 ? `${image.name.substring(0, 25)}...` : image.name}
                </div>
                
                <div style={{
                  fontSize: '0.8rem',
                  color: colors.mediumBlue,
                  marginBottom: '0.5rem'
                }}>
                  Size: {formatFileSize(image.size)}
                </div>
                
                {/* Remove Button */}
                <button
                  type="button"
                  onClick={() => removeImage(image.id)}
                  disabled={uploading}
                  style={{
                    width: '100%',
                    padding: '0.7rem',
                    backgroundColor: uploading ? '#cccccc' : '#dc3545',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    transition: 'background-color 0.3s'
                  }}
                  onMouseOver={(e) => {
                    if (!uploading) e.target.style.backgroundColor = '#c82333';
                  }}
                  onMouseOut={(e) => {
                    if (!uploading) e.target.style.backgroundColor = '#dc3545';
                  }}
                >
                  {uploading ? '⏳ Wait...' : 'Remove'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Validation Error */}
      {validationErrors?.images && (
        <div style={{
          color: '#dc3545',
          fontSize: '0.9rem',
          marginTop: '0.5rem',
          padding: '0.8rem',
          backgroundColor: '#f8d7da',
          borderRadius: '6px',
          border: '1px solid #f5c6cb'
        }}>
          ⚠️ {validationErrors.images}
        </div>
      )}

      {/* Guidelines */}
      <div style={{
        marginTop: '1rem',
        padding: '1rem',
        backgroundColor: businessId ? '#f8fff8' : '#f8f9ff',
        borderRadius: '8px',
        border: `1px solid ${businessId ? '#28a745' : colors.lightBlue}`
      }}>
        <h4 style={{
          color: colors.darkNavy,
          margin: '0 0 0.5rem 0',
          fontSize: '1rem',
          fontWeight: '600'
        }}>
          {businessId ? 'Permanent Image Guidelines:' : 'Image Upload Guidelines:'}
        </h4>
        <ul style={{
          margin: 0,
          paddingLeft: '1.2rem',
          color: businessId ? '#155724' : colors.mediumBlue,
          fontSize: '0.9rem',
          lineHeight: '1.5'
        }}>
          <li>{maxImages === 1 ? 'Only 1 image allowed' : `Maximum ${maxImages} images allowed`}</li>
          <li>Each image must be under 5MB</li>
          {businessId ? (
            <>
              <li>This image will be stored permanently</li>
              <li>Choose a high-quality representative image</li>
              <li>Image uploads immediately when selected</li>
            </>
          ) : (
            <>
              <li>Include your business logo for better presentation</li>
              <li>Images will be uploaded when you submit the form</li>
            </>
          )}
          <li>Supported formats: JPG, PNG, GIF, WebP</li>
        </ul>
      </div>
    </div>
  );
};

// Simplified uploadBusinessImages function - now only handles regular business submissions
export const uploadBusinessImages = async (images, businessId) => {
  console.log('=== UPLOAD BUSINESS IMAGES FUNCTION START ===');
  console.log('Input images:', images?.length || 0);
  console.log('Business ID:', businessId);
  
  // Validation checks
  if (!images || !Array.isArray(images) || images.length === 0) {
    console.log('No images provided, returning empty array');
    return [];
  }
  
  if (!businessId || typeof businessId !== 'string') {
    throw new Error('Invalid businessId provided');
  }
  
  if (!storage) {
    throw new Error('Firebase Storage is not initialized');
  }
  
  const uploadedImages = [];
  
  console.log(`Starting sequential upload of ${images.length} images...`);
  
  // Upload images sequentially to avoid overwhelming Firebase
  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    
    try {
      console.log(`Processing image ${i + 1}/${images.length}: ${image.name}`);
      
      // Skip if already uploaded (for admin uploads)
      if (image.uploaded && image.downloadURL) {
        console.log(`Image ${i + 1} already uploaded, using existing URL`);
        uploadedImages.push({
          id: image.id,
          fileName: image.fileName || image.name,
          downloadURL: image.downloadURL,
          originalName: image.name,
          size: image.size,
          uploadTime: new Date().toISOString(),
          businessId: businessId
        });
        continue;
      }
      
      // Validate image object
      if (!image || !image.file) {
        throw new Error(`Image ${i + 1} has no file data`);
      }
      
      if (!(image.file instanceof File)) {
        throw new Error(`Image ${i + 1} file is not a valid File object`);
      }
      
      // Generate unique filename with proper sanitization
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substr(2, 9);
      const fileExtension = image.file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const baseName = image.file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `temp_${businessId}_${timestamp}_${randomId}_${baseName}.${fileExtension}`;
      
      // Create storage path for temporary images
      const storagePath = `business-images/temporary/${fileName}`;
      const imageRef = ref(storage, storagePath);
      
      console.log(`Uploading to path: ${storagePath}`);
      
      // Upload metadata
      const metadata = {
        contentType: image.file.type || 'image/jpeg',
        customMetadata: {
          businessId: businessId,
          originalName: image.file.name,
          uploadTime: new Date().toISOString(),
          imageId: image.id || `img_${i}`,
          imageType: 'temporary'
        }
      };
      
      // Upload file to Firebase Storage
      console.log(`Starting upload for ${fileName}...`);
      const uploadResult = await uploadBytes(imageRef, image.file, metadata);
      console.log(`Upload completed for ${fileName}`);
      
      // Get download URL
      console.log(`Getting download URL for ${fileName}...`);
      const downloadURL = await getDownloadURL(imageRef);
      console.log(`Download URL obtained: ${downloadURL.substring(0, 50)}...`);
      
      // Validate download URL
      if (!downloadURL || typeof downloadURL !== 'string' || !downloadURL.startsWith('https://')) {
        throw new Error(`Invalid download URL for ${fileName}`);
      }
      
      // Create image data object
      const imageData = {
        id: image.id || `img_${i}_${timestamp}`,
        fileName: fileName,
        storagePath: storagePath,
        downloadURL: downloadURL,
        originalName: image.file.name,
        size: image.file.size,
        contentType: image.file.type || 'image/jpeg',
        uploadTime: new Date().toISOString(),
        businessId: businessId,
        storageRef: imageRef,
        uploadIndex: i,
        imageType: 'temporary'
      };
      
      uploadedImages.push(imageData);
      console.log(`✅ Image ${i + 1} processed successfully`);
      
    } catch (uploadError) {
      console.error(`❌ Error uploading image ${i + 1}:`, uploadError);
      
      // Provide specific error messages
      let errorMessage = 'Unknown upload error';
      
      if (uploadError.code) {
        switch (uploadError.code) {
          case 'storage/unauthorized':
            errorMessage = 'Permission denied. Check Firebase Storage security rules.';
            break;
          case 'storage/canceled':
            errorMessage = 'Upload was canceled.';
            break;
          case 'storage/quota-exceeded':
            errorMessage = 'Storage quota exceeded.';
            break;
          case 'storage/invalid-format':
            errorMessage = 'Invalid file format.';
            break;
          case 'storage/retry-limit-exceeded':
            errorMessage = 'Upload failed after multiple retries.';
            break;
          case 'storage/invalid-checksum':
            errorMessage = 'File integrity check failed.';
            break;
          default:
            errorMessage = `Storage error: ${uploadError.code}`;
        }
      } else {
        errorMessage = uploadError.message || 'Upload failed';
      }
      
      // Continue with other images instead of failing completely
      console.warn(`⚠️ Skipping image ${i + 1}: ${errorMessage}`);
    }
  }
  
  console.log(`✅ Upload batch completed: ${uploadedImages.length}/${images.length} successful`);
  
  if (uploadedImages.length === 0) {
    throw new Error('No images were uploaded successfully');
  }
  
  if (uploadedImages.length < images.length) {
    console.warn(`⚠️ Warning: Only ${uploadedImages.length} out of ${images.length} images were uploaded successfully`);
  }
  
  console.log('=== UPLOAD BUSINESS IMAGES FUNCTION END ===');
  
  return uploadedImages;
};

export default ImageUpload;