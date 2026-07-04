import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import BrandModal from '../components/BrandModal';
import {
  Box,
  Paper,
  Grid,
  Typography,
  Button,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TablePagination,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Alert,
  Snackbar,
  Stack
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Clear as ClearIcon
} from '@mui/icons-material';

const Brands = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.role === 'admin';

  // State configurations
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'name');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'asc');
  const [page, setPage] = useState(parseInt(searchParams.get('page')) || 0);
  const [rowsPerPage, setRowsPerPage] = useState(parseInt(searchParams.get('limit')) || 10);

  // Modals state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [brandToDelete, setBrandToDelete] = useState(null);

  // Notifications state
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  // Sync state with URL params
  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    if (sortBy !== 'name') params.sortBy = sortBy;
    if (sortOrder !== 'asc') params.sortOrder = sortOrder;
    if (page > 0) params.page = page + 1; // Backend uses 1-indexed page
    if (rowsPerPage !== 10) params.limit = rowsPerPage;
    
    setSearchParams(params);
  }, [search, statusFilter, sortBy, sortOrder, page, rowsPerPage, setSearchParams]);

  // Read search param from URL on initial mount/dashboard quick search
  useEffect(() => {
    const qSearch = searchParams.get('search');
    if (qSearch) setSearch(qSearch);
  }, [searchParams]);

  // Fetch Brands with TanStack Query
  const { data: brandsData, isLoading, isError, error } = useQuery({
    queryKey: ['brands', search, statusFilter, sortBy, sortOrder, page, rowsPerPage],
    queryFn: async () => {
      const response = await api.get('/brands', {
        params: {
          search,
          status: statusFilter || undefined,
          sortBy,
          sortOrder,
          page: page + 1, // backend is 1-indexed
          limit: rowsPerPage
        }
      });
      return response.data;
    }
  });

  // Create Brand Mutation
  const createMutation = useMutation({
    mutationFn: (newBrand) => api.post('/brands', newBrand),
    onSuccess: () => {
      queryClient.invalidateQueries(['brands']);
      queryClient.invalidateQueries(['dashboardStats']);
      setModalOpen(false);
      showNotification('Brand client added successfully.', 'success');
    }
  });

  // Update Brand Mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.put(`/brands/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['brands']);
      queryClient.invalidateQueries(['brand', editingBrand?._id]);
      queryClient.invalidateQueries(['dashboardStats']);
      setModalOpen(false);
      setEditingBrand(null);
      showNotification('Brand client updated successfully.', 'success');
    }
  });

  // Delete Brand Mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/brands/${id}`),
    onSuccess: (response) => {
      queryClient.invalidateQueries(['brands']);
      queryClient.invalidateQueries(['dashboardStats']);
      setDeleteConfirmOpen(false);
      setBrandToDelete(null);
      showNotification(response.data.message || 'Brand deleted successfully.', 'success');
    },
    onError: (err) => {
      showNotification(err.response?.data?.message || 'Failed to delete brand.', 'error');
    }
  });

  const showNotification = (message, severity) => {
    setNotification({ open: true, message, severity });
  };

  const handleCloseNotification = () => {
    setNotification((prev) => ({ ...prev, open: false }));
  };

  const handleSort = (property) => {
    const isAsc = sortBy === property && sortOrder === 'asc';
    setSortOrder(isAsc ? 'desc' : 'asc');
    setSortBy(property);
    setPage(0); // Reset page on sort change
  };

  const handlePageChange = (event, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleOpenAddModal = () => {
    setEditingBrand(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (brand) => {
    setEditingBrand(brand);
    setModalOpen(true);
  };

  const handleOpenDeleteConfirm = (brand) => {
    setBrandToDelete(brand);
    setDeleteConfirmOpen(true);
  };

  const handleSaveBrand = async (payload) => {
    if (editingBrand) {
      await updateMutation.mutateAsync({ id: editingBrand._id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const handleDeleteBrand = () => {
    if (brandToDelete) {
      deleteMutation.mutate(brandToDelete._id);
    }
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPage(0);
  };

  const getStatusChipColor = (status) => {
    switch (status) {
      case 'Healthy':
        return { bg: 'rgba(46, 125, 50, 0.1)', color: '#2E7D32' };
      case 'Expiring Soon':
        return { bg: 'rgba(237, 108, 2, 0.1)', color: '#ED6C02' };
      case 'Expired':
        return { bg: 'rgba(211, 47, 47, 0.1)', color: '#D32F2F' };
      default:
        return { bg: 'rgba(156, 163, 175, 0.1)', color: '#4B5563' };
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not Configured';
    return new Date(dateString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h5" fontWeight="700" color="text.primary">
            Client Brands Directory
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Manage Route Mobile WhatsApp API client accounts and credential status
          </Typography>
        </Box>
        {isAdmin && (
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleOpenAddModal}
            sx={{ px: 2.5, py: 1.2 }}
          >
            Add Brand Client
          </Button>
        )}
      </Box>

      {/* Filters Card */}
      <Paper sx={{ p: 2.5, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={5}>
            <TextField
              size="small"
              placeholder="Search by brand name, client ID, username..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: search && (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearch('')}>
                      <ClearIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />
          </Grid>
          <Grid item xs={12} md={7}>
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ alignItems: 'center' }}>
              <Typography variant="body2" fontWeight="600" color="text.secondary">
                Filter Status:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {[
                  { value: '', label: 'All' },
                  { value: 'Healthy', label: 'Healthy' },
                  { value: 'Expiring Soon', label: 'Expiring Soon' },
                  { value: 'Expired', label: 'Expired' },
                  { value: 'Inactive', label: 'Inactive' }
                ].map((item) => {
                  const isSelected = statusFilter === item.value;
                  return (
                    <Chip
                      key={item.label}
                      label={item.label}
                      clickable
                      onClick={() => {
                        setStatusFilter(item.value);
                        setPage(0);
                      }}
                      sx={{
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        bgcolor: isSelected ? 'primary.main' : 'rgba(0, 0, 0, 0.04)',
                        color: isSelected ? '#fff' : 'text.secondary',
                        '&:hover': {
                          bgcolor: isSelected ? 'primary.dark' : 'rgba(0, 0, 0, 0.08)'
                        }
                      }}
                    />
                  );
                })}
              </Stack>
              {(search || statusFilter) && (
                <Button size="small" onClick={handleClearFilters} sx={{ textTransform: 'none' }}>
                  Clear Filters
                </Button>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Main Table Card */}
      <Paper>
        {isError && (
          <Alert severity="error" sx={{ m: 2 }}>
            Failed to retrieve client brands: {error.message}
          </Alert>
        )}

        {isLoading ? (
          <Box display="flex" justifyContent="center" alignItems="center" py={12}>
            <CircularProgress color="primary" />
          </Box>
        ) : brandsData?.data?.length === 0 ? (
          <Box py={10} textAlign="center">
            <Typography variant="subtitle1" fontWeight="600" color="text.primary" gutterBottom>
              No brand clients found
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Try adjusting search terms, clearing status filters, or creating a new client.
            </Typography>
            {(search || statusFilter) && (
              <Button variant="outlined" size="small" onClick={handleClearFilters}>
                Clear Search & Filters
              </Button>
            )}
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table sx={{ minWidth: 700 }} size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <TableSortLabel
                        active={sortBy === 'name'}
                        direction={sortBy === 'name' ? sortOrder : 'asc'}
                        onClick={() => handleSort('name')}
                      >
                        Brand Name
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>
                      <TableSortLabel
                        active={sortBy === 'clientId'}
                        direction={sortBy === 'clientId' ? sortOrder : 'asc'}
                        onClick={() => handleSort('clientId')}
                      >
                        Client ID
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>RML Username</TableCell>
                    <TableCell>
                      <TableSortLabel
                        active={sortBy === 'primaryExpiry'}
                        direction={sortBy === 'primaryExpiry' ? sortOrder : 'asc'}
                        onClick={() => handleSort('primaryExpiry')}
                      >
                        Primary Expiry
                      </TableSortLabel>
                    </TableCell>
                    <TableCell>Secondary Expiry</TableCell>
                    <TableCell>
                      <TableSortLabel
                        active={sortBy === 'status'}
                        direction={sortBy === 'status' ? sortOrder : 'asc'}
                        onClick={() => handleSort('status')}
                      >
                        Status
                      </TableSortLabel>
                    </TableCell>
                    <TableCell align="right" sx={{ pr: 3 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {brandsData.data.map((brand) => {
                    const colors = getStatusChipColor(brand.status);
                    return (
                      <TableRow key={brand._id} hover>
                        <TableCell 
                          sx={{ 
                            fontWeight: 600, 
                            color: 'primary.main', 
                            cursor: 'pointer',
                            '&:hover': { textDecoration: 'underline' }
                          }}
                          onClick={() => navigate(`/brands/${brand._id}`)}
                        >
                          {brand.name}
                        </TableCell>
                        <TableCell>{brand.clientId}</TableCell>
                        <TableCell>{brand.rmlUsername}</TableCell>
                        <TableCell>{formatDate(brand.primaryExpiry)}</TableCell>
                        <TableCell>{formatDate(brand.secondaryExpiry)}</TableCell>
                        <TableCell>
                          <Chip 
                            label={brand.status} 
                            size="small" 
                            sx={{ 
                              bgcolor: colors.bg, 
                              color: colors.color, 
                              fontWeight: 700, 
                              fontSize: '0.72rem' 
                            }} 
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ pr: 2 }}>
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <IconButton 
                              size="small" 
                              onClick={() => navigate(`/brands/${brand._id}`)}
                              title="View Profile"
                            >
                              <ViewIcon fontSize="small" />
                            </IconButton>
                            {isAdmin && (
                              <>
                                <IconButton 
                                  size="small" 
                                  onClick={() => handleOpenEditModal(brand)}
                                  title="Edit Client"
                                >
                                  <EditIcon fontSize="small" />
                                </IconButton>
                                <IconButton 
                                  size="small" 
                                  color="error" 
                                  onClick={() => handleOpenDeleteConfirm(brand)}
                                  title="Delete Client"
                                >
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            
            <TablePagination
              rowsPerPageOptions={[5, 10, 25, 50]}
              component="div"
              count={brandsData.pagination?.total || 0}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handlePageChange}
              onRowsPerPageChange={handleRowsPerPageChange}
              sx={{ borderTop: '1px solid #E5E7EB' }}
            />
          </>
        )}
      </Paper>

      {/* Brand Add/Edit Modal */}
      <BrandModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveBrand}
        brand={editingBrand}
        isSaving={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Deletion</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete brand client <b>{brandToDelete?.name}</b> (Client ID: {brandToDelete?.clientId})? 
            This action cannot be undone and will create an audit entry in the activity log.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleDeleteBrand} 
            color="error" 
            variant="contained"
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? <CircularProgress size={20} color="inherit" /> : 'Delete Client'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Notification Snackbar */}
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseNotification} severity={notification.severity} sx={{ width: '100%' }}>
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Brands;
