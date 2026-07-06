import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import {
  Grid,
  Paper,
  Box,
  Typography,
  Card,
  CardContent,
  IconButton,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Chip,
  Button,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  Alert
} from '@mui/material';
import {
  Search as SearchIcon,
  Business as BusinessIcon,
  CheckCircle as HealthyIcon,
  Warning as ExpiringIcon,
  Error as ExpiredIcon,
  PauseCircleFilled as InactiveIcon,
  TrendingUp as ActivityIcon,
  ArrowForward as ArrowForwardIcon,
  Add as AddIcon,
  Autorenew as AutorenewIcon,
  HourglassEmpty as HourglassIcon,
  FactCheck as ApprovalIcon,
  CheckCircle as CompletedIcon,
  Cancel as CancelIcon,
  NotificationImportant as AlertIcon
} from '@mui/icons-material';
import { Stack } from '@mui/material';

const Dashboard = () => {
  const navigate = useNavigate();
  const [quickSearch, setQuickSearch] = useState('');
  const [startRenewalLoading, setStartRenewalLoading] = useState(false);
  const [startRenewalError, setStartRenewalError] = useState('');

  // Fetch Dashboard Stats from API
  const { data: dashboardData, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const response = await api.get('/dashboard');
      return response.data.data;
    }
  });

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      navigate(`/brands?search=${encodeURIComponent(quickSearch.trim())}`);
    }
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

  const getActionBadge = (action) => {
    switch (action) {
      case 'CREATE':
        return { color: 'success', text: 'CREATE' };
      case 'EDIT':
        return { color: 'info', text: 'EDIT' };
      case 'DELETE':
        return { color: 'error', text: 'DELETE' };
      default:
        return { color: 'default', text: action };
    }
  };

  const calculateDaysRemaining = (expiryDate) => {
    if (!expiryDate) return null;
    const diff = new Date(expiryDate).getTime() - new Date().getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
    return days;
  };

  const renderDaysBadge = (brand) => {
    const pDays = calculateDaysRemaining(brand.primaryExpiry);
    const sDays = calculateDaysRemaining(brand.secondaryExpiry);

    let daysStr = '';
    let isExpired = false;

    if (pDays !== null && sDays !== null) {
      const minDays = Math.min(pDays, sDays);
      daysStr = minDays < 0 ? `${Math.abs(minDays)}d expired` : `${minDays}d left`;
      isExpired = minDays < 0;
    } else if (pDays !== null) {
      daysStr = pDays < 0 ? `${Math.abs(pDays)}d expired` : `${pDays}d left`;
      isExpired = pDays < 0;
    } else if (sDays !== null) {
      daysStr = sDays < 0 ? `${Math.abs(sDays)}d expired` : `${sDays}d left`;
      isExpired = sDays < 0;
    } else {
      return <Chip label="No Expiry" size="small" variant="outlined" />;
    }

    return (
      <Chip 
        label={daysStr} 
        size="small" 
        sx={{
          fontWeight: 600,
          fontSize: '0.75rem',
          bgcolor: isExpired ? 'rgba(211, 47, 47, 0.1)' : 'rgba(25, 118, 210, 0.1)',
          color: isExpired ? '#D32F2F' : '#1976D2'
        }} 
      />
    );
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (isError) {
    return (
      <Alert severity="error" sx={{ my: 3 }} action={<Button onClick={() => refetch()} color="inherit">Retry</Button>}>
        Error loading dashboard analytics: {error?.message || 'Server connection error.'}
      </Alert>
    );
  }

  const { 
    summary, 
    recentActivities, 
    latestUpdatedBrands, 
    expiringBrands, 
    recentRenewals = [], 
    upcomingRenewals = [] 
  } = dashboardData;

  const handleStartRenewal = async (brandId) => {
    setStartRenewalLoading(true);
    setStartRenewalError('');
    try {
      const response = await api.post('/renewals', { brandId });
      if (response.data.success) {
        refetch();
        navigate(`/renewals/${response.data.data._id}`);
      }
    } catch (err) {
      setStartRenewalError(err.response?.data?.message || 'Failed to initiate renewal workflow.');
      console.error(err);
    } finally {
      setStartRenewalLoading(false);
    }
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

  const cardStats = [
    { title: 'Total Brands', value: summary.totalBrands, icon: <BusinessIcon />, color: '#1976D2', bg: 'rgba(25, 118, 210, 0.1)' },
    { title: 'Healthy Tokens', value: summary.healthy, icon: <HealthyIcon />, color: '#2E7D32', bg: 'rgba(46, 125, 50, 0.1)' },
    { title: 'Expiring Soon', value: summary.expiringSoon, icon: <ExpiringIcon />, color: '#ED6C02', bg: 'rgba(237, 108, 2, 0.1)' },
    { title: 'Expired Tokens', value: summary.expired, icon: <ExpiredIcon />, color: '#D32F2F', bg: 'rgba(211, 47, 47, 0.1)' },
  ];

  const renewalCardStats = [
    { title: 'Renewals In Progress', value: summary.renewalsInProgress || 0, icon: <AutorenewIcon />, color: '#7C3AED', bg: 'rgba(124, 58, 237, 0.1)', statusFilter: 'Waiting for RML' },
    { title: 'Waiting for RML', value: summary.waitingForRML || 0, icon: <HourglassIcon />, color: '#D946EF', bg: 'rgba(217, 70, 239, 0.1)', statusFilter: 'Waiting for RML' },
    { title: 'Pending Approval', value: summary.pendingApproval || 0, icon: <ApprovalIcon />, color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)', statusFilter: 'Pending Approval' },
    { title: 'Completed This Month', value: summary.completedThisMonth || 0, icon: <CompletedIcon />, color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)', statusFilter: 'Completed' },
    { title: 'Cancelled', value: summary.cancelled || 0, icon: <CancelIcon />, color: '#EF4444', bg: 'rgba(239, 68, 68, 0.1)', statusFilter: 'Cancelled' }
  ];

  return (
    <Box>
      {/* Top Welcome & Search Section */}
      <Box sx={{ mb: 4, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" fontWeight="700" color="text.primary">
            Route Mobile Token CRM Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Overview of Route Mobile JWT tokens health, operational status, and renewal workflows
          </Typography>
        </Box>
        
        {/* Quick Search */}
        <Box component="form" onSubmit={handleSearchSubmit} sx={{ minWidth: { xs: '100%', md: 320 } }}>
          <TextField
            size="small"
            placeholder="Quick search by brand name, client ID..."
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: quickSearch && (
                <Button size="small" type="submit" sx={{ minWidth: 0, px: 1, py: 0.5 }}>
                  Go
                </Button>
              )
            }}
          />
        </Box>
      </Box>

      {/* Start Renewal Global Error */}
      {startRenewalError && (
        <Alert severity="error" onClose={() => setStartRenewalError('')} sx={{ mb: 3 }}>
          {startRenewalError}
        </Alert>
      )}

      {/* Dashboard Action Alerts */}
      {(summary.pendingApproval > 0 || summary.waitingForRML > 0 || upcomingRenewals.length > 0) && (
        <Stack spacing={1.5} sx={{ mb: 4 }}>
          {upcomingRenewals.length > 0 && (
            <Alert 
              severity="warning" 
              icon={<AlertIcon />}
              action={
                <Button color="inherit" size="small" onClick={() => navigate('/brands')}>
                  View Directory
                </Button>
              }
            >
              There are <b>{upcomingRenewals.length}</b> brands requiring token renewals with no active renewal workflow started.
            </Alert>
          )}
          {summary.waitingForRML > 0 && (
            <Alert 
              severity="info"
              action={
                <Button color="inherit" size="small" onClick={() => navigate('/renewals?status=Waiting for RML')}>
                  Track Requests
                </Button>
              }
            >
              There are <b>{summary.waitingForRML}</b> renewals waiting for Route Mobile response.
            </Alert>
          )}
          {summary.pendingApproval > 0 && (
            <Alert 
              severity="success"
              action={
                <Button color="inherit" size="small" onClick={() => navigate('/renewals?status=Pending Approval')}>
                  Review Approvals
                </Button>
              }
            >
              There are <b>{summary.pendingApproval}</b> token renewals pending admin approval.
            </Alert>
          )}
        </Stack>
      )}

      {/* Summary Cards Row 1: Token Health */}
      <Typography variant="subtitle2" fontWeight="700" color="text.secondary" sx={{ mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.8px', fontSize: '0.72rem' }}>
        Token Health Overview
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {cardStats.map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.title}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ p: 2.5, flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight="600">
                    {card.title}
                  </Typography>
                  <Avatar sx={{ bgcolor: card.bg, color: card.color, width: 42, height: 42 }}>
                    {card.icon}
                  </Avatar>
                </Box>
                <Typography variant="h4" component="div" fontWeight="700">
                  {card.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Summary Cards Row 2: Workflow Metrics */}
      <Typography variant="subtitle2" fontWeight="700" color="text.secondary" sx={{ mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.8px', fontSize: '0.72rem' }}>
        Token Renewal Workflows
      </Typography>
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {renewalCardStats.map((card) => (
          <Grid item xs={12} sm={6} md={2.4} key={card.title}>
            <Card 
              sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 2 }
              }}
              onClick={() => navigate(card.title === 'Renewals In Progress' ? '/renewals' : `/renewals?status=${encodeURIComponent(card.statusFilter)}`)}
            >
              <CardContent sx={{ p: 2.2, flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" fontWeight="600" sx={{ whiteSpace: 'nowrap' }}>
                    {card.title}
                  </Typography>
                  <Avatar sx={{ bgcolor: card.bg, color: card.color, width: 34, height: 34 }}>
                    {card.icon}
                  </Avatar>
                </Box>
                <Typography variant="h5" component="div" fontWeight="700">
                  {card.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Main Content Layout */}
      <Grid container spacing={3}>
        {/* Expiring Brands Table & Recent Renewals Table */}
        <Grid item xs={12} lg={8}>
          {/* Expiring Brands Table */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
              <Box>
                <Typography variant="h6" fontWeight="600">
                  Expiring / Expired Tokens
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Tokens needing active monitoring and prompt renewal
                </Typography>
              </Box>
              <Button 
                variant="outlined" 
                size="small" 
                onClick={() => navigate('/brands')}
                endIcon={<ArrowForwardIcon />}
              >
                View All
              </Button>
            </Box>

            {expiringBrands.length === 0 ? (
              <Box sx={{ py: 6, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <HealthyIcon sx={{ fontSize: 48, color: 'success.main', mb: 1.5 }} />
                <Typography variant="subtitle1" fontWeight="600" color="text.primary">
                  All active tokens are healthy!
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  No Route Mobile JWT tokens are expired or expiring within 7 days.
                </Typography>
              </Box>
            ) : (
              <TableContainer sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Brand Name</TableCell>
                      <TableCell>Client ID</TableCell>
                      <TableCell>Time Remaining</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {expiringBrands.map((brand) => {
                      const colors = getStatusChipColor(brand.status);
                      return (
                        <TableRow key={brand._id} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{brand.name}</TableCell>
                          <TableCell>{brand.clientId}</TableCell>
                          <TableCell>{renderDaysBadge(brand)}</TableCell>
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
                          <TableCell align="right">
                            <Button 
                              size="small" 
                              onClick={() => navigate(`/brands/${brand._id}`)}
                            >
                              Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>

          {/* Recent Renewals Table */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
              <Box>
                <Typography variant="h6" fontWeight="600">
                  Recent Renewals Activity
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Latest status updates on active and completed renewal workflows
                </Typography>
              </Box>
              <Button 
                variant="outlined" 
                size="small" 
                onClick={() => navigate('/renewals')}
                endIcon={<ArrowForwardIcon />}
              >
                View All
              </Button>
            </Box>

            {recentRenewals.length === 0 ? (
              <Box sx={{ py: 6, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  No renewal workflows started yet.
                </Typography>
              </Box>
            ) : (
              <TableContainer sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Renewal ID</TableCell>
                      <TableCell>Brand</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Requested Date</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentRenewals.map((ren) => {
                      const colors = getRenewalStatusColor(ren.status);
                      return (
                        <TableRow key={ren._id} hover>
                          <TableCell sx={{ fontWeight: 600 }}>{ren.renewalId}</TableCell>
                          <TableCell sx={{ fontWeight: 500 }}>{ren.brandId?.name || 'Deleted Brand'}</TableCell>
                          <TableCell>
                            <Chip 
                              label={ren.status} 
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
                            {ren.requestedDate ? new Date(ren.requestedDate).toLocaleDateString() : 'Not Requested'}
                          </TableCell>
                          <TableCell align="right">
                            <Button 
                              size="small" 
                              onClick={() => navigate(`/renewals/${ren._id}`)}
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
            )}
          </Paper>

          {/* Latest Updated Brands */}
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
              <Box>
                <Typography variant="h6" fontWeight="600">
                  Recently Updated Brands
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Latest modifications made to client profiles
                </Typography>
              </Box>
              <Button 
                variant="outlined" 
                size="small" 
                onClick={() => navigate('/brands')}
                endIcon={<ArrowForwardIcon />}
              >
                View All
              </Button>
            </Box>

            <TableContainer sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ width: 40 }}></TableCell>
                    <TableCell>Brand Name</TableCell>
                    <TableCell>Client ID</TableCell>
                    <TableCell>RML Username</TableCell>
                    <TableCell>Updated At</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {latestUpdatedBrands.map((brand) => (
                    <TableRow key={brand._id} hover onClick={() => navigate(`/brands/${brand._id}`)} sx={{ cursor: 'pointer' }}>
                      <TableCell sx={{ width: 40, pr: 0 }}>
                        <BusinessIcon color="action" fontSize="small" />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{brand.name}</TableCell>
                      <TableCell>{brand.clientId}</TableCell>
                      <TableCell>{brand.rmlUsername}</TableCell>
                      <TableCell color="text.secondary">
                        {new Date(brand.updatedAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* Sidebar Panel: Activity Log & Upcoming Actions */}
        <Grid item xs={12} lg={4}>
          {/* Upcoming Renewals Panel */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
              <Avatar sx={{ bgcolor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444', width: 34, height: 34 }}>
                <AlertIcon fontSize="small" />
              </Avatar>
              <Box>
                <Typography variant="subtitle1" fontWeight="600">
                  Upcoming Actions
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Brands needing active renewal request
                </Typography>
              </Box>
            </Box>

            {upcomingRenewals.length === 0 ? (
              <Box sx={{ py: 3, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  No upcoming actions needed!
                </Typography>
              </Box>
            ) : (
              <List sx={{ p: 0 }}>
                {upcomingRenewals.map((brand, idx) => (
                  <React.Fragment key={brand._id}>
                    <ListItem 
                      disablePadding 
                      sx={{ 
                        py: 1.5, 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center' 
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography variant="body2" fontWeight="700">
                            {brand.name}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="caption" color="text.secondary" display="block">
                            Expiry: <b>{brand.primaryExpiry ? new Date(brand.primaryExpiry).toLocaleDateString() : 'Expired'}</b>
                          </Typography>
                        }
                      />
                      <Button
                        variant="contained"
                        size="small"
                        color="primary"
                        disabled={startRenewalLoading}
                        onClick={() => handleStartRenewal(brand._id)}
                        sx={{ fontSize: '0.75rem', py: 0.5, px: 1, minWidth: 0, textTransform: 'none' }}
                      >
                        Start
                      </Button>
                    </ListItem>
                    {idx < upcomingRenewals.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            )}
          </Paper>

          {/* Recent Activity Log */}
          <Paper sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
              <Avatar sx={{ bgcolor: 'rgba(25, 118, 210, 0.1)', color: '#1976D2' }}>
                <ActivityIcon />
              </Avatar>
              <Box>
                <Typography variant="h6" fontWeight="600">
                  Audit Activity Log
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Recent mutations and workflow actions
                </Typography>
              </Box>
            </Box>

            {recentActivities.length === 0 ? (
              <Box sx={{ py: 8, textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  No recent activity logged yet.
                </Typography>
              </Box>
            ) : (
              <List sx={{ p: 0 }}>
                {recentActivities.map((act, index) => {
                  const badge = getActionBadge(act.action);
                  return (
                    <React.Fragment key={act._id}>
                      <ListItem alignItems="flex-start" sx={{ px: 0, py: 2 }}>
                        <ListItemAvatar sx={{ minWidth: 42 }}>
                          <Avatar sx={{ bgcolor: 'rgba(243, 244, 246, 1)', width: 32, height: 32, mt: 0.5 }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                              {act.performedBy?.charAt(0).toUpperCase()}
                            </Typography>
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 0.5, mb: 0.5 }}>
                              <Chip 
                                label={badge.text} 
                                color={badge.color} 
                                size="small" 
                                sx={{ 
                                  height: 18, 
                                  fontSize: '0.65rem', 
                                  fontWeight: 700,
                                  borderRadius: '4px'
                                }} 
                              />
                              <Typography variant="caption" color="text.secondary">
                                {new Date(act.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                              </Typography>
                            </Box>
                          }
                          secondary={
                            <Typography variant="body2" color="text.primary" sx={{ display: 'inline', fontSize: '0.85rem', lineHeight: 1.4 }}>
                              {act.description}{' '}
                              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                                Performed by: <b>{act.performedBy}</b>
                              </Typography>
                            </Typography>
                          }
                        />
                      </ListItem>
                      {index < recentActivities.length - 1 && <Divider component="li" />}
                    </React.Fragment>
                  );
                })}
              </List>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
