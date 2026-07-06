import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  Button,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
  Snackbar,
  Alert,
  Divider
} from '@mui/material';
import {
  Sync as SyncIcon,
  Search as SearchIcon,
  Autorenew as RenewalIcon,
  Email as EmailIcon,
  Refresh as RefreshIcon,
  Block as IgnoreIcon,
  CheckCircle as UnignoreIcon,
  PlayArrow as StartIcon
} from '@mui/icons-material';
import api from '../services/api';

const Operations = () => {
  const [loading, setLoading] = useState(false);
  const [scanResults, setScanResults] = useState([]);
  const [totalFound, setTotalFound] = useState(0);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [actionInProgress, setActionInProgress] = useState(null);

  useEffect(() => {
    // Run the scan immediately on page mount to present data to the user
    handleCheckExpiring();
  }, []);

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  // Button API Actions
  const handleCheckExpiring = async () => {
    setLoading(true);
    try {
      const response = await api.post('/operations/check-expiring');
      if (response.data.success) {
        setScanResults(response.data.data);
        setTotalFound(response.data.totalFound);
        showNotification('Scanned expiring tokens successfully!');
      }
    } catch (err) {
      console.error('Check Expiring Error:', err);
      showNotification('Failed to check expiring tokens', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateRenewalQueue = async () => {
    setActionInProgress('queue');
    try {
      const response = await api.post('/operations/generate-renewals');
      if (response.data.success) {
        showNotification(response.data.message || 'Renewal queue generated successfully!');
        handleCheckExpiring(); // Re-scan to update status columns
      }
    } catch (err) {
      console.error('Generate Renewal Queue Error:', err);
      showNotification('Failed to generate renewal queue', 'error');
    } finally {
      setActionInProgress(null);
    }
  };

  const handleGenerateEmails = async () => {
    setActionInProgress('emails');
    try {
      const response = await api.post('/operations/generate-emails');
      if (response.data.success) {
        showNotification(response.data.message || 'Emails compiled successfully!');
      }
    } catch (err) {
      console.error('Generate Emails Error:', err);
      showNotification('Failed to generate emails', 'error');
    } finally {
      setActionInProgress(null);
    }
  };

  const handleSyncStatus = async () => {
    setActionInProgress('sync');
    try {
      const response = await api.post('/operations/sync');
      if (response.data.success) {
        showNotification(response.data.message || 'Brand statuses synchronized successfully.');
        handleCheckExpiring();
      }
    } catch (err) {
      console.error('Sync Status Error:', err);
      showNotification('Failed to synchronize brand statuses', 'error');
    } finally {
      setActionInProgress(null);
    }
  };

  const handleRefreshDashboard = async () => {
    setActionInProgress('refresh');
    try {
      const response = await api.post('/operations/refresh-dashboard');
      if (response.data.success) {
        showNotification(response.data.message || 'Dashboard refreshed successfully.');
        handleCheckExpiring();
      }
    } catch (err) {
      console.error('Refresh Dashboard Error:', err);
      showNotification('Failed to refresh dashboard stats', 'error');
    } finally {
      setActionInProgress(null);
    }
  };

  // Row Specific Actions
  const handleToggleIgnore = async (brandId) => {
    try {
      const response = await api.post(`/operations/toggle-ignore/${brandId}`);
      if (response.data.success) {
        showNotification(response.data.message);
        handleCheckExpiring(); // reload results
      }
    } catch (err) {
      console.error('Toggle Ignore Error:', err);
      showNotification('Failed to toggle ignore setting', 'error');
    }
  };

  const handleCreateRenewal = async (brandId) => {
    try {
      const response = await api.post('/renewals', { brandId, remarks: 'Manually initiated via Operations scanning' });
      if (response.data.success) {
        showNotification(`Created renewal record ${response.data.data.renewalId} successfully!`);
        handleCheckExpiring();
      }
    } catch (err) {
      console.error('Create Renewal Error:', err);
      showNotification(err.response?.data?.message || 'Failed to create renewal record', 'error');
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Title Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h5" fontWeight="700" color="text.primary">
          Manual Operations Panel
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Monitor token lifecycles, trigger bulk renewal pipelines, and synchronize backend statuses.
        </Typography>
      </Box>

      {/* Button Console Grid */}
      <Paper sx={{ p: 3, mb: 4, borderRadius: 2 }} variant="outlined" elevation={0}>
        <Typography variant="subtitle1" fontWeight="700" sx={{ mb: 2 }}>
          System Control Console
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={2.4}>
            <Button
              variant="contained"
              fullWidth
              startIcon={<SearchIcon />}
              onClick={handleCheckExpiring}
              disabled={loading || !!actionInProgress}
              sx={{ py: 1.2 }}
            >
              Scan Expiring
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Button
              variant="outlined"
              fullWidth
              color="primary"
              startIcon={actionInProgress === 'queue' ? <CircularProgress size={20} /> : <RenewalIcon />}
              onClick={handleGenerateRenewalQueue}
              disabled={loading || !!actionInProgress}
              sx={{ py: 1.2 }}
            >
              Generate Queue
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Button
              variant="outlined"
              fullWidth
              color="info"
              startIcon={actionInProgress === 'emails' ? <CircularProgress size={20} /> : <EmailIcon />}
              onClick={handleGenerateEmails}
              disabled={loading || !!actionInProgress}
              sx={{ py: 1.2 }}
            >
              Generate Emails
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Button
              variant="outlined"
              fullWidth
              color="warning"
              startIcon={actionInProgress === 'sync' ? <CircularProgress size={20} /> : <SyncIcon />}
              onClick={handleSyncStatus}
              disabled={loading || !!actionInProgress}
              sx={{ py: 1.2 }}
            >
              Sync Status
            </Button>
          </Grid>
          <Grid item xs={12} sm={6} md={2.4}>
            <Button
              variant="outlined"
              fullWidth
              color="secondary"
              startIcon={actionInProgress === 'refresh' ? <CircularProgress size={20} /> : <RefreshIcon />}
              onClick={handleRefreshDashboard}
              disabled={loading || !!actionInProgress}
              sx={{ py: 1.2 }}
            >
              Refresh Stats
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Expiring List Table */}
      <Paper sx={{ borderRadius: 2 }} variant="outlined" elevation={0}>
        <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography variant="h6" fontWeight="600">
              Expiring Soon & Expired Tokens
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Brands expiring in 7 days or less, or already expired.
            </Typography>
          </Box>
          <Chip
            label={`${totalFound} Brands Found`}
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 'bold' }}
          />
        </Box>
        <Divider />

        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" py={8}>
            <CircularProgress />
            <Typography sx={{ ml: 2 }} color="text.secondary">Scanning system tokens...</Typography>
          </Box>
        ) : scanResults.length === 0 ? (
          <Box py={8} textAlign="center">
            <Typography color="text.secondary">No brands found expiring soon or expired (within 7 days).</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Brand Name</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Client ID</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Days Remaining</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Action Required</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', align: 'center' }}>Workflow Trigger</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {scanResults.map((row) => (
                  <TableRow key={row.brandId} hover>
                    <TableCell sx={{ fontWeight: '600' }}>{row.name}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{row.clientId}</TableCell>
                    <TableCell>
                      <Chip
                        label={row.status}
                        size="small"
                        color={
                          row.status === 'Healthy' ? 'success' :
                          row.status === 'Expiring Soon' ? 'warning' :
                          row.status === 'Expired' ? 'error' : 'default'
                        }
                        sx={{ fontWeight: 'bold' }}
                      />
                    </TableCell>
                    <TableCell>
                      {row.daysRemaining < 0 ? (
                        <Typography variant="body2" color="error.main" fontWeight="bold">
                          Expired ({Math.abs(row.daysRemaining)} days ago)
                        </Typography>
                      ) : row.daysRemaining === 0 ? (
                        <Typography variant="body2" color="warning.main" fontWeight="bold">
                          Expires Today
                        </Typography>
                      ) : (
                        <Typography variant="body2" fontWeight="500">
                          {row.daysRemaining} days left
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={row.actionRequired}
                        size="small"
                        color={
                          row.actionRequired === 'Needs Renewal' ? 'warning' :
                          row.actionRequired === 'Ignored' ? 'default' : 'success'
                        }
                        variant={row.actionRequired === 'Ignored' ? 'outlined' : 'filled'}
                        sx={{ fontWeight: '600' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={1}>
                        {row.actionRequired === 'Needs Renewal' && (
                          <Button
                            size="small"
                            variant="contained"
                            color="warning"
                            startIcon={<StartIcon />}
                            onClick={() => handleCreateRenewal(row.brandId)}
                          >
                            Create Renewal
                          </Button>
                        )}
                        {row.ignoredForRenewal ? (
                          <Tooltip title="Unignore brand from calculations">
                            <IconButton
                              size="small"
                              color="success"
                              onClick={() => handleToggleIgnore(row.brandId)}
                              sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}
                            >
                              <UnignoreIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Ignore brand from calculations">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => handleToggleIgnore(row.brandId)}
                              sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}
                            >
                              <IgnoreIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={notification.severity} onClose={() => setNotification({ ...notification, open: false })}>
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Operations;
