// components/Category_Management.js
import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, addDoc, updateDoc } from 'firebase/firestore';
import { db } from '../configs/FirebaseConfigs';
import { colors } from '../utils/colors';

const CategoryManagement = ({ isOpen, onClose }) => {
  // Category Management States
  const [activeTab, setActiveTab] = useState('view');
  const [categoryData, setCategoryData] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryImageUrl, setNewCategoryImageUrl] = useState('');
  const [processingCategory, setProcessingCategory] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [searchTerm, setSearchTerm] = useState('');
  
  // Edit form states
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryImageUrl, setEditCategoryImageUrl] = useState('');
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchCategories();
    }
  }, [isOpen]);

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const categoryCollection = collection(db, 'Category');
      const categorySnapshot = await getDocs(categoryCollection);
      
      const categoriesData = categorySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Sort categories by id
      categoriesData.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
      
      setCategoryData(categoriesData);
      console.log('Categories loaded:', categoriesData);
    } catch (error) {
      console.error('Error fetching categories:', error);
      alert('Error loading categories: ' + error.message);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) {
      alert('Category name is required');
      return;
    }

    if (!newCategoryImageUrl.trim()) {
      alert('Please provide an image URL');
      return;
    }

    setProcessingCategory(true);

    try {
      let finalImageUrl = newCategoryImageUrl.trim();

      // Add to Category collection with correct field mapping
      const categoryCollection = collection(db, 'Category');
      const docRef = await addDoc(categoryCollection, {
        name: newCategoryName.trim(), // Store category name in 'name' field
        icon: finalImageUrl, // Store image URL in 'icon' field
        createdAt: new Date(),
        createdBy: 'admin'
      });

      console.log('Category added with ID:', docRef.id);
      alert(`Category "${newCategoryName}" added successfully!`);
      
      // Reset form
      setNewCategoryName('');
      setNewCategoryImageUrl('');
      
      // Refresh categories and switch to view tab
      await fetchCategories();
      setActiveTab('view');
      
    } catch (error) {
      console.error('Error adding category:', error);
      alert(`Error adding category: ${error.message}`);
    } finally {
      setProcessingCategory(false);
    }
  };

  const startEditCategory = (category) => {
    console.log('Starting edit for category:', category);
    setEditingCategory(category.id);
    setEditCategoryName(category.name || 'Unknown Category');
    setEditCategoryImageUrl(category.icon || '');
  };

  const cancelEditCategory = () => {
    console.log('Cancelling edit');
    setEditingCategory(null);
    setEditCategoryName('');
    setEditCategoryImageUrl('');
  };

  const saveEditCategory = async (categoryId) => {
    console.log('Saving category:', categoryId);
    
    if (!editCategoryName.trim()) {
      alert('Category name is required');
      return;
    }

    if (!editCategoryImageUrl.trim()) {
      alert('Image URL is required');
      return;
    }

    setProcessingCategory(true);

    try {
      let finalImageUrl = editCategoryImageUrl.trim();

      const categoryDocRef = doc(db, 'Category', categoryId);
      const updateData = {
        name: editCategoryName.trim(), // Store category name in 'name' field
        icon: finalImageUrl, // Store image URL in 'icon' field
        updatedAt: new Date(),
        updatedBy: 'admin'
      };

      console.log('Updating category with data:', updateData);
      await updateDoc(categoryDocRef, updateData);

      console.log('Category updated successfully');
      alert('Category updated successfully!');
      
      cancelEditCategory();
      await fetchCategories();
      
    } catch (error) {
      console.error('Error updating category:', error);
      alert(`Error updating category: ${error.message}`);
    } finally {
      setProcessingCategory(false);
    }
  };

  const handleDeleteCategory = async (categoryId, categoryName) => {
    console.log('Attempting to delete category:', categoryId, categoryName);

    const isConfirmed = window.confirm(
      `Are you sure you want to permanently delete the category "${categoryName}"?\n\nThis action cannot be undone and may affect businesses using this category.`
    );

    if (!isConfirmed) {
      console.log('Category deletion cancelled by user.');
      return;
    }

    setDeletingCategoryId(categoryId);

    try {
      // Get a reference to the document
      const categoryDocRef = doc(db, 'Category', categoryId);
      
      // Delete the document
      await deleteDoc(categoryDocRef);

      console.log('Successfully deleted category from Firestore:', categoryId);
      alert(`Category "${categoryName}" has been deleted successfully.`);

      // Refresh the list of categories
      await fetchCategories();

    } catch (error) {
      console.error('Error deleting category:', error);
      alert(`Failed to delete category. Error: ${error.message}`);
    } finally {
      // Reset the deleting state
      setDeletingCategoryId(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString.toDate ? dateString.toDate() : dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleClose = () => {
    // Reset all states when closing
    setEditingCategory(null);
    setNewCategoryName('');
    setNewCategoryImageUrl('');
    setEditCategoryName('');
    setEditCategoryImageUrl('');
    setActiveTab('view');
    setViewMode('grid');
    setSearchTerm('');
    onClose();
  };

  if (!isOpen) return null;

  const filteredCategories = categoryData.filter(category =>
    (category.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          .category-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
            gap: 1rem;
          }
          .category-list {
            display: flex;
            flex-direction: column;
            gap: 0.8rem;
          }
          @media (max-width: 768px) {
            .category-grid {
              grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
              gap: 1rem;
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
            <h2 style={{ color: colors.darkNavy, margin: 0, fontSize: '1.5rem', fontWeight: '600' }}>
              Category Management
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
                borderRadius: '50%',
                transition: 'background-color 0.2s ease'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#f0f0f0'}
              onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
            >
              ✕
            </button>
          </div>

          {/* Tabs */}
          <div style={{
            display: 'flex',
            borderBottom: '1px solid #e0e0e0',
            position: 'sticky',
            top: '73px',
            backgroundColor: 'white',
            zIndex: 1
          }}>
            <button
              onClick={() => setActiveTab('view')}
              style={{
                flex: 1,
                padding: '1rem',
                border: 'none',
                backgroundColor: activeTab === 'view' ? colors.lightBlue : 'transparent',
                color: activeTab === 'view' ? colors.darkNavy : colors.mediumGray,
                cursor: 'pointer',
                fontWeight: activeTab === 'view' ? 'bold' : 'normal',
                borderBottom: activeTab === 'view' ? `3px solid ${colors.mediumBlue}` : 'none',
                transition: 'all 0.2s ease',
                fontSize: '0.95rem'
              }}
            >
              View Categories ({categoryData.length})
            </button>
            <button
              onClick={() => setActiveTab('add')}
              style={{
                flex: 1,
                padding: '1rem',
                border: 'none',
                backgroundColor: activeTab === 'add' ? colors.lightBlue : 'transparent',
                color: activeTab === 'add' ? colors.darkNavy : colors.mediumGray,
                cursor: 'pointer',
                fontWeight: activeTab === 'add' ? 'bold' : 'normal',
                borderBottom: activeTab === 'add' ? `3px solid ${colors.mediumBlue}` : 'none',
                transition: 'all 0.2s ease',
                fontSize: '0.95rem'
              }}
            >
              Add New Category
            </button>
          </div>

          {/* Controls for View Tab */}
          {activeTab === 'view' && (
            <div style={{
              padding: '1rem 1.5rem',
              borderBottom: '1px solid #e0e0e0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              position: 'sticky',
              top: '124px',
              backgroundColor: 'white',
              zIndex: 1
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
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
                      fontSize: '0.9rem',
                      fontWeight: '500'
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
                      fontSize: '0.9rem',
                      fontWeight: '500'
                    }}
                  >
                    📋 List
                  </button>
                </div>

                {/* Search Input */}
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span style={{ position: 'absolute', left: '12px', fontSize: '1rem', color: '#aaa' }}>
                    🔍
                  </span>
                  <input
                    type="text"
                    placeholder="Search by category name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{
                      width: '300px',
                      padding: '0.6rem 1rem 0.6rem 2.5rem',
                      border: '2px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '0.9rem',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                    }}
                    onFocus={(e) => e.target.style.borderColor = colors.mediumBlue}
                    onBlur={(e) => e.target.style.borderColor = '#ddd'}
                  />
                </div>
              </div>

              {/* Stats */}
              <div style={{ fontSize: '0.9rem', color: colors.mediumGray, fontWeight: '500' }}>
                📊 {categoryData.length} {categoryData.length === 1 ? 'Category' : 'Categories'}
              </div>
            </div>
          )}

          {/* Modal Content */}
          <div style={{ padding: '1.5rem' }}>
            {activeTab === 'view' && (
              <div>
                {loadingCategories ? (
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
                    <p style={{ color: colors.mediumGray, fontSize: '1.1rem' }}>Loading categories...</p>
                  </div>
                ) : filteredCategories.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: colors.mediumGray }}>
                    {searchTerm ? (
                      <>
                        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔍</div>
                        <h3 style={{ color: colors.darkNavy, marginBottom: '1rem', fontSize: '1.3rem' }}>No Categories Found</h3>
                        <p style={{ marginBottom: '1.5rem', fontSize: '1.1rem' }}>
                          No categories match your search term "<strong>{searchTerm}</strong>"
                        </p>
                        <button
                          onClick={() => setSearchTerm('')}
                          style={{
                            backgroundColor: colors.mediumBlue,
                            color: 'white',
                            border: 'none',
                            padding: '0.8rem 1.5rem',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: '500'
                          }}
                        >
                          🗑️ Clear Search
                        </button>
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📂</div>
                        <h3 style={{ color: colors.darkNavy, marginBottom: '1rem', fontSize: '1.3rem' }}>No Categories Found</h3>
                        <p style={{ marginBottom: '1.5rem', fontSize: '1.1rem' }}>
                          Get started by adding your first category to organize your business listings.
                        </p>
                        <button
                          onClick={() => setActiveTab('add')}
                          style={{
                            backgroundColor: colors.mediumBlue,
                            color: 'white',
                            border: 'none',
                            padding: '1rem 2rem',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: '600',
                            boxShadow: '0 4px 12px rgba(0,123,255,0.3)',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseOver={(e) => {
                            e.target.style.backgroundColor = '#0056b3';
                            e.target.style.transform = 'translateY(-2px)';
                          }}
                          onMouseOut={(e) => {
                            e.target.style.backgroundColor = colors.mediumBlue;
                            e.target.style.transform = 'translateY(0)';
                          }}
                        >
                          Add First Category
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className={viewMode === 'grid' ? 'category-grid' : 'category-list'}>
                    {filteredCategories.map(category => (
                      <div
                        key={category.id}
                        style={{
                          border: '2px solid #e0e0e0',
                          borderRadius: '12px',
                          padding: viewMode === 'grid' ? '1.2rem' : '1rem',
                          backgroundColor: editingCategory === category.id ? '#f8f9ff' : 'white',
                          transition: 'all 0.2s ease',
                          borderColor: editingCategory === category.id ? colors.mediumBlue : '#e0e0e0',
                          display: viewMode === 'list' ? 'flex' : 'block',
                          alignItems: viewMode === 'list' ? 'center' : 'unset',
                          gap: viewMode === 'list' ? '1.5rem' : 'unset',
                          boxShadow: editingCategory === category.id ? '0 4px 15px rgba(0,123,255,0.1)' : 'none'
                        }}
                        onMouseOver={(e) => {
                          if (editingCategory !== category.id) {
                            e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)';
                          }
                        }}
                        onMouseOut={(e) => {
                          if (editingCategory !== category.id) {
                            e.currentTarget.style.boxShadow = 'none';
                          }
                        }}
                      >
                        {/* Category Image */}
                        <div style={{ 
                          flexShrink: 0,
                          width: viewMode === 'list' ? '80px' : '100%',
                          height: viewMode === 'list' ? '80px' : '120px',
                          marginBottom: viewMode === 'grid' ? '1rem' : 0,
                          alignSelf: viewMode === 'list' ? 'flex-start' : 'unset'
                        }}>
                          {(editingCategory === category.id ? (editCategoryImageUrl || category.icon) : category.icon) ? (
                            <img
                              src={editingCategory === category.id ? (editCategoryImageUrl || category.icon) : category.icon}
                              alt={category.name || 'Category'}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                borderRadius: '12px',
                                border: '3px solid #f0f0f0',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                              }}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                e.target.nextSibling.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div style={{
                            display: (editingCategory === category.id ? (editCategoryImageUrl || category.icon) : category.icon) ? 'none' : 'flex',
                            width: '100%',
                            height: '100%',
                            backgroundColor: '#f8f9fa',
                            border: '3px dashed #dee2e6',
                            borderRadius: '12px',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: colors.mediumGray,
                            fontSize: viewMode === 'grid' ? '3rem' : '2rem'
                          }}>
                            📷
                          </div>
                        </div>

                        {/* Category Info */}
                        <div style={{ 
                          flex: viewMode === 'list' ? 1 : 'unset',
                          minWidth: 0
                        }}>
                          {editingCategory === category.id ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                              {/* Edit Category Name */}
                              <div>
                                <label style={{
                                  display: 'block',
                                  marginBottom: '0.8rem',
                                  fontWeight: '600',
                                  color: colors.darkNavy,
                                  fontSize: '1rem'
                                }}>
                                  Category Name *
                                </label>
                                <input
                                  type="text"
                                  value={editCategoryName}
                                  onChange={(e) => setEditCategoryName(e.target.value)}
                                  style={{
                                    width: '100%',
                                    padding: '1rem',
                                    border: '2px solid #ddd',
                                    borderRadius: '10px',
                                    fontSize: '1rem',
                                    outline: 'none',
                                    transition: 'border-color 0.2s ease'
                                  }}
                                  onFocus={(e) => e.target.style.borderColor = colors.mediumBlue}
                                  onBlur={(e) => e.target.style.borderColor = '#ddd'}
                                  placeholder="Enter category name"
                                />
                              </div>

                              {/* Edit Image URL */}
                              <div>
                                <label style={{
                                  display: 'block',
                                  marginBottom: '0.8rem',
                                  fontWeight: '600',
                                  color: colors.darkNavy,
                                  fontSize: '1rem'
                                }}>
                                  Category Image URL *
                                </label>
                                <input
                                  type="url"
                                  value={editCategoryImageUrl}
                                  onChange={(e) => {
                                    setEditCategoryImageUrl(e.target.value);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '1rem',
                                    border: '2px solid #ddd',
                                    borderRadius: '10px',
                                    fontSize: '1rem',
                                    outline: 'none',
                                    transition: 'all 0.2s ease'
                                  }}
                                  onFocus={(e) => e.target.style.borderColor = colors.mediumBlue}
                                  onBlur={(e) => e.target.style.borderColor = '#ddd'}
                                  placeholder="https://example.com/image.jpg"
                                />
                              </div>
                            </div>
                          ) : (
                            <div>
                              <h4 style={{ 
                                margin: '0 0 0.5rem 0', 
                                color: colors.darkNavy,
                                fontSize: viewMode === 'grid' ? '1.1rem' : '1.2rem',
                                fontWeight: '600',
                                wordBreak: 'break-word'
                              }}>
                                {category.name || 'Unknown Category'}
                              </h4>
                              
                              <div style={{ 
                                display: 'flex', 
                                flexDirection: viewMode === 'grid' ? 'column' : 'row',
                                gap: viewMode === 'grid' ? '0.4rem' : '1rem',
                                marginBottom: viewMode === 'grid' ? '0.8rem' : '0.6rem',
                                flexWrap: 'wrap'
                              }}>
                                <p style={{ 
                                  margin: 0, 
                                  fontSize: '0.85rem', 
                                  color: colors.mediumGray,
                                  backgroundColor: '#f8f9fa',
                                  padding: '0.4rem 0.8rem',
                                  borderRadius: '6px',
                                  fontFamily: 'monospace',
                                  display: 'inline-block'
                                }}>
                                  <span>id</span> {category.id}
                                </p>
                                {category.createdAt && (
                                  <p style={{ 
                                    margin: 0, 
                                    fontSize: '0.85rem', 
                                    color: colors.mediumGray,
                                    backgroundColor: '#f8f9fa',
                                    padding: '0.4rem 0.8rem',
                                    borderRadius: '6px',
                                    display: 'inline-block'
                                  }}>
                                    📅 {formatDate(category.createdAt)}
                                  </p>
                                )}
                              </div>

                              {viewMode === 'list' && (
                                <p style={{ 
                                  margin: '0.5rem 0', 
                                  fontSize: '0.8rem', 
                                  color: colors.mediumGray,
                                  wordBreak: 'break-all',
                                  backgroundColor: '#f0f0f0',
                                  padding: '0.5rem 0.8rem',
                                  borderRadius: '6px'
                                }}>
                                  🔗 {category.icon || 'No image URL'}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div style={{ 
                          display: 'flex', 
                          flexDirection: viewMode === 'grid' ? 'row' : 'row',
                          gap: '0.8rem', 
                          flexShrink: 0,
                          justifyContent: viewMode === 'grid' ? 'center' : 'flex-end',
                          marginTop: viewMode === 'grid' ? '0.8rem' : 0,
                          alignSelf: viewMode === 'list' ? 'flex-start' : 'unset'
                        }}>
                          {editingCategory === category.id ? (
                            <>
                              <button
                                onClick={() => saveEditCategory(category.id)}
                                disabled={processingCategory || !editCategoryName.trim() || !editCategoryImageUrl.trim()}
                                style={{
                                  backgroundColor: (processingCategory) ? '#cccccc' : '#28a745',
                                  color: 'white',
                                  border: 'none',
                                  padding: '0.8rem 1.5rem',
                                  borderRadius: '8px',
                                  cursor: (processingCategory) ? 'not-allowed' : 'pointer',
                                  fontSize: '0.9rem',
                                  fontWeight: '600',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  minWidth: '130px',
                                  justifyContent: 'center',
                                  transition: 'all 0.2s ease'
                                }}
                              >
                                {processingCategory ? (
                                  <>
                                    <div style={{ 
                                      width: '16px',
                                      height: '16px',
                                      border: '2px solid #ffffff',
                                      borderTop: '2px solid transparent',
                                      borderRadius: '50%',
                                      animation: 'spin 1s linear infinite'
                                    }}></div>
                                    {'Saving...'}
                                  </>
                                ) : (
                                  <>
                                    Save 
                                  </>
                                )}
                              </button>
                              <button
                                onClick={cancelEditCategory}
                                disabled={processingCategory}
                                style={{
                                  backgroundColor: colors.mediumGray,
                                  color: 'white',
                                  border: 'none',
                                  padding: '0.8rem 1.5rem',
                                  borderRadius: '8px',
                                  cursor: processingCategory ? 'not-allowed' : 'pointer',
                                  fontSize: '0.9rem',
                                  fontWeight: '600',
                                  opacity: processingCategory ? 0.6 : 1,
                                  minWidth: '130px',
                                  transition: 'all 0.2s ease'
                                }}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEditCategory(category)}
                                disabled={processingCategory || editingCategory !== null}
                                style={{
                                  backgroundColor: colors.mediumBlue,
                                  color: 'white',
                                  border: 'none',
                                  padding: '0.8rem 1.2rem',
                                  borderRadius: '8px',
                                  cursor: (processingCategory || editingCategory !== null) ? 'not-allowed' : 'pointer',
                                  fontSize: '0.9rem',
                                  fontWeight: '600',
                                  opacity: (processingCategory || editingCategory !== null) ? 0.6 : 1,
                                  minWidth: '100px',
                                  transition: 'all 0.2s ease'
                                }}
                                onMouseOver={(e) => {
                                  if (!processingCategory && editingCategory === null) {
                                    e.target.style.backgroundColor = '#0056b3';
                                  }
                                }}
                                onMouseOut={(e) => {
                                  if (!processingCategory && editingCategory === null) {
                                    e.target.style.backgroundColor = colors.mediumBlue;
                                  }
                                }}
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(category.id, category.name || 'Unknown')}
                                disabled={processingCategory || deletingCategoryId === category.id || editingCategory !== null}
                                style={{
                                  backgroundColor: (deletingCategoryId === category.id) ? '#6c757d' : '#dc3545',
                                  color: 'white',
                                  border: 'none',
                                  padding: '0.8rem 1.2rem',
                                  borderRadius: '8px',
                                  cursor: (processingCategory || deletingCategoryId === category.id || editingCategory !== null) ? 'not-allowed' : 'pointer',
                                  fontSize: '0.9rem',
                                  fontWeight: '600',
                                  opacity: (processingCategory || deletingCategoryId === category.id || editingCategory !== null) ? 0.6 : 1,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.5rem',
                                  minWidth: '100px',
                                  justifyContent: 'center',
                                  transition: 'all 0.2s ease'
                                }}
                                onMouseOver={(e) => {
                                  if (!processingCategory && deletingCategoryId !== category.id && editingCategory === null) {
                                    e.target.style.backgroundColor = '#c82333';
                                  }
                                }}
                                onMouseOut={(e) => {
                                  if (!processingCategory && deletingCategoryId !== category.id && editingCategory === null) {
                                    e.target.style.backgroundColor = '#dc3545';
                                  }
                                }}
                              >
                                {deletingCategoryId === category.id ? (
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
                                    Delete
                                  </>
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'add' && (
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  marginBottom: '2rem',
                  padding: '1.5rem',
                  backgroundColor: '#e3f2fd',
                  borderRadius: '15px',
                  border: '2px solid #2196f3'
                }}>
                  
                  <div>
                    <h3 style={{ color: colors.darkNavy, margin: '0 0 0.5rem 0', fontSize: '1.3rem' }}>
                      Add New Category
                    </h3>
                    <p style={{ margin: 0, color: colors.mediumGray, fontSize: '1rem' }}>
                      Create a new category with a name and image for organizing your business listings.
                    </p>
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  {/* Category Name Input */}
                  <div>
                    <label style={{
                      display: 'block',
                      marginBottom: '0.8rem',
                      fontWeight: '600',
                      color: colors.darkNavy,
                      fontSize: '1.1rem'
                    }}>
                      Category Name *
                    </label>
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="Enter category name (e.g., Restaurants, Hotels, Services)"
                      style={{
                        width: '100%',
                        padding: '1.2rem',
                        border: `2px solid ${colors.lightBlue}`,
                        borderRadius: '12px',
                        fontSize: '1.1rem',
                        outline: 'none',
                        transition: 'border-color 0.2s ease',
                        backgroundColor: '#fafbfc'
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = colors.mediumBlue;
                        e.target.style.backgroundColor = '#ffffff';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = colors.lightBlue;
                        e.target.style.backgroundColor = '#fafbfc';
                      }}
                    />
                  </div>

                  {/* Image Upload Section */}
                  <div style={{
                    border: '3px dashed #007bff',
                    borderRadius: '15px',
                    padding: '2.5rem',
                    backgroundColor: '#f8f9ff'
                  }}>
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🖼️</div>
                      <label style={{
                        display: 'block',
                        marginBottom: '0.5rem',
                        fontWeight: '600',
                        color: colors.darkNavy,
                        fontSize: '1.1rem'
                      }}>
                        Category Image *
                      </label>
                      <p style={{ margin: 0, color: colors.mediumGray, fontSize: '0.95rem' }}>
                        Provide a high-quality image URL for your category
                      </p>
                    </div>

                    {/* Image URL Input */}
                    <div style={{ marginBottom: '1.5rem' }}>
                      <input
                        type="url"
                        value={newCategoryImageUrl}
                        onChange={(e) => {
                          setNewCategoryImageUrl(e.target.value);
                        }}
                        placeholder="https://example.com/category-image.jpg"
                        style={{
                          width: '100%',
                          padding: '1.2rem',
                          border: `2px solid ${colors.lightBlue}`,
                          borderRadius: '12px',
                          fontSize: '1rem',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                          backgroundColor: '#ffffff'
                        }}
                        onFocus={(e) => e.target.style.borderColor = colors.mediumBlue}
                        onBlur={(e) => e.target.style.borderColor = colors.lightBlue}
                      />
                    </div>

                    {/* Image Requirements */}
                    <div style={{
                      backgroundColor: '#fff3cd',
                      border: '1px solid #ffeaa7',
                      borderRadius: '8px',
                      padding: '1rem',
                      fontSize: '0.9rem',
                      color: '#856404'
                    }}>
                      <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600' }}>
                        📋 Image Requirements:
                      </p>
                      <ul style={{ margin: 0, paddingLeft: '1.5rem' }}>
                        <li>Use a publicly accessible image URL</li>
                        <li>Recommended formats: JPG, PNG, WebP</li>
                        <li>Recommended size: 300x300px or larger</li>
                        <li>Image should be relevant to the category</li>
                      </ul>
                    </div>
                  </div>

                  {/* Preview Section */}
                  {newCategoryImageUrl && newCategoryName && (
                    <div style={{
                      border: '2px solid #28a745',
                      borderRadius: '15px',
                      padding: '2rem',
                      backgroundColor: '#f8fff9'
                    }}>
                      <h4 style={{ 
                        color: '#28a745', 
                        margin: '0 0 1.5rem 0',
                        textAlign: 'center',
                        fontSize: '1.2rem',
                        fontWeight: '600'
                      }}>
                        Preview
                      </h4>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1.5rem',
                        justifyContent: 'center',
                        padding: '1rem',
                        backgroundColor: 'white',
                        borderRadius: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                      }}>
                        <img
                          src={newCategoryImageUrl}
                          alt="Category Preview"
                          style={{
                            width: '80px',
                            height: '80px',
                            objectFit: 'cover',
                            borderRadius: '12px',
                            border: '3px solid #28a745'
                          }}
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                        <div style={{ 
                          display: 'none', 
                          width: '80px', 
                          height: '80px', 
                          backgroundColor: '#f8d7da', 
                          border: '3px solid #dc3545', 
                          borderRadius: '12px',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#dc3545',
                          fontSize: '1.5rem'
                        }}>
                          ❌
                        </div>
                        <div>
                          <p style={{ margin: '0 0 0.3rem 0', fontWeight: '700', color: colors.darkNavy, fontSize: '1.2rem' }}>
                            {newCategoryName}
                          </p>
                          <p style={{ margin: 0, color: colors.mediumGray, fontSize: '0.9rem' }}>
                            This is how your category will appear
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Add Category Button */}
                  <div style={{ textAlign: 'center', marginTop: '1rem' }}>
                    <button
                      onClick={handleAddCategory}
                      disabled={processingCategory || !newCategoryName.trim() || !newCategoryImageUrl.trim()}
                      style={{
                        backgroundColor: (!newCategoryName.trim() || !newCategoryImageUrl.trim()) 
                          ? '#cccccc' 
                          : processingCategory 
                            ? '#cccccc' 
                            : '#28a745',
                        color: 'white',
                        border: 'none',
                        padding: '1.5rem 3.5rem',
                        borderRadius: '15px',
                        cursor: (processingCategory || !newCategoryName.trim() || !newCategoryImageUrl.trim()) ? 'not-allowed' : 'pointer',
                        fontSize: '1.2rem',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        margin: '0 auto',
                        minWidth: '250px',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                        boxShadow: (!processingCategory && newCategoryName.trim() && newCategoryImageUrl.trim()) 
                          ? '0 6px 20px rgba(40, 167, 69, 0.4)' 
                          : 'none'
                      }}
                      onMouseOver={(e) => {
                        if (!processingCategory && newCategoryName.trim() && newCategoryImageUrl.trim()) {
                          e.target.style.backgroundColor = '#218838';
                          e.target.style.transform = 'translateY(-3px)';
                          e.target.style.boxShadow = '0 8px 25px rgba(40, 167, 69, 0.5)';
                        }
                      }}
                      onMouseOut={(e) => {
                        if (!processingCategory && newCategoryName.trim() && newCategoryImageUrl.trim()) {
                          e.target.style.backgroundColor = '#28a745';
                          e.target.style.transform = 'translateY(0)';
                          e.target.style.boxShadow = '0 6px 20px rgba(40, 167, 69, 0.4)';
                        }
                      }}
                    >
                      {processingCategory ? (
                        <>
                          <div style={{ 
                            width: '24px',
                            height: '24px',
                            border: '3px solid #ffffff',
                            borderTop: '3px solid transparent',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite'
                          }}></div>
                          {'Adding Category...'}
                        </>
                      ) : (
                        <>
                          
                          Add Category
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default CategoryManagement;