import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import BrandModal from '../components/BrandModal';
import EmailPreviewDialog from '../components/EmailPreviewDialog';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Button,
  Chip,
  Avatar,
  Divider,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Snackbar,
  List,
  ListItem,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Stack,
  Tabs,
  Tab
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  CheckCircle as HealthyIcon,
  Warning as ExpiringIcon,
  Error as ExpiredIcon,
  PauseCircleFilled as InactiveIcon,
  History as HistoryIcon,
  Key as KeyIcon,
  Schedule as ScheduleIcon,
  Mail as MailIcon,
  AutoAwesome as AiIcon,
  Autorenew as AutorenewIcon,
  FactCheck as ApprovalIcon,
  Cancel as CancelIcon,
  HourglassEmpty as HourglassIcon
} from '@mui/icons-material';

const BrandDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isAdmin = user?.role === 'admin';

  // Modal and Dialog controls
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [copiedText, setCopiedText] = useState('');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);

  // 1. Fetch Brand Profile
  const { data: brand, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['brand', id],
    queryFn: async () => {
      const response = await api.get(`/brands/${id}`);
      return response.data.data;
    }
  });

  // 2. Fetch Brand Specific Activity Log
  const { data: activitiesData, isLoading: activitiesLoading } = useQuery({
    queryKey: ['brandActivities', id],
    queryFn: async () => {
      const response = await api.get('/activities', {
        params: { brandId: id, limit: 50 }
      });
      return response.data.data;
    },
    enabled: !!brand // Only fetch after brand profile loaded
  });

  // 2.5 Fetch Brand Specific Renewal History
  const { data: renewals, isLoading: renewalsLoading } = useQuery({
    queryKey: ['brandRenewals', id],
    queryFn: async () => {
      const response = await api.get('/renewals', {
        params: { brandId: id, limit: 100 }
      });
      return response.data.data;
    },
    enabled: !!brand
  });

  // 3. Update Brand Mutation
  const updateMutation = useMutation({
    mutationFn: (payload) => api.put(`/brands/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['brand', id]);
      queryClient.invalidateQueries(['brands']);
      queryClient.invalidateQueries(['brandActivities', id]);
      queryClient.invalidateQueries(['dashboardStats']);
      setModalOpen(false);
      showToast('Brand client updated successfully.');
    }
  });

  // 4. Delete Brand Mutation
  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/brands/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['brands']);
      queryClient.invalidateQueries(['dashboardStats']);
      setDeleteConfirmOpen(false);
      navigate('/brands');
    }
  });

  const handleCopy = (text, tokenType) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedText(`${tokenType} copied to clipboard!`);
    setSnackbarOpen(true);
  };

  const showToast = (message) => {
    setCopiedText(message);
    setSnackbarOpen(true);
  };

  const handleSaveBrand = async (payload) => {
    await updateMutation.mutateAsync(payload);
  };

  const handleDeleteBrand = () => {
    deleteMutation.mutate();
  };

  const getStatusDetails = (status) => {
    switch (status) {
      case 'Healthy':
        return { icon: <HealthyIcon color="success" sx={{ fontSize: 32 }} />, color: '#2E7D32', bg: 'rgba(46, 125, 50, 0.1)', text: 'Healthy' };
      case 'Expiring Soon':
        return { icon: <ExpiringIcon color="warning" sx={{ fontSize: 32 }} />, color: '#ED6C02', bg: 'rgba(237, 108, 2, 0.1)', text: 'Expiring Soon' };
      case 'Expired':
        return { icon: <ExpiredIcon color="error" sx={{ fontSize: 32 }} />, color: '#D32F2F', bg: 'rgba(211, 47, 47, 0.1)', text: 'Expired' };
      default:
        return { icon: <InactiveIcon color="action" sx={{ fontSize: 32 }} />, color: '#4B5563', bg: 'rgba(156, 163, 175, 0.1)', text: 'Inactive' };
    }
  };

  const calculateDaysRemaining = (expiryDate) => {
    if (!expiryDate) return null;
    const diff = new Date(expiryDate).getTime() - new Date().getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
    return days;
  };

  const renderDaysLeft = (expiryDate) => {
    const days = calculateDaysRemaining(expiryDate);
    if (days === null) return 'Not Configured';

    if (days < 0) {
      return (
        <Typography variant="body2" color="error.main" fontWeight="600">
          Expired ({Math.abs(days)} days ago)
        </Typography>
      );
    }
    if (days <= 7) {
      return (
        <Typography variant="body2" color="warning.main" fontWeight="600">
          Expiring Soon ({days} days remaining)
        </Typography>
      );
    }
    return (
      <Typography variant="body2" color="success.main" fontWeight="600">
        Healthy ({days} days remaining)
      </Typography>
    );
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

  const [startWorkflowLoading, setStartWorkflowLoading] = useState(false);
  
  const handleStartRenewalWorkflow = async () => {
    setStartWorkflowLoading(true);
    try {
      const res = await api.post('/renewals', { brandId: id });
      if (res.data.success) {
        queryClient.invalidateQueries(['brandRenewals', id]);
        queryClient.invalidateQueries(['brand', id]);
        navigate(`/renewals/${res.data.data._id}`);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to start renewal process.');
    } finally {
      setStartWorkflowLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (isError || !brand) {
    return (
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/brands')} sx={{ mb: 3 }}>
          Back to list
        </Button>
        <Alert severity="error">
          Error retrieving brand profile details: {error?.message || 'Brand client not found.'}
        </Alert>
      </Box>
    );
  }

  const status = getStatusDetails(brand.status);

  return (
    <Box>
      {/* Navigation Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/brands')}
          sx={{ textTransform: 'none', color: 'text.secondary' }}
        >
          Back to Brands Directory
        </Button>
        <Stack direction="row" spacing={1.5}>
          {brand?.status !== 'Inactive' && (
            <Button
              variant="contained"
              color="info"
              startIcon={<MailIcon />}
              onClick={() => setEmailPreviewOpen(true)}
              sx={{ textTransform: 'none' }}
            >
              Generate Token Request
            </Button>
          )}
          {isAdmin && (
            <>
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => setModalOpen(true)}
                sx={{ textTransform: 'none' }}
              >
                Edit Profile
              </Button>
              <Button
                variant="contained"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() => setDeleteConfirmOpen(true)}
                sx={{ textTransform: 'none' }}
              >
                Delete Client
              </Button>
            </>
          )}
        </Stack>
      </Box>

      {/* Main Grid Profile Content */}
      <Grid container spacing={3}>
        {/* Profile Summary Card */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 3, justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
              <Avatar sx={{ bgcolor: status.bg, color: status.color, width: 64, height: 64 }}>
                {status.icon}
              </Avatar>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                  <Typography variant="h5" fontWeight="700">
                    {brand.name}
                  </Typography>
                  <Chip
                    label={status.text}
                    sx={{
                      bgcolor: status.bg,
                      color: status.color,
                      fontWeight: 700,
                      fontSize: '0.8rem'
                    }}
                  />
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Client ID: <b>{brand.clientId}</b> • Gateway Provider: <b>{brand.provider}</b>
                </Typography>
              </Box>
            </Box>

            {/* Quick Metrics */}
            <Stack direction="row" spacing={3} divider={<Divider orientation="vertical" flexItem />}>
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Primary Token Status
                </Typography>
                {renderDaysLeft(brand.primaryExpiry)}
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  Secondary Token Status
                </Typography>
                {renderDaysLeft(brand.secondaryExpiry)}
              </Box>
            </Stack>
          </Paper>
        </Grid>

        {/* Details and Token Cards */}
        <Grid item xs={12} lg={8}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
            <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)} aria-label="brand details tabs">
              <Tab label="Profile Details" sx={{ textTransform: 'none', fontWeight: 600 }} />
              <Tab label={`Renewal History (${renewals?.length || 0})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
            </Tabs>
          </Box>

          {activeTab === 0 ? (
            <>
              {/* General Configs */}
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="subtitle1" fontWeight="600" color="primary" sx={{ mb: 2 }}>
                  General Information
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Client ID (Internal)
                    </Typography>
                    <Typography variant="body1" fontWeight="500">
                      {brand.clientId}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Route Mobile Username
                    </Typography>
                    <Typography variant="body1" fontWeight="500">
                      {brand.rmlUsername}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Created Date
                    </Typography>
                    <Typography variant="body2">
                      {new Date(brand.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Last Updated Date
                    </Typography>
                    <Typography variant="body2">
                      {new Date(brand.updatedAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
                    </Typography>
                  </Grid>
                </Grid>
              </Paper>

              {/* Tokens Credentials */}
              <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="subtitle1" fontWeight="600" color="primary" sx={{ mb: 2 }}>
                  Token Credentials
                </Typography>

                <List sx={{ p: 0 }}>
                  {/* Primary Token */}
                  <ListItem
                    disablePadding
                    sx={{
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      bgcolor: 'rgba(249, 250, 251, 1)',
                      p: 2,
                      borderRadius: 2,
                      mb: 2,
                      border: '1px solid #E5E7EB'
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <KeyIcon color="primary" fontSize="small" />
                        <Typography variant="subtitle2" fontWeight="600">
                          Primary JWT Token
                        </Typography>
                      </Box>
                      {brand.primaryToken && (
                        <Tooltip title="Copy Token">
                          <IconButton size="small" onClick={() => handleCopy(brand.primaryToken, 'Primary Token')}>
                            <CopyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                    {brand.primaryToken ? (
                      <Typography
                        variant="body2"
                        sx={{
                          wordBreak: 'break-all',
                          bgcolor: '#fff',
                          p: 1.5,
                          borderRadius: 1.5,
                          border: '1px solid #F3F4F6',
                          fontFamily: 'monospace',
                          fontSize: '0.8rem',
                          maxHeight: 80,
                          overflowY: 'auto'
                        }}
                      >
                        {brand.primaryToken}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        No token configured.
                      </Typography>
                    )}
                    <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption" color="text.secondary">
                        Expiry: <b>{brand.primaryExpiry ? new Date(brand.primaryExpiry).toLocaleDateString() : 'None'}</b>
                      </Typography>
                      {renderDaysLeft(brand.primaryExpiry)}
                    </Box>
                  </ListItem>

                  {/* Secondary Token */}
                  <ListItem
                    disablePadding
                    sx={{
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      bgcolor: 'rgba(249, 250, 251, 1)',
                      p: 2,
                      borderRadius: 2,
                      border: '1px solid #E5E7EB'
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <KeyIcon color="secondary" fontSize="small" />
                        <Typography variant="subtitle2" fontWeight="600">
                          Secondary JWT Token
                        </Typography>
                      </Box>
                      {brand.secondaryToken && (
                        <Tooltip title="Copy Token">
                          <IconButton size="small" onClick={() => handleCopy(brand.secondaryToken, 'Secondary Token')}>
                            <CopyIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                    {brand.secondaryToken ? (
                      <Typography
                        variant="body2"
                        sx={{
                          wordBreak: 'break-all',
                          bgcolor: '#fff',
                          p: 1.5,
                          borderRadius: 1.5,
                          border: '1px solid #F3F4F6',
                          fontFamily: 'monospace',
                          fontSize: '0.8rem',
                          maxHeight: 80,
                          overflowY: 'auto'
                        }}
                      >
                        {brand.secondaryToken}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                        No token configured.
                      </Typography>
                    )}
                    <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption" color="text.secondary">
                        Expiry: <b>{brand.secondaryExpiry ? new Date(brand.secondaryExpiry).toLocaleDateString() : 'None'}</b>
                      </Typography>
                      {renderDaysLeft(brand.secondaryExpiry)}
                    </Box>
                  </ListItem>
                </List>
              </Paper>

              {/* Notes Card */}
              <Paper sx={{ p: 3 }}>
                <Typography variant="subtitle1" fontWeight="600" color="primary" sx={{ mb: 2 }}>
                  Administrative Notes
                </Typography>
                {brand.notes ? (
                  <Typography 
                    variant="body2" 
                    color="text.primary" 
                    sx={{ 
                      whiteSpace: 'pre-wrap', 
                      bgcolor: '#F9FAFB', 
                      p: 2, 
                      borderRadius: 1.5,
                      lineHeight: 1.6
                    }}
                  >
                    {brand.notes}
                  </Typography>
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                    No administrative notes configured for this client.
                  </Typography>
                )}
              </Paper>
            </>
          ) : (
            /* Renewal History Tab */
            <Paper sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Box>
                  <Typography variant="h6" fontWeight="600">
                    Token Renewal Workflows History
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Timeline and status tracker of Route Mobile token renewals
                  </Typography>
                </Box>
                {brand.status !== 'Inactive' && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AutorenewIcon />}
                    disabled={startWorkflowLoading}
                    onClick={handleStartRenewalWorkflow}
                    sx={{ textTransform: 'none' }}
                  >
                    {startWorkflowLoading ? 'Starting...' : 'Request Renewal'}
                  </Button>
                )}
              </Box>

              {renewalsLoading ? (
                <Box display="flex" justifyContent="center" py={6}>
                  <CircularProgress />
                </Box>
              ) : !renewals || renewals.length === 0 ? (
                <Box sx={{ py: 8, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <AutorenewIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1.5, opacity: 0.5 }} />
                  <Typography variant="subtitle1" fontWeight="600" color="text.primary">
                    No Renewal History
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3, maxWidth: 400 }}>
                    There are no previous or active renewal processes configured for this brand client. Click the request button to start one.
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={2.5}>
                  {renewals.map((ren) => {
                    const statusColor = getRenewalStatusColor(ren.status);
                    return (
                      <Paper 
                        key={ren._id} 
                        variant="outlined" 
                        sx={{ 
                          p: 2.5, 
                          borderRadius: 2, 
                          border: '1px solid #E5E7EB',
                          position: 'relative',
                          '&:hover': { boxShadow: 1 }
                        }}
                      >
                        {/* Title Row */}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Typography variant="subtitle1" fontWeight="700" color="text.primary">
                              {ren.renewalId}
                            </Typography>
                            <Chip 
                              label={ren.status} 
                              size="small" 
                              sx={{ 
                                bgcolor: statusColor.bg, 
                                color: statusColor.color, 
                                fontWeight: 700, 
                                fontSize: '0.72rem' 
                              }} 
                            />
                          </Box>
                          
                          <Button 
                            variant="outlined" 
                            size="small" 
                            onClick={() => navigate(`/renewals/${ren._id}`)}
                            sx={{ textTransform: 'none' }}
                          >
                            View Details
                          </Button>
                        </Box>

                        {/* General Info Row */}
                        <Grid container spacing={2} sx={{ mb: 2 }}>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              Requested Date
                            </Typography>
                            <Typography variant="body2" fontWeight="500">
                              {ren.requestedDate ? new Date(ren.requestedDate).toLocaleDateString() : 'N/A'}
                            </Typography>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              Completed Date
                            </Typography>
                            <Typography variant="body2" fontWeight="500">
                              {ren.completedDate ? new Date(ren.completedDate).toLocaleDateString() : 'Active'}
                            </Typography>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              Requested By
                            </Typography>
                            <Typography variant="body2" fontWeight="500">
                              {ren.requestedBy || 'System'}
                            </Typography>
                          </Grid>
                          <Grid item xs={6} sm={3}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              Request Method
                            </Typography>
                            <Typography variant="body2" fontWeight="500">
                              {ren.requestMethod}
                            </Typography>
                          </Grid>
                        </Grid>

                        <Divider sx={{ my: 1.5 }} />

                        {/* Token Info Comparison */}
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5, fontWeight: 'bold' }}>
                              Current Token Expiries
                            </Typography>
                            <Stack direction="row" spacing={1} sx={{ mb: 0.5 }}>
                              <Chip 
                                label={`P: ${ren.currentPrimaryExpiry ? new Date(ren.currentPrimaryExpiry).toLocaleDateString() : 'None'}`} 
                                size="small"
                                variant="outlined"
                                sx={{ fontSize: '0.72rem' }}
                              />
                              <Chip 
                                label={`S: ${ren.currentSecondaryExpiry ? new Date(ren.currentSecondaryExpiry).toLocaleDateString() : 'None'}`} 
                                size="small"
                                variant="outlined"
                                sx={{ fontSize: '0.72rem' }}
                              />
                            </Stack>
                          </Grid>

                          <Grid item xs={12} sm={6}>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.5, fontWeight: 'bold' }}>
                              New Token Expiries
                            </Typography>
                            {ren.newPrimaryExpiry || ren.newSecondaryExpiry ? (
                              <Stack direction="row" spacing={1}>
                                <Chip 
                                  label={`P: ${ren.newPrimaryExpiry ? new Date(ren.newPrimaryExpiry).toLocaleDateString() : 'None'}`} 
                                  size="small"
                                  color="success"
                                  variant="outlined"
                                  sx={{ fontSize: '0.72rem' }}
                                />
                                <Chip 
                                  label={`S: ${ren.newSecondaryExpiry ? new Date(ren.newSecondaryExpiry).toLocaleDateString() : 'None'}`} 
                                  size="small"
                                  color="success"
                                  variant="outlined"
                                  sx={{ fontSize: '0.72rem' }}
                                />
                              </Stack>
                            ) : (
                              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', fontSize: '0.8rem' }}>
                                Not received yet
                              </Typography>
                            )}
                          </Grid>
                        </Grid>

                        {/* Remarks */}
                        {ren.remarks && (
                          <Box sx={{ mt: 2, bgcolor: '#F9FAFB', p: 1.5, borderRadius: 1, border: '1px solid #F3F4F6' }}>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ fontWeight: 'bold' }}>
                              Workflow Remarks:
                            </Typography>
                            <Typography variant="body2" sx={{ fontSize: '0.82rem', mt: 0.3 }}>
                              {ren.remarks}
                            </Typography>
                          </Box>
                        )}
                      </Paper>
                    );
                  })}
                </Stack>
              )}
            </Paper>
          )}
        </Grid>

        {/* Audit Logs and Future Placeholders */}
        <Grid item xs={12} lg={4}>
          {/* Audit Timeline */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
              <HistoryIcon color="action" />
              <Typography variant="subtitle1" fontWeight="600">
                Audit History Log
              </Typography>
            </Box>

            {activitiesLoading ? (
              <Box display="flex" justifyContent="center" py={4}>
                <CircularProgress size={24} />
              </Box>
            ) : !activitiesData || activitiesData.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', py: 1 }}>
                No activities logged for this brand.
              </Typography>
            ) : (
              <List sx={{ p: 0 }}>
                {activitiesData.map((act, idx) => (
                  <ListItem key={act._id} disablePadding sx={{ py: 1.5, flexDirection: 'column', alignItems: 'flex-start' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.5 }}>
                      <Chip
                        label={act.action}
                        size="small"
                        color={act.action === 'CREATE' ? 'success' : 'info'}
                        sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700, borderRadius: '4px' }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {new Date(act.timestamp).toLocaleDateString(undefined, { dateStyle: 'short' })}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.primary" sx={{ fontSize: '0.85rem', lineHeight: 1.3 }}>
                      {act.description}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                      By: <b>{act.performedBy}</b>
                    </Typography>
                    {idx < activitiesData.length - 1 && <Divider sx={{ width: '100%', mt: 1.5 }} />}
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>

          {/* Future Integration Placeholders */}
          <Paper sx={{ p: 3, bgcolor: '#FAF5FF', border: '1px dashed #D8B4FE', borderRadius: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <AiIcon sx={{ color: '#8B5CF6' }} />
              <Typography variant="subtitle1" fontWeight="600" sx={{ color: '#6D28D9' }}>
                Automation (Future Phases)
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ color: '#5B21B6', mb: 2, fontSize: '0.85rem', lineHeight: 1.5 }}>
              The architecture is designed to support the following services in subsequent phases:
            </Typography>
            
            <Stack spacing={1.5}>
              <Box sx={{ display: 'flex', gap: 1, opacity: 0.7 }}>
                <ScheduleIcon sx={{ fontSize: 18, color: '#7C3AED', mt: 0.3 }} />
                <Box>
                  <Typography variant="body2" fontWeight="600" sx={{ color: '#4C1D95', fontSize: '0.82rem' }}>
                    Token Health Schedulers
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#6D28D9', display: 'block' }}>
                    Runs daily cron jobs to check expiry dates and send alerts.
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 1, opacity: 0.7 }}>
                <MailIcon sx={{ fontSize: 18, color: '#7C3AED', mt: 0.3 }} />
                <Box>
                  <Typography variant="body2" fontWeight="600" sx={{ color: '#4C1D95', fontSize: '0.82rem' }}>
                    Gmail & Email Generator
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#6D28D9', display: 'block' }}>
                    Generates copy-paste template emails and integrates with Gmail to draft renewals.
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 1, opacity: 0.7 }}>
                <AiIcon sx={{ fontSize: 18, color: '#7C3AED', mt: 0.3 }} />
                <Box>
                  <Typography variant="body2" fontWeight="600" sx={{ color: '#4C1D95', fontSize: '0.82rem' }}>
                    AI-Powered Inbox Parsing
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#6D28D9', display: 'block' }}>
                    Automatically extracts Route Mobile token codes from incoming emails and updates this CRM.
                  </Typography>
                </Box>
              </Box>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Brand Add/Edit Modal */}
      <BrandModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveBrand}
        brand={brand}
        isSaving={updateMutation.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Deletion</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete brand client <b>{brand.name}</b> (Client ID: {brand.clientId})? 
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

      {/* Email Preview Dialog */}
      <EmailPreviewDialog
        open={emailPreviewOpen}
        onClose={() => setEmailPreviewOpen(false)}
        brandId={brand?._id}
        onSuccess={() => {
          refetch();
          queryClient.invalidateQueries(['brandRenewals', id]);
        }}
      />

      {/* Copy notification snackbar */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity="success" sx={{ width: '100%' }}>
          {copiedText}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default BrandDetails;
