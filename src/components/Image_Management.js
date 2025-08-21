// components/Image_Management.js
import React, { useState, useEffect } from 'react';
import { getStorage, ref, listAll, getDownloadURL, deleteObject, getMetadata } from 'firebase/storage';
import { colors } from '../utils/colors';

const ImageManagement = ({ isOpen, onClose }) => {
  // Image Management States
  const [images, setImages] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState(null);
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [folders, setFolders] = useState([]);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'

  const storage = getStorage();

  useEffect(() => {
    if (isOpen) {
      fetchImages();
    }
  }, [isOpen]);

  const fetchImages = async () => {
    try {
      setLoadingImages(true);
      const storageRef = ref(storage);
      
      const imageData = [];
      const folderSet = new Set(['all']);

      // Recursive function to get all images from all nested folders
      const fetchImagesFromRef = async (reference, currentPath = '') => {
        try {
          const result = await listAll(reference);
          
          // Process all files in current directory
          for (const itemRef of result.items) {
            try {
              // Only process image files
              if (isImageFile(itemRef.name)) {
                const downloadURL = await getDownloadURL(itemRef);
                const metadata = await getMetadata(itemRef);
                
                // Determine folder name
                const folderName = currentPath || 'root';
                folderSet.add(folderName);

                imageData.push({
                  id: itemRef.fullPath,
                  name: itemRef.name,
                  fullPath: itemRef.fullPath,
                  downloadURL: downloadURL,
                  size: metadata.size,
                  contentType: metadata.contentType,
                  timeCreated: metadata.timeCreated,
                  updated: metadata.updated,
                  folder: folderName
                });
              }
            } catch (error) {
              console.error('Error processing image:', itemRef.fullPath, error);
            }
          }

          // Process all subdirectories recursively
          for (const folderRef of result.prefixes) {
            const subFolderPath = currentPath ? `${currentPath}/${folderRef.name}` : folderRef.name;
            await fetchImagesFromRef(folderRef, subFolderPath);
          }
        } catch (error) {
          console.error('Error fetching from reference:', currentPath, error);
        }
      };

      // Start fetching from root
      await fetchImagesFromRef(storageRef);

      // Sort images by creation date (newest first)
      imageData.sort((a, b) => new Date(b.timeCreated) - new Date(a.timeCreated));
      
      setImages(imageData);
      setFolders(Array.from(folderSet).sort());
      console.log('Images loaded:', imageData.length);
      console.log('Folders found:', Array.from(folderSet));
    } catch (error) {
      console.error('Error fetching images:', error);
      alert('Error loading images: ' + error.message);
    } finally {
      setLoadingImages(false);
    }
  };

  // Helper function to check if a file is an image
  const isImageFile = (fileName) => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.ico'];
    const extension = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
    return imageExtensions.includes(extension);
  };

  const handleDeleteImage = async (imageId, imageName) => {
    console.log('Attempting to delete image:', imageId, imageName);

    const isConfirmed = window.confirm(
      `Are you sure you want to permanently delete the image "${imageName}"?\n\nThis action cannot be undone and will affect any businesses using this image.`
    );

    if (!isConfirmed) {
      console.log('Image deletion cancelled by user.');
      return;
    }

    setDeletingImageId(imageId);

    try {
      // Get a reference to the file
      const imageRef = ref(storage, imageId);
      
      // Delete the file
      await deleteObject(imageRef);

      console.log('Successfully deleted image from Storage:', imageId);
      alert(`Image "${imageName}" has been deleted successfully.`);

      // Refresh the list of images
      await fetchImages();

    } catch (error) {
      console.error('Error deleting image:', error);
      alert(`Failed to delete image. Error: ${error.message}`);
    } finally {
      // Reset the deleting state
      setDeletingImageId(null);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredImages = selectedFolder === 'all' 
    ? images 
    : images.filter(image => image.folder === selectedFolder);

  const handleClose = () => {
    // Reset states when closing
    setSelectedFolder('all');
    setViewMode('grid');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .image-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 1rem;
          }
          .image-list {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
          }
          @media (max-width: 768px) {
            .image-grid {
              grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
              gap: 0.8rem;
            }
          }
        `}
      </style>

      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '15px',
          maxWidth: '1200px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)'
        }}>
          {/* Modal Header */}
          <div style={{
            padding: '1.5rem',
            borderBottom: '2px solid #f0f0f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            position: 'sticky',
            top: 0,
            backgroundColor: 'white',
            zIndex: 1
          }}>
            <h2 style={{ color: colors.darkNavy, margin: 0 }}>
              Image Management
            </h2>
            <button
              onClick={handleClose}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.5rem',
                cursor: 'pointer',
                color: colors.mediumGray,
                padding: '0.5rem',
                borderRadius: '50%'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#f0f0f0'}
              onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
            >
              ✕
            </button>
          </div>

          {/* Controls */}
          <div style={{
            padding: '1rem 1.5rem',
            borderBottom: '1px solid #e0e0e0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            position: 'sticky',
            top: '73px',
            backgroundColor: 'white',
            zIndex: 1
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {/* Folder Filter */}
              <div>
                <label style={{ marginRight: '0.5rem', fontWeight: '500', color: colors.darkNavy }}>
                  Folder:
                </label>
                <select
                  value={selectedFolder}
                  onChange={(e) => setSelectedFolder(e.target.value)}
                  style={{
                    padding: '0.5rem',
                    border: '2px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    outline: 'none'
                  }}
                >
                  {folders.map(folder => (
                    <option key={folder} value={folder}>
                      {folder === 'all' ? 'All Folders' : folder}
                      {folder !== 'all' && ` (${images.filter(img => img.folder === folder).length})`}
                    </option>
                  ))}
                </select>
              </div>

              {/* View Mode Toggle */}
              <div style={{ display: 'flex', border: '2px solid #ddd', borderRadius: '8px' }}>
                <button
                  onClick={() => setViewMode('grid')}
                  style={{
                    padding: '0.5rem 1rem',
                    border: 'none',
                    backgroundColor: viewMode === 'grid' ? colors.mediumBlue : 'white',
                    color: viewMode === 'grid' ? 'white' : colors.darkNavy,
                    cursor: 'pointer',
                    borderRadius: '6px 0 0 6px',
                    fontSize: '0.9rem'
                  }}
                >
                  🔲 Grid
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  style={{
                    padding: '0.5rem 1rem',
                    border: 'none',
                    backgroundColor: viewMode === 'list' ? colors.mediumBlue : 'white',
                    color: viewMode === 'list' ? 'white' : colors.darkNavy,
                    cursor: 'pointer',
                    borderRadius: '0 6px 6px 0',
                    fontSize: '0.9rem'
                  }}
                >
                  📋 List
                </button>
              </div>
            </div>

            {/* Stats */}
            <div style={{ fontSize: '0.9rem', color: colors.mediumGray }}>
              Showing {filteredImages.length} of {images.length} images
            </div>
          </div>

          {/* Modal Content */}
          <div style={{ padding: '1.5rem' }}>
            {loadingImages ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <div style={{
                  width: '50px',
                  height: '50px',
                  border: '4px solid #f3f3f3',
                  borderTop: '4px solid ' + colors.mediumBlue,
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  margin: '0 auto 1rem'
                }}></div>
                <p style={{ color: colors.mediumGray, fontSize: '1.1rem' }}>Loading images...</p>
              </div>
            ) : filteredImages.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem', color: colors.mediumGray }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🖼️</div>
                <h3 style={{ color: colors.darkNavy, marginBottom: '1rem' }}>
                  {images.length === 0 ? 'No Images Found' : 'No Images in Selected Folder'}
                </h3>
                <p style={{ marginBottom: '1.5rem', fontSize: '1.1rem' }}>
                  {images.length === 0 
                    ? 'There are no images in your Firebase Storage yet.'
                    : `No images found in the "${selectedFolder}" folder.`}
                </p>
                {loadingImages === false && images.length === 0 && (
                  <button
                    onClick={fetchImages}
                    style={{
                      backgroundColor: colors.mediumBlue,
                      color: 'white',
                      border: 'none',
                      padding: '0.8rem 1.5rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontWeight: '500'
                    }}
                  >
                    🔄 Refresh
                  </button>
                )}
              </div>
            ) : (
              <div className={viewMode === 'grid' ? 'image-grid' : 'image-list'}>
                {filteredImages.map(image => (
                  <div
                    key={image.id}
                    style={{
                      border: '2px solid #e0e0e0',
                      borderRadius: '12px',
                      padding: viewMode === 'grid' ? '1rem' : '1.5rem',
                      backgroundColor: 'white',
                      transition: 'all 0.2s ease',
                      display: viewMode === 'list' ? 'flex' : 'block',
                      alignItems: viewMode === 'list' ? 'center' : 'unset',
                      gap: viewMode === 'list' ? '1.5rem' : 'unset'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)'}
                    onMouseOut={(e) => e.currentTarget.style.boxShadow = 'none'}
                  >
                    {/* Image */}
                    <div style={{ 
                      flexShrink: 0,
                      width: viewMode === 'list' ? '120px' : '100%',
                      height: viewMode === 'list' ? '120px' : '150px',
                      marginBottom: viewMode === 'grid' ? '1rem' : 0
                    }}>
                      <img
                        src={image.downloadURL}
                        alt={image.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '2px solid #f0f0f0'
                        }}
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                      <div style={{
                        display: 'none',
                        width: '100%',
                        height: '100%',
                        backgroundColor: '#f8f9fa',
                        border: '2px dashed #dee2e6',
                        borderRadius: '8px',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: colors.mediumGray,
                        fontSize: '2rem'
                      }}>
                        ❌
                      </div>
                    </div>

                    {/* Image Info */}
                    <div style={{ 
                      flex: viewMode === 'list' ? 1 : 'unset',
                      minWidth: 0
                    }}>
                      <h4 style={{
                        margin: '0 0 0.5rem 0',
                        color: colors.darkNavy,
                        fontSize: viewMode === 'grid' ? '0.9rem' : '1.1rem',
                        fontWeight: '600',
                        wordBreak: 'break-all'
                      }}>
                        {image.name}
                      </h4>
                      
                      <div style={{ 
                        display: 'flex', 
                        flexDirection: viewMode === 'grid' ? 'column' : 'row',
                        gap: viewMode === 'grid' ? '0.3rem' : '1rem',
                        marginBottom: '1rem'
                      }}>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '0.8rem', 
                          color: colors.mediumGray,
                          backgroundColor: '#f8f9fa',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          display: 'inline-block'
                        }}>
                          📁 {image.folder}
                        </p>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '0.8rem', 
                          color: colors.mediumGray,
                          backgroundColor: '#f8f9fa',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          display: 'inline-block'
                        }}>
                          📦 {formatFileSize(image.size)}
                        </p>
                        <p style={{ 
                          margin: 0, 
                          fontSize: '0.8rem', 
                          color: colors.mediumGray,
                          backgroundColor: '#f8f9fa',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          display: 'inline-block'
                        }}>
                          📅 {formatDate(image.timeCreated)}
                        </p>
                      </div>

                      {viewMode === 'list' && (
                        <p style={{
                          margin: '0 0 0.5rem 0',
                          fontSize: '0.75rem',
                          color: colors.mediumGray,
                          fontFamily: 'monospace',
                          backgroundColor: '#f0f0f0',
                          padding: '0.3rem 0.6rem',
                          borderRadius: '4px',
                          wordBreak: 'break-all'
                        }}>
                          📂 {image.fullPath}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div style={{
                      display: 'flex',
                      flexDirection: viewMode === 'grid' ? 'column' : 'row',
                      gap: '0.5rem',
                      flexShrink: 0
                    }}>
                      {/* View Image Button */}
                      <a
                        href={image.downloadURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-block',
                          backgroundColor: colors.mediumBlue,
                          color: 'white',
                          border: 'none',
                          padding: '0.6rem 1rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          fontWeight: '500',
                          textAlign: 'center',
                          textDecoration: 'none',
                          transition: 'background-color 0.2s ease'
                        }}
                        onMouseOver={(e) => e.target.style.backgroundColor = '#0056b3'}
                        onMouseOut={(e) => e.target.style.backgroundColor = colors.mediumBlue}
                      >
                        View
                      </a>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDeleteImage(image.id, image.name)}
                        disabled={deletingImageId === image.id}
                        style={{
                          backgroundColor: deletingImageId === image.id ? '#6c757d' : '#dc3545',
                          color: 'white',
                          border: 'none',
                          padding: '0.6rem 1rem',
                          borderRadius: '6px',
                          cursor: deletingImageId === image.id ? 'not-allowed' : 'pointer',
                          fontSize: '0.8rem',
                          fontWeight: '500',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.3rem',
                          opacity: deletingImageId === image.id ? 0.6 : 1,
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          if (deletingImageId !== image.id) {
                            e.target.style.backgroundColor = '#c82333';
                          }
                        }}
                        onMouseOut={(e) => {
                          if (deletingImageId !== image.id) {
                            e.target.style.backgroundColor = '#dc3545';
                          }
                        }}
                      >
                        {deletingImageId === image.id ? (
                          <>
                            <div style={{ 
                              width: '12px',
                              height: '12px',
                              border: '2px solid #ffffff',
                              borderTop: '2px solid transparent',
                              borderRadius: '50%',
                              animation: 'spin 1s linear infinite'
                            }}></div>
                            Deleting...
                          </>
                        ) : (
                          <>
                            Delete
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default ImageManagement;