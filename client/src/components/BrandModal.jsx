import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Grid,
  MenuItem,
  Alert,
  CircularProgress,
  Typography,
  Divider,
  Box
} from '@mui/material';

const defaultForm = {
  name: '',
  clientId: '',
  provider: 'Route Mobile',
  rmlUsername: '',
  primaryToken: '',
  secondaryToken: '',
  primaryExpiry: '',
  secondaryExpiry: '',
  status: 'Healthy', // Healthy represents Active (Auto) in our UX
  notes: ''
};

const BrandModal = ({ open, onClose, onSave, brand = null, isSaving = false }) => {
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');

  // Reset form when brand edits or modal opens
  useEffect(() => {
    if (brand) {
      setForm({
        name: brand.name || '',
        clientId: brand.clientId || '',
        provider: brand.provider || 'Route Mobile',
        rmlUsername: brand.rmlUsername || '',
        primaryToken: brand.primaryToken || '',
        secondaryToken: brand.secondaryToken || '',
        primaryExpiry: brand.primaryExpiry ? brand.primaryExpiry.split('T')[0] : '',
        secondaryExpiry: brand.secondaryExpiry ? brand.secondaryExpiry.split('T')[0] : '',
        status: brand.status === 'Inactive' ? 'Inactive' : 'Healthy', // Translate to UI selector
        notes: brand.notes || ''
      });
    } else {
      setForm(defaultForm);
    }
    setErrors({});
    setApiError('');
  }, [brand, open]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
    // Clear validation error when typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const tempErrors = {};
    if (!form.name.trim()) tempErrors.name = 'Brand name is required';
    if (!form.clientId.trim()) tempErrors.clientId = 'Client ID is required';
    if (!form.rmlUsername.trim()) tempErrors.rmlUsername = 'RML username is required';
    
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    // Build payload. If expiries are empty, set to null
    const payload = {
      ...form,
      primaryExpiry: form.primaryExpiry || null,
      secondaryExpiry: form.secondaryExpiry || null
    };

    try {
      setApiError('');
      await onSave(payload);
    } catch (err) {
      setApiError(err.response?.data?.message || 'Failed to save brand client. Please try again.');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
        {brand ? 'Edit Brand Client' : 'Add Brand Client'}
        <Typography variant="body2" color="text.secondary">
          Configure API credentials and WhatsApp gateway parameters
        </Typography>
      </DialogTitle>
      <Divider />
      
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ mt: 1.5 }}>
          {apiError && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {apiError}
            </Alert>
          )}

          <Grid container spacing={2.5}>
            {/* General Info */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" fontWeight="600" color="primary" sx={{ mb: 1 }}>
                General Information
              </Typography>
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                name="name"
                label="Brand Name"
                value={form.name}
                onChange={handleChange}
                fullWidth
                error={!!errors.name}
                helperText={errors.name}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="clientId"
                label="Client ID"
                value={form.clientId}
                onChange={handleChange}
                fullWidth
                error={!!errors.clientId}
                helperText={errors.clientId}
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="provider"
                label="Provider"
                value={form.provider}
                onChange={handleChange}
                fullWidth
                required
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="rmlUsername"
                label="Route Mobile Username"
                value={form.rmlUsername}
                onChange={handleChange}
                fullWidth
                error={!!errors.rmlUsername}
                helperText={errors.rmlUsername}
                required
              />
            </Grid>

            {/* Token Info */}
            <Grid item xs={12} sx={{ mt: 1 }}>
              <Typography variant="subtitle2" fontWeight="600" color="primary" sx={{ mb: 1 }}>
                Token Credentials & Expiration
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                name="primaryToken"
                label="Primary JWT Token"
                value={form.primaryToken}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="secondaryToken"
                label="Secondary JWT Token"
                value={form.secondaryToken}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                name="primaryExpiry"
                label="Primary Token Expiry Date"
                type="date"
                value={form.primaryExpiry}
                onChange={handleChange}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                name="secondaryExpiry"
                label="Secondary Token Expiry Date"
                type="date"
                value={form.secondaryExpiry}
                onChange={handleChange}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            {/* Status Override */}
            <Grid item xs={12} sm={6} sx={{ mt: 1 }}>
              <Typography variant="subtitle2" fontWeight="600" color="primary" sx={{ mb: 1 }}>
                Status Configuration
              </Typography>
              <TextField
                name="status"
                select
                label="Operational Status"
                value={form.status}
                onChange={handleChange}
                fullWidth
                helperText="Active calculates status dynamically based on dates. Inactive overrides calculations manually."
              >
                <MenuItem value="Healthy">Active (Auto-calculate health)</MenuItem>
                <MenuItem value="Inactive">Inactive (Manual suspension)</MenuItem>
              </TextField>
            </Grid>

            {/* Notes */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" fontWeight="600" color="primary" sx={{ mb: 1 }}>
                Notes & Comments
              </Typography>
              <TextField
                name="notes"
                label="Administrative Notes"
                value={form.notes}
                onChange={handleChange}
                fullWidth
                multiline
                rows={3}
                placeholder="Details about client configuration, notification requirements, contact information, etc."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <Divider />
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSaving} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isSaving}
            sx={{ minWidth: 100 }}
          >
            {isSaving ? <CircularProgress size={20} color="inherit" /> : 'Save Client'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default BrandModal;
