import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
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
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  FormControlLabel,
  Checkbox,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Delete as DeleteIcon,
  Autorenew as AutorenewIcon,
  Mail as MailIcon,
  Key as KeyIcon,
  FactCheck as ApprovalIcon,
  CheckCircle as CompletedIcon,
  Cancel as CancelIcon,
  Edit as EditIcon,
  Schedule as ScheduleIcon,
  ArrowForward as ArrowForwardIcon,
  AccessTime as TimeIcon,
  Send as SendIcon,
  ContentCopy as CopyIcon
} from '@mui/icons-material';

const RenewalDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin';

  // State Variables
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMsg, setSnackbarMsg] = useState('');
  
  // Modal states
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [completeConfirmOpen, setCompleteConfirmOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Remarks inline edit
  const [remarksInput, setRemarksInput] = useState('');
  const [isEditingRemarks, setIsEditingRemarks] = useState(false);

  // Form Inputs
  const [requestForm, setRequestForm] = useState({
    requestMethod: 'MANUAL',
    requestEmailSubject: 'Route Mobile Token Renewal Request',
    requestEmailBody: 'Hi Route Mobile Team,\n\nPlease renew the API JWT tokens for our client gateway. Let us know once completed.\n\nThanks,\nSupport Team',
    mailSent: true,
    remarks: ''
  });

  const [receiveForm, setReceiveForm] = useState({
    newPrimaryToken: '',
    newSecondaryToken: '',
    newPrimaryExpiry: '',
    newSecondaryExpiry: '',
    remarks: ''
  });

  const [cancelRemarks, setCancelRemarks] = useState('');

  // 1. Fetch Renewal Details
  const { data: renewal, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['renewal', id],
    queryFn: async () => {
      const response = await api.get(`/renewals/${id}`);
      const data = response.data.data;
      setRemarksInput(data.remarks || '');
      // Initialize receive form if details present
      setReceiveForm({
        newPrimaryToken: data.newPrimaryToken || '',
        newSecondaryToken: data.newSecondaryToken || '',
        newPrimaryExpiry: data.newPrimaryExpiry ? data.newPrimaryExpiry.split('T')[0] : '',
        newSecondaryExpiry: data.newSecondaryExpiry ? data.newSecondaryExpiry.split('T')[0] : '',
        remarks: data.remarks || ''
      });
      return data;
    }
  });

  // 2. Fetch Brand Audit Logs for this renewal
  const { data: brandActivities, isLoading: activitiesLoading } = useQuery({
    queryKey: ['renewalActivities', renewal?.brandId?._id],
    queryFn: async () => {
      const response = await api.get('/activities', {
        params: { brandId: renewal.brandId._id, limit: 30 }
      });
      // Filter activities that occurred after this renewal was created
      const renTime = new Date(renewal.createdAt).getTime();
      return response.data.data.filter(act => new Date(act.timestamp).getTime() >= renTime - 5000);
    },
    enabled: !!renewal?.brandId?._id
  });

  // Action Mutations
  const executeActionMutation = useMutation({
    mutationFn: async ({ action, payload }) => {
      const response = await api.post(`/renewals/${id}/${action}`, payload);
      return response.data.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['renewal', id]);
      queryClient.invalidateQueries(['renewalActivities', renewal?.brandId?._id]);
      queryClient.invalidateQueries(['dashboardStats']);
      queryClient.invalidateQueries(['brandRenewals', renewal?.brandId?._id]);
      showToast('Workflow status updated successfully.');
      closeAllModals();
    },
    onError: (err) => {
      showToast(err.response?.data?.message || 'Action failed.');
    }
  });

  // Update General Remarks Mutation
  const updateRemarksMutation = useMutation({
    mutationFn: async (remarks) => {
      const response = await api.patch(`/renewals/${id}`, { remarks });
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['renewal', id]);
      setIsEditingRemarks(false);
      showToast('Remarks updated.');
    }
  });

  // Delete Renewal Mutation
  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/renewals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries(['renewalsList']);
      queryClient.invalidateQueries(['dashboardStats']);
      navigate('/renewals');
    }
  });

  const showToast = (msg) => {
    setSnackbarMsg(msg);
    setSnackbarOpen(true);
  };

  const closeAllModals = () => {
    setRequestModalOpen(false);
    setReceiveModalOpen(false);
    setApproveConfirmOpen(false);
    setCompleteConfirmOpen(false);
    setCancelModalOpen(false);
    setDeleteConfirmOpen(false);
  };

  const handleCopy = (text, tokenType) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`${tokenType} copied to clipboard!`);
  };

  // Action handlers
  const handleRequestSubmit = () => {
    executeActionMutation.mutate({
      action: 'request',
      payload: requestForm
    });
  };

  const handleReceiveSubmit = () => {
    executeActionMutation.mutate({
      action: 'receive',
      payload: receiveForm
    });
  };

  const handleApproveSubmit = () => {
    executeActionMutation.mutate({
      action: 'approve',
      payload: {}
    });
  };

  const handleCompleteSubmit = () => {
    executeActionMutation.mutate({
      action: 'complete',
      payload: {}
    });
  };

  const handleCancelSubmit = () => {
    executeActionMutation.mutate({
      action: 'cancel',
      payload: { remarks: cancelRemarks }
    });
  };

  const handleDeleteSubmit = () => {
    deleteMutation.mutate();
  };

  const handleSaveRemarks = () => {
    updateRemarksMutation.mutate(remarksInput);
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

  // Workflow Timeline steps status
  const getTimelineSteps = (currentStatus) => {
    const steps = [
      { key: 'Healthy', label: 'Workflow Initiated', desc: 'Renewal record snapshot created.' },
      { key: 'Renewal Requested', label: 'Renewal Requested', desc: 'Contact details and request template drafted.' },
      { key: 'Waiting for RML', label: 'Email Request Sent', desc: 'Renewal request email sent to Route Mobile Support.' },
      { key: 'Token Received', label: 'Token Received / Pending Approval', desc: 'New renewed tokens received & staged.' },
      { key: 'Approved', label: 'Approved by Administrator', desc: 'Tokens verified and approved for update.' },
      { key: 'Completed', label: 'Completed & Applied', desc: 'Tokens updated in Brand settings. Gateway active.' }
    ];

    let currentIdx = 0;
    if (currentStatus === 'Renewal Requested') currentIdx = 1;
    else if (currentStatus === 'Waiting for RML') currentIdx = 2;
    else if (currentStatus === 'Pending Approval') currentIdx = 3;
    else if (currentStatus === 'Approved') currentIdx = 4;
    else if (currentStatus === 'Completed') currentIdx = 5;

    return steps.map((s, idx) => {
      let state = 'pending'; // pending, active, completed
      if (idx < currentIdx) state = 'completed';
      else if (idx === currentIdx) {
        state = currentStatus === 'Cancelled' ? 'cancelled' : 'active';
      }
      
      // Overwrite for terminal Completed status
      if (currentStatus === 'Completed') {
        state = 'completed';
      }

      return {
        ...s,
        state
      };
    });
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !renewal) {
    return (
      <Box>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/renewals')} sx={{ mb: 3 }}>
          Back to list
        </Button>
        <Alert severity="error">
          Error retrieving token renewal details: {error?.message || 'Workflow details not found.'}
        </Alert>
      </Box>
    );
  }

  const statusColor = getRenewalStatusColor(renewal.status);
  const timelineSteps = getTimelineSteps(renewal.status);
  const isTerminal = ['Completed', 'Cancelled'].includes(renewal.status);

  return (
    <Box>
      {/* Header and Controls */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/renewals')}
          sx={{ textTransform: 'none', color: 'text.secondary' }}
        >
          Back to Renewal Workflows
        </Button>
        {isAdmin && (
          <Button
            variant="outlined"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => setDeleteConfirmOpen(true)}
            sx={{ textTransform: 'none' }}
          >
            Delete Workflow
          </Button>
        )}
      </Box>

      {/* Main Workflow Grid */}
      <Grid container spacing={3}>
        {/* Left Side: Detail & Action console */}
        <Grid item xs={12} lg={8}>
          
          {/* General Information Card */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
              <Box>
                <Typography variant="h6" fontWeight="700">
                  Renewal Workflow: {renewal.renewalId}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Brand Gateway: <b>{renewal.brandId?.name || 'Unknown Brand'}</b> (Client ID: {renewal.brandId?.clientId})
                </Typography>
              </Box>
              <Chip
                label={renewal.status}
                sx={{
                  bgcolor: statusColor.bg,
                  color: statusColor.color,
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  px: 1
                }}
              />
            </Box>

            <Divider sx={{ mb: 2 }} />

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Requested By
                </Typography>
                <Typography variant="body2" fontWeight="600">
                  {renewal.requestedBy || 'system'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Request Method
                </Typography>
                <Typography variant="body2" fontWeight="600">
                  {renewal.requestMethod}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Requested Date
                </Typography>
                <Typography variant="body2" fontWeight="500">
                  {renewal.requestedDate ? new Date(renewal.requestedDate).toLocaleString() : 'Not requested yet'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Response Received Date
                </Typography>
                <Typography variant="body2" fontWeight="500">
                  {renewal.responseReceivedDate ? new Date(renewal.responseReceivedDate).toLocaleString() : 'Awaiting response'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Approved By & Date
                </Typography>
                <Typography variant="body2" fontWeight="500">
                  {renewal.approvedBy ? `${renewal.approvedBy} on ${new Date(renewal.approvedDate).toLocaleDateString()}` : 'Awaiting approval'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Completed / Cancelled Date
                </Typography>
                <Typography variant="body2" fontWeight="500">
                  {renewal.completedDate ? new Date(renewal.completedDate).toLocaleString() : 'Workflow Active'}
                </Typography>
              </Grid>
            </Grid>
          </Paper>

          {/* Workflow Action Console */}
          {!isTerminal && (
            <Paper sx={{ p: 3, mb: 3, bgcolor: '#FAF5FF', border: '1px solid #E8DFFA' }}>
              <Typography variant="subtitle1" fontWeight="700" color="primary" sx={{ mb: 2 }}>
                Workflow Action Console
              </Typography>
              
              <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap sx={{ gap: 1.5 }}>
                {/* Request Renewal Button */}
                {['Healthy', 'Renewal Requested'].includes(renewal.status) && (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<MailIcon />}
                    onClick={() => setRequestModalOpen(true)}
                    sx={{ textTransform: 'none' }}
                  >
                    Request Token (Email RML)
                  </Button>
                )}

                {/* Receive Token Button */}
                {['Renewal Requested', 'Waiting for RML'].includes(renewal.status) && (
                  <Button
                    variant="contained"
                    color="secondary"
                    startIcon={<KeyIcon />}
                    onClick={() => setReceiveModalOpen(true)}
                    sx={{ textTransform: 'none' }}
                  >
                    Receive Renewed Token
                  </Button>
                )}

                {/* Approve Button */}
                {['Pending Approval', 'Token Received'].includes(renewal.status) && (
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<ApprovalIcon />}
                    onClick={() => setApproveConfirmOpen(true)}
                    sx={{ textTransform: 'none' }}
                  >
                    Approve Renewal
                  </Button>
                )}

                {/* Complete Button */}
                {renewal.status === 'Approved' && (
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<CompletedIcon />}
                    onClick={() => setCompleteConfirmOpen(true)}
                    sx={{ textTransform: 'none' }}
                  >
                    Apply & Complete Renewal
                  </Button>
                )}

                {/* Cancel Button */}
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<CancelIcon />}
                  onClick={() => setCancelModalOpen(true)}
                  sx={{ textTransform: 'none' }}
                >
                  Cancel Renewal
                </Button>
              </Stack>
            </Paper>
          )}

          {/* Credentials Snapshot Comparison */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            {/* Snapshot values */}
            <Grid item xs={12} sm={6}>
              <Paper sx={{ p: 2.5, height: '100%' }}>
                <Typography variant="subtitle2" fontWeight="700" sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TimeIcon color="action" fontSize="small" />
                  Pre-Renewal Snapshot
                </Typography>
                
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Primary Token Expiry</Typography>
                    <Typography variant="body2" fontWeight="600">
                      {renewal.currentPrimaryExpiry ? new Date(renewal.currentPrimaryExpiry).toLocaleDateString() : 'Not Set'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Primary Token</Typography>
                    {renewal.currentPrimaryToken ? (
                      <Typography 
                        variant="body2" 
                        noWrap 
                        sx={{ fontFamily: 'monospace', fontSize: '0.75rem', bgcolor: '#F9FAFB', p: 1, borderRadius: 0.5, border: '1px solid #E5E7EB', cursor: 'pointer' }}
                        onClick={() => handleCopy(renewal.currentPrimaryToken, 'Current Primary Token')}
                      >
                        {renewal.currentPrimaryToken}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>None</Typography>
                    )}
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Secondary Token Expiry</Typography>
                    <Typography variant="body2" fontWeight="600">
                      {renewal.currentSecondaryExpiry ? new Date(renewal.currentSecondaryExpiry).toLocaleDateString() : 'Not Set'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">Secondary Token</Typography>
                    {renewal.currentSecondaryToken ? (
                      <Typography 
                        variant="body2" 
                        noWrap 
                        sx={{ fontFamily: 'monospace', fontSize: '0.75rem', bgcolor: '#F9FAFB', p: 1, borderRadius: 0.5, border: '1px solid #E5E7EB', cursor: 'pointer' }}
                        onClick={() => handleCopy(renewal.currentSecondaryToken, 'Current Secondary Token')}
                      >
                        {renewal.currentSecondaryToken}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>None</Typography>
                    )}
                  </Box>
                </Stack>
              </Paper>
            </Grid>

            {/* Renewed values */}
            <Grid item xs={12} sm={6}>
              <Paper sx={{ p: 2.5, height: '100%', border: '1px solid #E5E7EB' }}>
                <Typography variant="subtitle2" fontWeight="700" sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <KeyIcon color="primary" fontSize="small" />
                  Staged Renewed Credentials
                </Typography>
                
                {renewal.newPrimaryExpiry || renewal.newSecondaryExpiry ? (
                  <Stack spacing={2}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">New Primary Token Expiry</Typography>
                      <Typography variant="body2" fontWeight="600" color="success.main">
                        {renewal.newPrimaryExpiry ? new Date(renewal.newPrimaryExpiry).toLocaleDateString() : 'Not Set'}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">New Primary Token</Typography>
                      {renewal.newPrimaryToken ? (
                        <Typography 
                          variant="body2" 
                          noWrap 
                          sx={{ fontFamily: 'monospace', fontSize: '0.75rem', bgcolor: 'rgba(76, 175, 80, 0.05)', p: 1, borderRadius: 0.5, border: '1px solid rgba(76, 175, 80, 0.2)', cursor: 'pointer' }}
                          onClick={() => handleCopy(renewal.newPrimaryToken, 'New Primary Token')}
                        >
                          {renewal.newPrimaryToken}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>None</Typography>
                      )}
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">New Secondary Token Expiry</Typography>
                      <Typography variant="body2" fontWeight="600" color="success.main">
                        {renewal.newSecondaryExpiry ? new Date(renewal.newSecondaryExpiry).toLocaleDateString() : 'Not Set'}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">New Secondary Token</Typography>
                      {renewal.newSecondaryToken ? (
                        <Typography 
                          variant="body2" 
                          noWrap 
                          sx={{ fontFamily: 'monospace', fontSize: '0.75rem', bgcolor: 'rgba(76, 175, 80, 0.05)', p: 1, borderRadius: 0.5, border: '1px solid rgba(76, 175, 80, 0.2)', cursor: 'pointer' }}
                          onClick={() => handleCopy(renewal.newSecondaryToken, 'New Secondary Token')}
                        >
                          {renewal.newSecondaryToken}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>None</Typography>
                      )}
                    </Box>
                  </Stack>
                ) : (
                  <Box sx={{ py: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <KeyIcon sx={{ fontSize: 40, color: 'text.secondary', opacity: 0.3, mb: 1 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                      Renewed tokens not staged yet.
                    </Typography>
                  </Box>
                )}
              </Paper>
            </Grid>
          </Grid>

          {/* Remarks Card */}
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1" fontWeight="700">
                Remarks & Notes
              </Typography>
              {!isEditingRemarks ? (
                <Button 
                  size="small" 
                  startIcon={<EditIcon />} 
                  onClick={() => setIsEditingRemarks(true)}
                  sx={{ textTransform: 'none' }}
                >
                  Edit
                </Button>
              ) : (
                <Stack direction="row" spacing={1}>
                  <Button size="small" onClick={() => { setRemarksInput(renewal.remarks || ''); setIsEditingRemarks(false); }}>
                    Cancel
                  </Button>
                  <Button size="small" variant="contained" onClick={handleSaveRemarks}>
                    Save
                  </Button>
                </Stack>
              )}
            </Box>
            
            {isEditingRemarks ? (
              <TextField
                multiline
                rows={3}
                fullWidth
                value={remarksInput}
                onChange={(e) => setRemarksInput(e.target.value)}
                placeholder="Add workflow remarks, tracking ticket IDs, or communications here..."
              />
            ) : renewal.remarks ? (
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', bgcolor: '#F9FAFB', p: 2, borderRadius: 1.5, border: '1px solid #E5E7EB' }}>
                {renewal.remarks}
              </Typography>
            ) : (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                No remarks added yet.
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Right Side: Workflow Vertical Timeline & Audit log */}
        <Grid item xs={12} lg={4}>
          {/* Vertical Timeline */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="subtitle1" fontWeight="700" sx={{ mb: 3 }}>
              Workflow Progress
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              {timelineSteps.map((step, index) => {
                let dotColor = '#9CA3AF'; // pending
                if (step.state === 'active') dotColor = '#1976D2'; // active
                if (step.state === 'completed') dotColor = '#2E7D32'; // completed
                if (step.state === 'cancelled') dotColor = '#D32F2F'; // cancelled

                return (
                  <Box key={step.label} sx={{ display: 'flex', gap: 2.5 }}>
                    {/* Circle & line */}
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Avatar 
                        sx={{ 
                          width: 24, 
                          height: 24, 
                          bgcolor: dotColor, 
                          fontSize: '0.75rem', 
                          fontWeight: 700, 
                          color: '#fff' 
                        }}
                      >
                        {index + 1}
                      </Avatar>
                      {index < timelineSteps.length - 1 && (
                        <Box sx={{ width: 2, bgcolor: step.state === 'completed' ? '#2E7D32' : '#E5E7EB', flexGrow: 1, minHeight: 40 }} />
                      )}
                    </Box>

                    {/* Step label & desc */}
                    <Box sx={{ pb: index < timelineSteps.length - 1 ? 3 : 0, mt: 0.2 }}>
                      <Typography 
                        variant="body2" 
                        fontWeight="700" 
                        color={step.state === 'pending' ? 'text.secondary' : 'text.primary'}
                      >
                        {step.label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {step.desc}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Paper>

          {/* Workflow Specific Audit Logs */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="subtitle1" fontWeight="700" sx={{ mb: 2 }}>
              Audit History Log
            </Typography>

            {activitiesLoading ? (
              <Box display="flex" justifyContent="center" py={3}>
                <CircularProgress size={24} />
              </Box>
            ) : !brandActivities || brandActivities.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic', py: 1 }}>
                No events recorded for this workflow session yet.
              </Typography>
            ) : (
              <List sx={{ p: 0 }}>
                {brandActivities.map((act, index) => (
                  <ListItem key={act._id} disablePadding sx={{ py: 1.5, flexDirection: 'column', alignItems: 'flex-start' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', mb: 0.5 }}>
                      <Chip
                        label={act.action}
                        size="small"
                        color={act.action === 'COMPLETED' ? 'success' : 'info'}
                        sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700, borderRadius: '4px' }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {new Date(act.timestamp).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.primary" sx={{ fontSize: '0.85rem', lineHeight: 1.3 }}>
                      {act.description}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                      By: <b>{act.performedBy}</b>
                    </Typography>
                    {index < brandActivities.length - 1 && <Divider sx={{ width: '100%', mt: 1.5 }} />}
                  </ListItem>
                ))}
              </List>
            )}
          </Paper>

        </Grid>
      </Grid>

      {/* 1. Request Token Modal */}
      <Dialog open={requestModalOpen} onClose={closeAllModals} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Request Tokens (Template draft)</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Prepare the email copy to send to the Route Mobile gateway support team.
          </DialogContentText>
          <TextField
            select
            label="Request Method"
            value={requestForm.requestMethod}
            onChange={(e) => setRequestForm({ ...requestForm, requestMethod: e.target.value })}
            fullWidth
            margin="normal"
          >
            <MenuItem value="MANUAL">Manual Copy-Paste</MenuItem>
            <MenuItem value="GMAIL">Gmail Draft (Placeholder)</MenuItem>
            <MenuItem value="SYSTEM">System Mail (Placeholder)</MenuItem>
          </TextField>

          <TextField
            label="Email Subject"
            value={requestForm.requestEmailSubject}
            onChange={(e) => setRequestForm({ ...requestForm, requestEmailSubject: e.target.value })}
            fullWidth
            margin="normal"
          />

          <TextField
            label="Email Body Template"
            multiline
            rows={5}
            value={requestForm.requestEmailBody}
            onChange={(e) => setRequestForm({ ...requestForm, requestEmailBody: e.target.value })}
            fullWidth
            margin="normal"
          />

          <FormControlLabel
            control={
              <Checkbox 
                checked={requestForm.mailSent}
                onChange={(e) => setRequestForm({ ...requestForm, mailSent: e.target.checked })}
              />
            }
            label="Mark request as sent immediately (Transitions state to Waiting for RML)"
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={closeAllModals}>Cancel</Button>
          <Button 
            variant="contained" 
            color="primary"
            onClick={handleRequestSubmit}
            disabled={executeActionMutation.isPending}
            startIcon={<SendIcon />}
          >
            Log Request
          </Button>
        </DialogActions>
      </Dialog>

      {/* 2. Receive Token Modal */}
      <Dialog open={receiveModalOpen} onClose={closeAllModals} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Receive Renewed Credentials</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Staged tokens will be held here and will NOT override the active brand configuration until Approved and Completed.
          </DialogContentText>

          <TextField
            label="New Primary JWT Token"
            multiline
            rows={2}
            value={receiveForm.newPrimaryToken}
            onChange={(e) => setReceiveForm({ ...receiveForm, newPrimaryToken: e.target.value })}
            fullWidth
            margin="normal"
          />

          <TextField
            label="New Primary Expiry Date"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={receiveForm.newPrimaryExpiry}
            onChange={(e) => setReceiveForm({ ...receiveForm, newPrimaryExpiry: e.target.value })}
            fullWidth
            margin="normal"
          />

          <TextField
            label="New Secondary JWT Token"
            multiline
            rows={2}
            value={receiveForm.newSecondaryToken}
            onChange={(e) => setReceiveForm({ ...receiveForm, newSecondaryToken: e.target.value })}
            fullWidth
            margin="normal"
            sx={{ mt: 2 }}
          />

          <TextField
            label="New Secondary Expiry Date"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={receiveForm.newSecondaryExpiry}
            onChange={(e) => setReceiveForm({ ...receiveForm, newSecondaryExpiry: e.target.value })}
            fullWidth
            margin="normal"
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={closeAllModals}>Cancel</Button>
          <Button 
            variant="contained" 
            color="secondary"
            onClick={handleReceiveSubmit}
            disabled={executeActionMutation.isPending}
          >
            Stage Tokens
          </Button>
        </DialogActions>
      </Dialog>

      {/* 3. Approve Confirm Dialog */}
      <Dialog open={approveConfirmOpen} onClose={closeAllModals}>
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Token Approval</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to approve the staged credentials? This verifies that the JWT structure has been verified. 
            Approval is required before they can be completed and applied.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={closeAllModals}>Cancel</Button>
          <Button 
            variant="contained" 
            color="success" 
            onClick={handleApproveSubmit}
            disabled={executeActionMutation.isPending}
          >
            Approve Tokens
          </Button>
        </DialogActions>
      </Dialog>

      {/* 4. Complete Confirm Dialog */}
      <Dialog open={completeConfirmOpen} onClose={closeAllModals}>
        <DialogTitle sx={{ fontWeight: 700 }}>Apply & Complete Renewal</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Warning: This action will copy the staged credentials back into brand client <b>{renewal.brandId?.name}</b>'s active profile, 
            overwriting the old credentials. This completes the renewal workflow. This action is irreversible.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={closeAllModals}>Cancel</Button>
          <Button 
            variant="contained" 
            color="success" 
            onClick={handleCompleteSubmit}
            disabled={executeActionMutation.isPending}
          >
            Commit & Apply
          </Button>
        </DialogActions>
      </Dialog>

      {/* 5. Cancel Renewal Modal */}
      <Dialog open={cancelModalOpen} onClose={closeAllModals}>
        <DialogTitle sx={{ fontWeight: 700 }}>Cancel Renewal Workflow</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Cancelling this workflow will release the lock on this brand client, allowing a new renewal workflow to be started later.
          </DialogContentText>
          <TextField
            label="Cancellation Remarks"
            multiline
            rows={3}
            fullWidth
            value={cancelRemarks}
            onChange={(e) => setCancelRemarks(e.target.value)}
            placeholder="Reason for cancellation (e.g. invalid request, manual bypass, client requested hold)"
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={closeAllModals}>Close</Button>
          <Button 
            variant="contained" 
            color="error" 
            onClick={handleCancelSubmit}
            disabled={executeActionMutation.isPending || !cancelRemarks.trim()}
          >
            Cancel Workflow
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={closeAllModals}>
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Deletion</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this token renewal workflow (ID: {renewal.renewalId})? 
            Deleting this record will create an audit entry in the activities collection. This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={closeAllModals}>Cancel</Button>
          <Button 
            variant="contained" 
            color="error" 
            onClick={handleDeleteSubmit}
            disabled={deleteMutation.isPending}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Copy notifications */}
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

export default RenewalDetails;
