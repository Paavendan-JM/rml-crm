import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  Tabs,
  Tab,
  Stack,
  IconButton,
  Tooltip,
  Alert,
  Snackbar,
  CircularProgress
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Email as EmailIcon,
  CheckCircle as CheckCircleIcon,
  Close as CloseIcon,
  Edit as EditIcon,
  Visibility as ViewIcon
} from '@mui/icons-material';
import api from '../services/api';

const EmailPreviewDialog = ({ open, onClose, brandId, renewalId, onSuccess }) => {
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [emailData, setEmailData] = useState(null);
  
  // Editable fields
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    if (open && brandId) {
      fetchEmailPreview();
    }
  }, [open, brandId, renewalId]);

  const fetchEmailPreview = async () => {
    setLoading(true);
    try {
      const response = await api.post('/email/generate', { brandId, renewalId });
      if (response.data.success) {
        const data = response.data.data;
        setEmailData(data);
        setTo(data.to || '');
        setCc(data.cc || '');
        setBcc(data.bcc || '');
        setSubject(data.subject || '');
        setBody(data.body || '');
      }
    } catch (error) {
      console.error('Error generating email preview:', error);
      showNotification('Failed to generate email preview', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, severity = 'success') => {
    setNotification({ open: true, message, severity });
  };

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    showNotification(`${type} copied to clipboard!`);
  };

  const handleOpenClient = () => {
    const mailtoUrl = `mailto:${encodeURIComponent(to)}?cc=${encodeURIComponent(cc)}&bcc=${encodeURIComponent(bcc)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    showNotification('Opened external email client');
  };

  const handleMarkAsSent = async () => {
    setSaving(true);
    try {
      const response = await api.post('/email/mark-sent', {
        brandId,
        renewalId: emailData?.renewalId,
        subject,
        body,
        emailLogId: emailData?.emailLogId
      });
      if (response.data.success) {
        showNotification('Email marked as sent successfully!', 'success');
        if (onSuccess) {
          onSuccess(response.data.data);
        }
        setTimeout(() => {
          onClose();
        }, 1000);
      }
    } catch (error) {
      console.error('Error marking email as sent:', error);
      showNotification(error.response?.data?.message || 'Failed to update email status', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Highlights resolved variables in HTML view
  const getHighlightedPreview = () => {
    if (!body || !emailData?.variables) return '';
    let html = body.replace(/\n/g, '<br />');

    // Extract variables object
    const vars = emailData.variables;
    
    // Sort variables by length descending to prevent substring mismatching
    const sortedVars = Object.entries(vars)
      .filter(([_, value]) => value && String(value).trim() !== '')
      .sort((a, b) => String(b[1]).length - String(a[1]).length);

    // Highlight matches
    sortedVars.forEach(([_, value]) => {
      const escapedValue = String(value).replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      if (escapedValue) {
        const regex = new RegExp(`(${escapedValue})`, 'gi');
        html = html.replace(regex, '<span style="background-color: #fff9c4; font-weight: 600; padding: 1px 4px; border-radius: 4px; border: 1px solid #ffe082;">$1</span>');
      }
    });

    return html;
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1, borderBottom: '1px solid #E5E7EB' }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <EmailIcon color="primary" />
            <Typography variant="h6" fontWeight="600">Route Mobile Email Request Preview</Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ mt: 2 }}>
          {loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px">
              <CircularProgress size={40} />
            </Box>
          ) : (
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="To"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  fullWidth
                  size="small"
                  variant="outlined"
                />
                <TextField
                  label="CC"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  fullWidth
                  size="small"
                  variant="outlined"
                />
                <TextField
                  label="BCC"
                  value={bcc}
                  onChange={(e) => setBcc(e.target.value)}
                  fullWidth
                  size="small"
                  variant="outlined"
                />
              </Stack>

              <Stack direction="row" spacing={1} alignItems="flex-end">
                <TextField
                  label="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  fullWidth
                  size="small"
                  variant="outlined"
                />
                <Tooltip title="Copy Subject">
                  <IconButton onClick={() => handleCopy(subject, 'Subject')} color="primary" sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
                    <CopyIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>

              <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
                  <Tab icon={<EditIcon fontSize="small" />} iconPosition="start" label="Edit Plain Text" />
                  <Tab icon={<ViewIcon fontSize="small" />} iconPosition="start" label="Visual Preview (Highlighted)" />
                </Tabs>
              </Box>

              {activeTab === 0 ? (
                <Box position="relative">
                  <TextField
                    multiline
                    rows={12}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    fullWidth
                    variant="outlined"
                    sx={{ fontFamily: 'monospace', fontSize: '0.9rem' }}
                  />
                  <Box position="absolute" right={12} top={12}>
                    <Tooltip title="Copy Email Body">
                      <IconButton onClick={() => handleCopy(body, 'Email body')} color="primary" sx={{ bgcolor: 'background.paper', border: '1px solid #E5E7EB', '&:hover': { bgcolor: '#F3F4F6' } }}>
                        <CopyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              ) : (
                <Box
                  sx={{
                    border: '1px solid #E5E7EB',
                    borderRadius: 1.5,
                    p: 2.5,
                    minHeight: '260px',
                    maxHeight: '300px',
                    overflowY: 'auto',
                    bgcolor: '#FAFBFD',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    fontSize: '0.95rem',
                    lineHeight: 1.6
                  }}
                  dangerouslySetInnerHTML={{ __html: getHighlightedPreview() }}
                />
              )}

              {emailData?.variables && (
                <Box sx={{ p: 2, bgcolor: '#F3F4F6', borderRadius: 1.5 }}>
                  <Typography variant="caption" fontWeight="700" color="text.secondary" sx={{ display: 'block', mb: 1, letterSpacing: '0.5px' }}>
                    COMPILED VARIABLES KEY
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" gap={1}>
                    {Object.entries(emailData.variables)
                      .filter(([k]) => ['brandName', 'rmlUsername', 'currentExpiry', 'requestedBy'].includes(k))
                      .map(([key, val]) => (
                        <Box key={key} sx={{ px: 1.5, py: 0.5, bgcolor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 1 }}>
                          <Typography variant="caption" sx={{ color: '#1976D2', fontWeight: 600 }}>{key}:</Typography>{' '}
                          <Typography variant="caption" fontWeight="500">{String(val)}</Typography>
                        </Box>
                      ))}
                  </Stack>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2.5, borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between' }}>
          <Button onClick={onClose} color="inherit" variant="outlined">
            Cancel
          </Button>

          <Stack direction="row" spacing={1.5}>
            <Button
              variant="contained"
              color="info"
              startIcon={<EmailIcon />}
              onClick={handleOpenClient}
              disabled={loading || saving}
            >
              Open Email Client
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <CheckCircleIcon />}
              onClick={handleMarkAsSent}
              disabled={loading || saving}
            >
              {saving ? 'Saving...' : 'Mark as Sent'}
            </Button>
          </Stack>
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
    </>
  );
};

export default EmailPreviewDialog;
