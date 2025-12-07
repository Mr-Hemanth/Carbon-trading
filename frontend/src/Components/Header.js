import React, { useState } from 'react';
import { AppBar, Toolbar, Typography, Button, IconButton, Box, Menu, MenuItem, Avatar } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import DashboardIcon from '@mui/icons-material/Dashboard';
import StorefrontIcon from '@mui/icons-material/Storefront';
import InfoIcon from '@mui/icons-material/Info';
import ContactSupportIcon from '@mui/icons-material/ContactSupport';
import LogoutIcon from '@mui/icons-material/Logout';
import HomeIcon from '@mui/icons-material/Home'; // Import HomeIcon
import '../styles/Header.css';
import TransactionNotifications from './Notifications/TransactionNotifications';

const Header = () => {
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const isLoggedIn = localStorage.getItem('token');

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    navigate('/login');
    handleClose();
  };

  return (
    <AppBar position="sticky" className="header">
      <Toolbar className="toolbar">
        <Typography 
          variant="h5" 
          className="logo"
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer' }}
        >
          Carbon Exchange
        </Typography>

        <Box className="nav-links">
          {isLoggedIn ? (
            <>
              <Button 
                color="inherit"
                startIcon={<HomeIcon />} // Add HomeIcon here
                onClick={() => navigate('/home')}
              >
                Home
              </Button>

              <Button 
                color="inherit" 
                startIcon={<DashboardIcon />}
                onClick={() => navigate('/dashboard')}
              >
                Dashboard
              </Button>
              <Button 
                color="inherit"
                startIcon={<StorefrontIcon />}
                onClick={() => navigate('/market')}
              >
                Market
              </Button>
            </>
          ) : (
            <>
              <Button color="inherit" onClick={() => navigate('/about')}>About</Button>
              <Button color="inherit" onClick={() => navigate('/contact')}>Contact</Button>
            </>
          )}
        </Box>

        <Box className="user-actions">
          {isLoggedIn ? (
            <>
              {/* Add notification icon */}
              <TransactionNotifications />
              
              <IconButton
                size="large"
                onClick={handleMenu}
                color="inherit"
              >
                <AccountCircleIcon />
              </IconButton>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
              >
                <MenuItem onClick={() => { navigate('/profile'); handleClose(); }}>
                  <AccountCircleIcon fontSize="small" sx={{ mr: 1 }} />
                  Profile
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                  <LogoutIcon fontSize="small" sx={{ mr: 1 }} />
                  Logout
                </MenuItem>
              </Menu>
            </>
          ) : (
            <>
              <Button color="inherit" onClick={() => navigate('/login')}>Login</Button>
              <Button color="inherit" onClick={() => navigate('/signup')}>Sign Up</Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Header;
