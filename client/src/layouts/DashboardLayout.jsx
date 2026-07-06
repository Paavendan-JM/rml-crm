import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Chip,
  Tooltip,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  Business as BusinessIcon,
  ExitToApp as LogoutIcon,
  AccountCircle as AccountCircleIcon,
  History as HistoryIcon,
  Key as KeyIcon,
  Autorenew as AutorenewIcon,
  HourglassEmpty as HourglassIcon,
  FactCheck as ApprovalIcon,
  CheckCircle as CompletedIcon,
  Cancel as CancelIcon,
  Email as EmailIcon,
  Settings as OperationsIcon
} from '@mui/icons-material';

const drawerWidth = 260;

const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate('/login');
  };

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
    { text: 'Brands Management', icon: <BusinessIcon />, path: '/brands' },
    { text: 'Email Center', icon: <EmailIcon />, path: '/email-center' },
    { text: 'Operations Panel', icon: <OperationsIcon />, path: '/operations' }
  ];

  const renewalItems = [
    { text: 'All Renewals', icon: <AutorenewIcon />, path: '/renewals' },
    { text: 'Pending Approval', icon: <ApprovalIcon />, path: '/renewals?status=Pending Approval' },
    { text: 'Waiting for RML', icon: <HourglassIcon />, path: '/renewals?status=Waiting for RML' },
    { text: 'Completed', icon: <CompletedIcon />, path: '/renewals?status=Completed' },
    { text: 'Cancelled', icon: <CancelIcon />, path: '/renewals?status=Cancelled' }
  ];

  const isItemActive = (path) => {
    const [pathname, search] = path.split('?');
    if (pathname === '/') {
      return location.pathname === '/';
    }
    const pathMatches = location.pathname === pathname;
    if (!pathMatches) return false;
    
    if (search) {
      return location.search.includes(search);
    }
    
    if (pathname === '/renewals' && location.search) {
      return false;
    }
    
    return true;
  };

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#111827', color: '#fff' }}>
      {/* Brand Header */}
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Avatar sx={{ bgcolor: '#1976D2', width: 40, height: 40 }}>
          <KeyIcon />
        </Avatar>
        <Box>
          <Typography variant="subtitle1" fontWeight="700" sx={{ letterSpacing: '0.5px', lineHeight: 1.2 }}>
            RML Token
          </Typography>
          <Typography variant="caption" sx={{ color: '#9CA3AF' }}>
            Internal CRM
          </Typography>
        </Box>
      </Box>
      
      <Divider sx={{ bgcolor: 'rgba(255, 255, 255, 0.08)' }} />
      
      {/* Menu Navigation */}
      <List sx={{ px: 1.5, pt: 2, pb: 1 }}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path || 
            (item.path !== '/' && location.pathname.startsWith(item.path));
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 1.5,
                  py: 1.1,
                  px: 2,
                  color: isActive ? '#fff' : '#9CA3AF',
                  bgcolor: isActive ? '#1976D2' : 'transparent',
                  '&:hover': {
                    bgcolor: isActive ? '#1976D2' : 'rgba(255, 255, 255, 0.05)',
                    color: '#fff',
                    '& .MuiListItemIcon-root': { color: '#fff' }
                  },
                  transition: 'all 0.15s ease-in-out'
                }}
              >
                <ListItemIcon sx={{ color: isActive ? '#fff' : '#9CA3AF', minWidth: 40 }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={item.text} 
                  primaryTypographyProps={{ fontSize: '0.92rem', fontWeight: isActive ? '600' : '500' }} 
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ bgcolor: 'rgba(255, 255, 255, 0.08)' }} />

      {/* Renewal Workflow Section */}
      <Typography variant="caption" sx={{ px: 3.5, pt: 2, pb: 0.5, display: 'block', color: '#9CA3AF', fontWeight: 'bold', letterSpacing: '0.8px', fontSize: '0.72rem' }}>
        RENEWAL WORKFLOW
      </Typography>
      
      <List sx={{ px: 1.5, pb: 2, flexGrow: 1, overflowY: 'auto' }}>
        {renewalItems.map((item) => {
          const isActive = isItemActive(item.path);
          return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) setMobileOpen(false);
                }}
                sx={{
                  borderRadius: 1.5,
                  py: 0.9,
                  px: 2,
                  color: isActive ? '#fff' : '#9CA3AF',
                  bgcolor: isActive ? '#1976D2' : 'transparent',
                  '&:hover': {
                    bgcolor: isActive ? '#1976D2' : 'rgba(255, 255, 255, 0.05)',
                    color: '#fff',
                    '& .MuiListItemIcon-root': { color: '#fff' }
                  },
                  transition: 'all 0.15s ease-in-out'
                }}
              >
                <ListItemIcon sx={{ color: isActive ? '#fff' : '#9CA3AF', minWidth: 40, '& .MuiSvgIcon-root': { fontSize: '1.25rem' } }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={item.text} 
                  primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: isActive ? '600' : '500' }} 
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ bgcolor: 'rgba(255, 255, 255, 0.08)' }} />

      {/* Footer User Info */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: '#1F2937' }}>
        <Avatar sx={{ bgcolor: '#4B5563', width: 36, height: 36 }}>
          {user?.username?.charAt(0).toUpperCase() || 'U'}
        </Avatar>
        <Box sx={{ overflow: 'hidden', flexGrow: 1 }}>
          <Typography variant="body2" fontWeight="600" noWrap sx={{ color: '#F9FAFB' }}>
            {user?.username}
          </Typography>
          <Chip 
            label={user?.role === 'admin' ? 'Administrator' : 'Viewer'} 
            size="small" 
            sx={{ 
              height: 18, 
              fontSize: '0.68rem', 
              fontWeight: 700, 
              bgcolor: user?.role === 'admin' ? 'rgba(25, 118, 210, 0.2)' : 'rgba(156, 163, 175, 0.2)',
              color: user?.role === 'admin' ? '#90CAF9' : '#D1D5DB',
              border: 'none',
              mt: 0.3
            }} 
          />
        </Box>
        <Tooltip title="Log Out">
          <IconButton onClick={handleLogout} size="small" sx={{ color: '#9CA3AF', '&:hover': { color: '#EF4444' } }}>
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F5F7FA' }}>
      {/* Top Header */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          bgcolor: '#FFFFFF',
          borderBottom: '1px solid #E5E7EB',
          color: '#1F2937'
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" fontWeight="600" sx={{ fontSize: '1.15rem', display: { xs: 'none', sm: 'block' } }}>
              Route Mobile Token Management
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
              Role: <b>{user?.role === 'admin' ? 'Admin' : 'Viewer'}</b>
            </Typography>
            
            <IconButton onClick={handleMenuOpen} size="small">
              <Avatar sx={{ width: 34, height: 34, bgcolor: '#1976D2', fontSize: '0.95rem' }}>
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </Avatar>
            </IconButton>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              PaperProps={{
                elevation: 2,
                sx: {
                  mt: 1.5,
                  minWidth: 160,
                  borderRadius: 2,
                  '& .MuiMenuItem-root': { py: 1.2 }
                }
              }}
            >
              <MenuItem disabled sx={{ opacity: '1 !important' }}>
                <Box>
                  <Typography variant="body2" fontWeight="600" color="text.primary">
                    {user?.username}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user?.role === 'admin' ? 'System Administrator' : 'Viewer Mode'}
                  </Typography>
                </Box>
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout} sx={{ color: '#D32F2F', gap: 1 }}>
                <LogoutIcon fontSize="small" />
                Log Out
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar Navigation */}
      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        aria-label="mailbox folders"
      >
        {/* Mobile drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, border: 'none' }
          }}
        >
          {drawerContent}
        </Drawer>
        {/* Desktop drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, borderRight: '1px solid #E5E7EB' }
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      {/* Main View Container */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2.5, sm: 4 },
          width: { md: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          boxSizing: 'border-box',
          mt: '64px', // Toolbar height offset
          bgcolor: '#F5F7FA'
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};

export default DashboardLayout;
