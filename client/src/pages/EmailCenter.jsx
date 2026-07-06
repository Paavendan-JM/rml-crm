import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Paper,
  Stack,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Switch,
  FormControlLabel,
  Snackbar,
  Alert,
  Tooltip
} from '@mui/material';
import {
  Email as EmailIcon,
  History as HistoryIcon,
  Topic as TemplateIcon,
  Settings as SettingsIcon,
  Visibility as ViewIcon,
  FileCopy as DuplicateIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Send as SendIcon,
  Add as AddIcon
} from '@mui/icons-material';
import api from '../services/api';
import EmailPreviewDialog from '../components/EmailPreviewDialog';

const EmailCenter = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [brands, setBrands] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [history, setHistory] = useState([]);
  const [config, setConfig] = useState(null);
  
  // Selection states for Email Generation
  const [selectedBrandId, setSelectedBrandId] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  // Modal State for Templates (Edit/New)
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [currentTemplate, setCurrentTemplate] = useState(null); // null means "New Template"
  const [templateName, setTemplateName] = useState('');
  const [templateSubject, setTemplateSubject] = useState('');
  const [templateBody, setTemplateBody] = useState('');
  const [templateEnabled, setTemplateEnabled] = useState(true);

  // Dialog State for Viewing Sent Log
  const [viewLogOpen, setViewLogOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  // Notification State
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchBrands();
    fetchTemplates();
    fetchHistory();
    fetchConfig();
  }, []);

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  // Fetch API handlers
  const fetchBrands = async () => {
    try {
      const response = await api.get('/brands?limit=100');
      if (response.data.success) {
        setBrands(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching brands:', err);
    }
  };

  const fetchTemplates = async () => {
    try {
      const response = await api.get('/email/templates');
      if (response.data.success) {
        setTemplates(response.data.data);
        if (response.data.data.length > 0 && !selectedTemplateId) {
          const enabled = response.data.data.find(t => t.enabled);
          setSelectedTemplateId(enabled ? enabled._id : response.data.data[0]._id);
        }
      }
    } catch (err) {
      console.error('Error fetching templates:', err);
    }
  };

  const fetchHistory = async () => {
    try {
      const response = await api.get('/email/history');
      if (response.data.success) {
        setHistory(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching history:', err);
    }
  };

  const fetchConfig = async () => {
    try {
      const response = await api.get('/email/config');
      if (response.data.success) {
        setConfig(response.data.data);
      }
    } catch (err) {
      console.error('Error fetching config:', err);
    }
  };

  // Configuration actions
  const handleConfigChange = (field, value) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveConfig = async () => {
    try {
      const response = await api.patch('/email/config', config);
      if (response.data.success) {
        setConfig(response.data.data);
        showNotification('Email configuration saved successfully!');
      }
    } catch (err) {
      console.error('Error updating config:', err);
      showNotification('Failed to save configuration settings', 'error');
    }
  };

  // Template actions
  const handleOpenTemplateModal = (template = null) => {
    if (template) {
      setCurrentTemplate(template);
      setTemplateName(template.name);
      setTemplateSubject(template.subject);
      setTemplateBody(template.body);
      setTemplateEnabled(template.enabled);
    } else {
      setCurrentTemplate(null);
      setTemplateName('');
      setTemplateSubject('');
      setTemplateBody('');
      setTemplateEnabled(true);
    }
    setTemplateModalOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!templateName || !templateSubject || !templateBody) {
      showNotification('Please fill in all template fields', 'warning');
      return;
    }
    
    try {
      if (currentTemplate) {
        // Edit template
        const response = await api.patch(`/email/templates/${currentTemplate._id}`, {
          name: templateName,
          subject: templateSubject,
          body: templateBody,
          enabled: templateEnabled
        });
        if (response.data.success) {
          showNotification('Template updated successfully');
          fetchTemplates();
        }
      } else {
        // Create template
        const response = await api.post('/email/templates', {
          name: templateName,
          subject: templateSubject,
          body: templateBody,
          enabled: templateEnabled
        });
        if (response.data.success) {
          showNotification('Template created successfully');
          fetchTemplates();
        }
      }
      setTemplateModalOpen(false);
    } catch (err) {
      console.error('Error saving template:', err);
      showNotification(err.response?.data?.message || 'Error saving template', 'error');
    }
  };

  const handleDeleteTemplate = async (id) => {
    if (window.confirm('Are you sure you want to delete this template?')) {
      try {
        const response = await api.delete(`/email/templates/${id}`);
        if (response.data.success) {
          showNotification('Template deleted successfully');
          fetchTemplates();
        }
      } catch (err) {
        console.error('Error deleting template:', err);
        showNotification('Failed to delete template', 'error');
      }
    }
  };

  const handleToggleTemplateStatus = async (template) => {
    try {
      const response = await api.patch(`/email/templates/${template._id}`, {
        enabled: !template.enabled
      });
      if (response.data.success) {
        showNotification(`Template ${!template.enabled ? 'enabled' : 'disabled'} successfully`);
        fetchTemplates();
      }
    } catch (err) {
      console.error('Error toggling template state:', err);
    }
  };

  const handleDuplicateTemplate = async (template) => {
    try {
      const uniqueName = `${template.name} - Duplicate (${Date.now().toString().slice(-4)})`;
      const response = await api.post('/email/templates', {
        name: uniqueName,
        subject: template.subject,
        body: template.body,
        enabled: false
      });
      if (response.data.success) {
        showNotification('Template duplicated successfully');
        fetchTemplates();
      }
    } catch (err) {
      console.error('Error duplicating template:', err);
      showNotification('Failed to duplicate template', 'error');
    }
  };

  // Mock send log handler
  const handleMockSend = async (logId) => {
    try {
      const response = await api.post('/email/send-placeholder', { emailLogId: logId });
      if (response.data.success) {
        showNotification('Mock send simulation completed!');
        fetchHistory();
      }
    } catch (err) {
      console.error('Error mock sending:', err);
      showNotification('Failed to execute mock send', 'error');
    }
  };

  const getSelectedBrand = () => {
    return brands.find(b => b._id === selectedBrandId);
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Title Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h5" fontWeight="700" color="text.primary">
          Email Center
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Draft renewal emails, customize operational configurations, and manage message templates.
        </Typography>
      </Box>

      {/* Tabs */}
      <Paper sx={{ mb: 3, borderRadius: 2 }} elevation={0} variant="outlined">
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          indicatorColor="primary"
          textColor="primary"
          sx={{ px: 2, borderBottom: '1px solid #E5E7EB' }}
        >
          <Tab icon={<EmailIcon fontSize="small" />} iconPosition="start" label="Generate Request" />
          <Tab icon={<HistoryIcon fontSize="small" />} iconPosition="start" label="Sent Requests Log" />
          <Tab icon={<TemplateIcon fontSize="small" />} iconPosition="start" label="Templates" />
          <Tab icon={<SettingsIcon fontSize="small" />} iconPosition="start" label="Configuration" />
        </Tabs>

        {/* Tab 0: Generate Request */}
        {activeTab === 0 && (
          <Box sx={{ p: 3 }}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card sx={{ height: '100%' }} variant="outlined">
                  <CardContent>
                    <Typography variant="h6" fontWeight="600" sx={{ mb: 3 }}>
                      Configure Email Draft
                    </Typography>
                    
                    <Stack spacing={3}>
                      <FormControl fullWidth>
                        <InputLabel id="brand-select-label">Select Brand Client</InputLabel>
                        <Select
                          labelId="brand-select-label"
                          id="brand-select"
                          value={selectedBrandId}
                          label="Select Brand Client"
                          onChange={(e) => setSelectedBrandId(e.target.value)}
                        >
                          <MenuItem value="">
                            <em>Choose a brand...</em>
                          </MenuItem>
                          {brands.map(b => (
                            <MenuItem key={b._id} value={b._id}>
                              {b.name} ({b.rmlUsername})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <FormControl fullWidth disabled={templates.length === 0}>
                        <InputLabel id="template-select-label">Select Template</InputLabel>
                        <Select
                          labelId="template-select-label"
                          id="template-select"
                          value={selectedTemplateId}
                          label="Select Template"
                          onChange={(e) => setSelectedTemplateId(e.target.value)}
                        >
                          {templates.map(t => (
                            <MenuItem key={t._id} value={t._id}>
                              {t.name} {!t.enabled && '(Disabled)'}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <Button
                        variant="contained"
                        size="large"
                        startIcon={<EmailIcon />}
                        onClick={() => {
                          if (!selectedBrandId) {
                            showNotification('Please select a Brand Client first', 'warning');
                            return;
                          }
                          setPreviewOpen(true);
                        }}
                        disabled={!selectedBrandId}
                        sx={{ mt: 1, py: 1.5 }}
                      >
                        Generate Token Request Email
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                {selectedBrandId ? (
                  (() => {
                    const brand = getSelectedBrand();
                    if (!brand) return null;
                    return (
                      <Card sx={{ height: '100%', bgcolor: '#FAFBFD' }} variant="outlined">
                        <CardContent>
                          <Typography variant="h6" fontWeight="600" sx={{ mb: 2.5 }}>
                            Brand Summary Snapshot
                          </Typography>
                          
                          <Stack spacing={2}>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">Brand Name:</Typography>
                              <Typography variant="body2" fontWeight="600">{brand.name}</Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">Client ID:</Typography>
                              <Typography variant="body2" fontWeight="600" sx={{ fontFamily: 'monospace' }}>{brand.clientId}</Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">RML Username:</Typography>
                              <Typography variant="body2" fontWeight="600">{brand.rmlUsername}</Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">Brand Status:</Typography>
                              <Chip
                                label={brand.status}
                                size="small"
                                color={
                                  brand.status === 'Healthy' ? 'success' :
                                  brand.status === 'Expiring Soon' ? 'warning' :
                                  brand.status === 'Expired' ? 'error' : 'default'
                                }
                                sx={{ fontWeight: 'bold', height: 22 }}
                              />
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">Primary Expiry:</Typography>
                              <Typography variant="body2" fontWeight="500">
                                {brand.primaryExpiry ? new Date(brand.primaryExpiry).toLocaleDateString() : 'None'}
                              </Typography>
                            </Box>
                            <Box display="flex" justifyContent="space-between">
                              <Typography variant="body2" color="text.secondary">Secondary Expiry:</Typography>
                              <Typography variant="body2" fontWeight="500">
                                {brand.secondaryExpiry ? new Date(brand.secondaryExpiry).toLocaleDateString() : 'None'}
                              </Typography>
                            </Box>
                          </Stack>
                        </CardContent>
                      </Card>
                    );
                  })()
                ) : (
                  <Box sx={{ border: '1px dashed #E5E7EB', borderRadius: 2, p: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '200px' }}>
                    <EmailIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1.5 }} />
                    <Typography variant="body2" color="text.secondary" textAlign="center">
                      Select a brand client on the left to load snapshot details and initialize request draft compiling.
                    </Typography>
                  </Box>
                )}
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Tab 1: Sent Requests Log */}
        {activeTab === 1 && (
          <Box sx={{ p: 3 }}>
            {history.length === 0 ? (
              <Box py={5} textAlign="center">
                <Typography color="text.secondary">No email logs found. Generate and mark an email as sent to log details here.</Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table sx={{ minWidth: 650 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 'bold' }}>Brand</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Subject</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Generated By</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Generated At</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {history.map((log) => (
                      <TableRow key={log._id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight="600">{log.brandId?.name || 'Unknown'}</Typography>
                          <Typography variant="caption" color="text.secondary" display="block">{log.brandId?.rmlUsername || ''}</Typography>
                        </TableCell>
                        <TableCell sx={{ maxWidth: 280, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {log.subject}
                        </TableCell>
                        <TableCell>{log.generatedBy}</TableCell>
                        <TableCell>{new Date(log.generatedAt).toLocaleString()}</TableCell>
                        <TableCell>
                          <Chip
                            label={log.sent ? 'Sent' : 'Draft'}
                            size="small"
                            color={log.sent ? 'success' : 'default'}
                            sx={{ fontWeight: 'bold' }}
                          />
                          {log.sent && log.sentAt && (
                            <Typography variant="caption" display="block" color="text.secondary">
                              {new Date(log.sentAt).toLocaleDateString()}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1}>
                            <Tooltip title="View Email Details">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setSelectedLog(log);
                                  setViewLogOpen(true);
                                }}
                              >
                                <ViewIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            {!log.sent && (
                              <Tooltip title="Simulate Send">
                                <IconButton
                                  size="small"
                                  color="success"
                                  onClick={() => handleMockSend(log._id)}
                                >
                                  <SendIcon fontSize="small" />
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
          </Box>
        )}

        {/* Tab 2: Templates */}
        {activeTab === 2 && (
          <Box sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 3.5 }}>
              <Typography variant="h6" fontWeight="600">Custom Email Templates</Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => handleOpenTemplateModal()}
              >
                Add Template
              </Button>
            </Box>

            <Grid container spacing={3.5}>
              {templates.map(t => (
                <Grid item xs={12} md={6} key={t._id}>
                  <Card variant="outlined" sx={{ border: t.enabled ? '1px solid #1976D2' : '1px solid #E5E7EB' }}>
                    <CardContent>
                      <Box display="flex" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
                        <Box>
                          <Typography variant="subtitle1" fontWeight="700">{t.name}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            Subject: {t.subject}
                          </Typography>
                        </Box>
                        <Chip
                          label={t.enabled ? 'Enabled' : 'Disabled'}
                          size="small"
                          color={t.enabled ? 'primary' : 'default'}
                          onClick={() => handleToggleTemplateStatus(t)}
                          sx={{ cursor: 'pointer', fontWeight: 'bold' }}
                        />
                      </Box>

                      <Box
                        sx={{
                          p: 1.5,
                          bgcolor: '#F9FAFB',
                          borderRadius: 1.5,
                          fontSize: '0.8rem',
                          fontFamily: 'monospace',
                          maxHeight: '120px',
                          overflowY: 'hidden',
                          textOverflow: 'ellipsis',
                          mb: 2
                        }}
                      >
                        {t.body}
                      </Box>

                      <Stack direction="row" spacing={1.5} justifyContent="flex-end">
                        <Tooltip title="Duplicate Template">
                          <IconButton size="small" onClick={() => handleDuplicateTemplate(t)}>
                            <DuplicateIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit Template">
                          <IconButton size="small" color="primary" onClick={() => handleOpenTemplateModal(t)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Template">
                          <IconButton size="small" color="error" onClick={() => handleDeleteTemplate(t._id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* Tab 3: Configuration */}
        {activeTab === 3 && config && (
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight="600" sx={{ mb: 3 }}>Email Sender & Target Configuration</Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Stack spacing={2.5}>
                  <TextField
                    label="From Email"
                    value={config.fromEmail || ''}
                    onChange={(e) => handleConfigChange('fromEmail', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="To Email (RML Address)"
                    value={config.toEmail || ''}
                    onChange={(e) => handleConfigChange('toEmail', e.target.value)}
                    fullWidth
                    size="small"
                    helperText="Primary recipient address for Route Mobile support requests."
                  />
                  <TextField
                    label="CC Email Address(es)"
                    value={config.ccEmail || ''}
                    onChange={(e) => handleConfigChange('ccEmail', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="BCC Email Address(es)"
                    value={config.bccEmail || ''}
                    onChange={(e) => handleConfigChange('bccEmail', e.target.value)}
                    fullWidth
                    size="small"
                  />
                </Stack>
              </Grid>

              <Grid item xs={12} md={6}>
                <Stack spacing={2.5}>
                  <TextField
                    label="Checking / Support Email"
                    value={config.checkingEmail || ''}
                    onChange={(e) => handleConfigChange('checkingEmail', e.target.value)}
                    fullWidth
                    size="small"
                    helperText="Default support callback / reply signature email. Default is paavendan@businessonbot.com."
                  />
                  <TextField
                    label="Company Name"
                    value={config.companyName || ''}
                    onChange={(e) => handleConfigChange('companyName', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Request Prefix (e.g. RML-REQ-)"
                    value={config.requestPrefix || ''}
                    onChange={(e) => handleConfigChange('requestPrefix', e.target.value)}
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Subject Prefix"
                    value={config.subjectPrefix || ''}
                    onChange={(e) => handleConfigChange('subjectPrefix', e.target.value)}
                    fullWidth
                    size="small"
                  />
                </Stack>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Default Signature Template"
                  multiline
                  rows={4}
                  value={config.defaultSignature || ''}
                  onChange={(e) => handleConfigChange('defaultSignature', e.target.value)}
                  fullWidth
                  sx={{ mt: 1 }}
                />
              </Grid>

              <Grid item xs={12}>
                <Button
                  variant="contained"
                  onClick={handleSaveConfig}
                  size="large"
                  sx={{ mt: 1, px: 4 }}
                >
                  Save Configuration
                </Button>
              </Grid>
            </Grid>
          </Box>
        )}
      </Paper>

      {/* Email Generator Dialog */}
      <EmailPreviewDialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        brandId={selectedBrandId}
        onSuccess={() => {
          showNotification('Email sent hook saved and renewal status Waiting for RML set.');
          fetchHistory();
        }}
      />

      {/* Template Edit/Create Dialog */}
      <Dialog open={templateModalOpen} onClose={() => setTemplateModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ pb: 1, borderBottom: '1px solid #E5E7EB' }}>
          {currentTemplate ? `Edit Template: ${currentTemplate.name}` : 'Create New Email Template'}
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Stack spacing={2.5}>
            <TextField
              label="Template Name"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              fullWidth
              size="small"
            />
            <TextField
              label="Subject Template"
              value={templateSubject}
              onChange={(e) => setTemplateSubject(e.target.value)}
              fullWidth
              size="small"
              helperText="Tip: You can use placeholders like {{brandName}}, {{rmlUsername}}, {{subjectPrefix}} in the subject."
            />
            <TextField
              label="Body Template Content"
              multiline
              rows={8}
              value={templateBody}
              onChange={(e) => setTemplateBody(e.target.value)}
              fullWidth
              helperText="Tip: Placeholders: {{brandName}}, {{rmlUsername}}, {{currentExpiry}}, {{requestedBy}}, {{company}}, {{supportEmail}}, {{defaultSignature}}."
            />
            <FormControlLabel
              control={
                <Switch
                  checked={templateEnabled}
                  onChange={(e) => setTemplateEnabled(e.target.checked)}
                />
              }
              label="Enabled"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid #E5E7EB' }}>
          <Button onClick={() => setTemplateModalOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleSaveTemplate} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Email Log Dialog */}
      <Dialog open={viewLogOpen} onClose={() => setViewLogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1, borderBottom: '1px solid #E5E7EB' }}>
          <Typography variant="h6" fontWeight="600">Email Request Archive Details</Typography>
          <IconButton onClick={() => setViewLogOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedLog && (
            <Stack spacing={2}>
              <Box display="flex" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Recipient:</Typography>
                <Typography variant="body2" fontWeight="600">{config?.toEmail || 'rml.tokens@routemobile.com'}</Typography>
              </Box>
              <Box display="flex" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Generated By:</Typography>
                <Typography variant="body2" fontWeight="600">{selectedLog.generatedBy}</Typography>
              </Box>
              <Box display="flex" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Generated Date:</Typography>
                <Typography variant="body2" fontWeight="600">{new Date(selectedLog.generatedAt).toLocaleString()}</Typography>
              </Box>
              <Box display="flex" justifyContent="space-between">
                <Typography variant="body2" color="text.secondary">Sent Status:</Typography>
                <Chip label={selectedLog.sent ? 'Sent' : 'Draft'} size="small" color={selectedLog.sent ? 'success' : 'default'} />
              </Box>
              <TextField
                label="Subject"
                value={selectedLog.subject}
                fullWidth
                size="small"
                InputProps={{ readOnly: true }}
              />
              <TextField
                label="Body"
                multiline
                rows={10}
                value={selectedLog.body}
                fullWidth
                InputProps={{ readOnly: true }}
                sx={{ fontFamily: 'monospace' }}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewLogOpen(false)} variant="outlined">Close</Button>
        </DialogActions>
      </Dialog>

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

export default EmailCenter;
