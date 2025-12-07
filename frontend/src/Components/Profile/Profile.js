import React, { useState, useEffect, useCallback } from 'react';
import { 
    Container, 
    Paper, 
    TextField, 
    Button, 
    Avatar, 
    Grid,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Typography,
    Box,
    CircularProgress
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useNotification } from '../../context/NotificationContext';

const Profile = () => {
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    company: '',
    industry: '',
    phone: '',
    designation: '',
    address: '',
    avatar: ''
  });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const { addNotification } = useNotification();
  const navigate = useNavigate();

  const fetchUserProfile = useCallback(async () => {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            addNotification('Please login to view profile', 'error');
            navigate('/login');
            return;
        }

        const userId = JSON.parse(atob(token.split('.')[1])).userId;
        const response = await fetch(`http://localhost:4000/users/${userId}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        console.log('Profile data:', data);

        if (response.ok) {
            setProfile({
                name: data.name || '',
                email: data.email || '',
                company: data.company || '',
                industry: data.industry || '',
                phone: data.phone || '',
                designation: data.designation || '',
                address: data.address || '',
                avatar: data.avatar || ''
            });
        } else {
            addNotification(data.error || 'Failed to load profile', 'error');
        }
    } catch (error) {
        console.error('Profile fetch error:', error);
        addNotification('Failed to load profile', 'error');
    } finally {
        setLoading(false);
    }
}, [addNotification, navigate]);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
        const token = localStorage.getItem('token');
        const userId = JSON.parse(atob(token.split('.')[1])).userId;
        const response = await fetch(`http://localhost:4000/users/${userId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(profile)
        });
  
        if (response.ok) {
            addNotification('Profile updated successfully', 'success');
            setIsEditing(false);
            fetchUserProfile(); // Refresh profile data
        } else {
            const data = await response.json();
            addNotification(data.error || 'Failed to update profile', 'error');
        }
    } catch (error) {
        console.error('Update error:', error);
        addNotification('Failed to update profile', 'error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
        const token = localStorage.getItem('token');
        const userId = JSON.parse(atob(token.split('.')[1])).userId;
        const response = await fetch(`http://localhost:4000/users/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
  
        if (response.ok) {
            localStorage.removeItem('token');
            addNotification('Account deleted successfully', 'success');
            navigate('/');
        } else {
            const data = await response.json();
            addNotification(data.error || 'Failed to delete account', 'error');
        }
    } catch (error) {
        console.error('Delete error:', error);
        addNotification('Failed to delete account', 'error');
    }
    setDeleteDialog(false);
  };

  if (loading) {
      return (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
              <CircularProgress />
          </Box>
      );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} textAlign="center">
            <Avatar
              src={profile.avatar}
              sx={{ width: 120, height: 120, margin: 'auto' }}
            >
                {profile.name ? profile.name[0].toUpperCase() : '?'}
            </Avatar>
            <Box sx={{ mt: 2, mb: 4 }}>
              <Typography variant="h5">{profile.name}</Typography>
              <Typography color="textSecondary">{profile.designation}</Typography>
            </Box>
          </Grid>

          {!isEditing ? (
            <Grid item xs={12}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">Email</Typography>
                  <Typography paragraph>{profile.email}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">Phone</Typography>
                  <Typography paragraph>{profile.phone}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">Company</Typography>
                  <Typography paragraph>{profile.company}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">Industry</Typography>
                  <Typography paragraph>{profile.industry}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2">Address</Typography>
                  <Typography paragraph>{profile.address}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Button 
                    variant="contained" 
                    color="primary" 
                    onClick={handleEdit}
                    sx={{ mr: 2 }}
                  >
                    Edit Profile
                  </Button>
                  <Button 
                    variant="outlined" 
                    color="error"
                    onClick={() => setDeleteDialog(true)}
                  >
                    Delete Account
                  </Button>
                </Grid>
              </Grid>
            </Grid>
          ) : (
            <Grid item xs={12}>
              <form onSubmit={handleSubmit}>
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Name"
                      value={profile.name}
                      onChange={(e) => setProfile({...profile, name: e.target.value})}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Email"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({...profile, email: e.target.value})}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Company"
                      value={profile.company}
                      onChange={(e) => setProfile({...profile, company: e.target.value})}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Industry"
                      value={profile.industry}
                      onChange={(e) => setProfile({...profile, industry: e.target.value})}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Phone"
                      value={profile.phone}
                      onChange={(e) => setProfile({...profile, phone: e.target.value})}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Designation"
                      value={profile.designation}
                      onChange={(e) => setProfile({...profile, designation: e.target.value})}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Address"
                      multiline
                      rows={2}
                      value={profile.address}
                      onChange={(e) => setProfile({...profile, address: e.target.value})}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Button 
                      type="submit" 
                      variant="contained" 
                      color="primary"
                      sx={{ mr: 2 }}
                    >
                      Save Changes
                    </Button>
                    <Button 
                      variant="outlined" 
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </Button>
                  </Grid>
                </Grid>
              </form>
            </Grid>
          )}
        </Grid>
      </Paper>

      {/* Delete Account Dialog */}
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Delete Account</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete your account? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDeleteAccount} color="error">
            Delete Account
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Profile;