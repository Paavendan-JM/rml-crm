import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TablePagination,
  TextField,
  InputAdornment,
  MenuItem,
  Chip,
  Button,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Snackbar,
  Grid
} from '@mui/material';
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  GetApp as ExportIcon,
  Autorenew as AutorenewIcon,
  ArrowForward as ArrowForwardIcon,
  Clear as ClearIcon
} from '@mui/icons-material';

const Renewals = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // URL status filter sync
  const initialStatus = searchParams.get('status') || '';

  // State Variables
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('');

  // Sync state if URL query param changes
  useEffect(() => {
    setStatusFilter(searchParams.get('status') || '');
    setPage(0); // Reset page on filter change
  }, [searchParams]);

  // Fetch renewals from backend API
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['renewalsList', search, statusFilter, dateFilter, page, rowsPerPage, sortBy, sortOrder],
    queryFn: async () => {
      const response = await api.get('/renewals', {
        params: {
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          dateFilter: dateFilter || undefined,
          page: page + 1,
          limit: rowsPerPage,
          sortBy,
          sortOrder
        }
      });
      return response.data;
    }
  });

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(0);
  };

  const handleStatusFilterChange = (e) => {
    const val = e.target.value;
    setStatusFilter(val);
    setSearchParams(val ? { status: val } : {});
    setPage(0);
  };

  const handleDateFilterChange = (e) => {
    setDateFilter(e.target.value);
    setPage(0);
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setDateFilter('');
    setSearchParams({});
    setPage(0);
  };

  const handleRequestSort = (property) => {
    const isAsc = sortBy === property && sortOrder === 'asc';
    setSortOrder(isAsc ? 'desc' : 'asc');
    setSortBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleExportMock = () => {
    setSnackbarMsg('Export placeholder: CSV formatted report compiled. Download starting...');
    setSnackbarOpen(true);
  };

  const getRenewalStatusColor = (status) => {
    switch (status) {
      case 'Completed':
        return { bg: 'rgba(16, 185, 129, 0.1)', color: '#10B981' };
      case 'Cancelled':
        return { bg: 'rgba(239, 68, 68, 0.1)', color: '#EF4444' };
      case 'Approved':
        return { bg: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6' };
      case 'Pending Approval':
        return { bg: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B' };
      case 'Waiting for RML':
        return { bg: 'rgba(217, 70, 239, 0.1)', color: '#D946EF' };
      case 'Renewal Requested':
        return { bg: 'rgba(99, 102, 241, 0.1)', color: '#6366F1' };
      case 'Healthy':
        return { bg: 'rgba(16, 185, 129, 0.1)', color: '#10B981' };
      default:
        return { bg: 'rgba(156, 163, 175, 0.1)', color: '#4B5563' };
    }
  };

  const getEmailStatusDetails = (row) => {
    if (row.status === 'Waiting for RML') {
      return { text: 'Waiting for RML', color: '#D946EF', bg: 'rgba(217, 70, 239, 0.1)' };
    }
    if (row.mailSent) {
      return { text: 'Sent', color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)' };
    }
    if (row.requestEmailSubject) {
      return { text: 'Generated', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.1)' };
    }
    return { text: 'Not Generated', color: '#4B5563', bg: 'rgba(156, 163, 175, 0.1)' };
  };

  const renewalsList = data?.data || [];
  const pagination = data?.pagination || { total: 0 };

  return (
    <Box>
      {/* Top Welcome Title */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" fontWeight="700" color="text.primary">
            Token Renewal Workflows
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Manage lifecycle, track transitions, and audit credentials renewal stages
          </Typography>
        </Box>
        
        <Button
          variant="contained"
          color="primary"
          startIcon={<ExportIcon />}
          onClick={handleExportMock}
          sx={{ textTransform: 'none' }}
        >
          Export CSV
        </Button>
      </Box>

      {/* Filters and Search Bar */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Search Field */}
          <Grid item xs={12} md={4}>
            <TextField
              size="small"
              placeholder="Search Brand, Renewal ID, Username..."
              value={search}
              onChange={handleSearchChange}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: search && (
                  <IconButton size="small" onClick={() => { setSearch(''); setPage(0); }}>
                    <ClearIcon fontSize="small" />
                  </IconButton>
                )
              }}
            />
          </Grid>

          {/* Status Dropdown */}
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select
              size="small"
              label="Workflow Status"
              value={statusFilter}
              onChange={handleStatusFilterChange}
              fullWidth
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="Healthy">Healthy</MenuItem>
              <MenuItem value="Renewal Requested">Renewal Requested</MenuItem>
              <MenuItem value="Waiting for RML">Waiting for RML</MenuItem>
              <MenuItem value="Token Received">Token Received</MenuItem>
              <MenuItem value="Pending Approval">Pending Approval</MenuItem>
              <MenuItem value="Approved">Approved</MenuItem>
              <MenuItem value="Completed">Completed</MenuItem>
              <MenuItem value="Cancelled">Cancelled</MenuItem>
            </TextField>
          </Grid>

          {/* Date Filter Dropdown */}
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select
              size="small"
              label="Request Date"
              value={dateFilter}
              onChange={handleDateFilterChange}
              fullWidth
            >
              <MenuItem value="">All Time</MenuItem>
              <MenuItem value="current_month">Current Month</MenuItem>
              <MenuItem value="previous_month">Previous Month</MenuItem>
            </TextField>
          </Grid>

          {/* Clear Filters Button */}
          <Grid item xs={12} md={2}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={handleClearFilters}
              fullWidth
              sx={{ textTransform: 'none', height: 40 }}
              disabled={!search && !statusFilter && !dateFilter}
            >
              Clear Filters
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Main Table */}
      {isError ? (
        <Alert severity="error" sx={{ mb: 3 }} action={<Button color="inherit" onClick={() => refetch()}>Retry</Button>}>
          Failed to fetch renewals list from backend API: {error?.message}
        </Alert>
      ) : isLoading ? (
        <Box display="flex" justifyContent="center" alignItems="center" py={10}>
          <CircularProgress />
        </Box>
      ) : renewalsList.length === 0 ? (
        <Paper sx={{ py: 8, px: 3, textAlignment: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <AutorenewIcon sx={{ fontSize: 56, color: 'text.secondary', mb: 2, opacity: 0.3 }} />
          <Typography variant="h6" fontWeight="600" color="text.primary">
            No Renewal Workflows Found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 450 }}>
            Try adjusting your search criteria, clearing active filters, or creating a new workflow from a Brand client's details page.
          </Typography>
        </Paper>
      ) : (
        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
          <TableContainer>
            <Table size="medium">
              <TableHead>
                <TableRow sx={{ bgcolor: '#F9FAFB' }}>
                  <TableCell>
                    <TableSortLabel
                      active={sortBy === 'renewalId'}
                      direction={sortBy === 'renewalId' ? sortOrder : 'asc'}
                      onClick={() => handleRequestSort('renewalId')}
                    >
                      Renewal ID
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>Brand Name</TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={sortBy === 'status'}
                      direction={sortBy === 'status' ? sortOrder : 'asc'}
                      onClick={() => handleRequestSort('status')}
                    >
                      Current Status
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>Email Status</TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={sortBy === 'requestedDate'}
                      direction={sortBy === 'requestedDate' ? sortOrder : 'asc'}
                      onClick={() => handleRequestSort('requestedDate')}
                    >
                      Requested Date
                    </TableSortLabel>
                  </TableCell>
                  <TableCell>Current Expiry (Worst)</TableCell>
                  <TableCell>Assigned User</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {renewalsList.map((row) => {
                  const colors = getRenewalStatusColor(row.status);
                  
                  // Calculate worst expiry for display
                  let currentWorstExpiry = 'None';
                  if (row.currentPrimaryExpiry && row.currentSecondaryExpiry) {
                    const min = new Date(row.currentPrimaryExpiry) < new Date(row.currentSecondaryExpiry) 
                      ? row.currentPrimaryExpiry 
                      : row.currentSecondaryExpiry;
                    currentWorstExpiry = new Date(min).toLocaleDateString();
                  } else if (row.currentPrimaryExpiry) {
                    currentWorstExpiry = new Date(row.currentPrimaryExpiry).toLocaleDateString();
                  } else if (row.currentSecondaryExpiry) {
                    currentWorstExpiry = new Date(row.currentSecondaryExpiry).toLocaleDateString();
                  }

                  return (
                    <TableRow key={row._id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{row.renewalId}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.brandId?.name || 'Deleted Brand'}</TableCell>
                      <TableCell>
                        <Chip 
                          label={row.status} 
                          size="small" 
                          sx={{ 
                            bgcolor: colors.bg, 
                            color: colors.color, 
                            fontWeight: 700, 
                            fontSize: '0.72rem' 
                          }} 
                        />
                      </TableCell>
                      <TableCell>
                        {(() => {
                          const emailDetails = getEmailStatusDetails(row);
                          return (
                            <Chip
                              label={emailDetails.text}
                              size="small"
                              sx={{
                                bgcolor: emailDetails.bg,
                                color: emailDetails.color,
                                fontWeight: 700,
                                fontSize: '0.72rem'
                              }}
                            />
                          );
                        })()}
                      </TableCell>
                      <TableCell>
                        {row.requestedDate ? new Date(row.requestedDate).toLocaleDateString() : 'Draft'}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontSize: '0.88rem' }}>
                        {currentWorstExpiry}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 500 }}>
                        {row.requestedBy || 'system'}
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          variant="text"
                          size="small"
                          onClick={() => navigate(`/renewals/${row._id}`)}
                          endIcon={<ArrowForwardIcon />}
                          sx={{ textTransform: 'none' }}
                        >
                          Manage
                        </Button>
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
            count={pagination.total}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Paper>
      )}

      {/* Snackbar notification */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity="success" sx={{ width: '100%' }}>
          {snackbarMsg}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Renewals;
