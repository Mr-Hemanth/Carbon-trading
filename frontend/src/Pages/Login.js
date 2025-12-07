import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Link
} from '@mui/material';
import axios from 'axios';  // Import Axios
import { useNavigate } from 'react-router-dom';
import styles from '../styles/Login.module.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
        const response = await axios.post('http://localhost:4000/login', 
            { email, password }, 
            {
                headers: {
                    'Content-Type': 'application/json',
                },
                withCredentials: true
            }
        );
      console.log('Login successful:', response.data);
      // Store token and userId in localStorage
      localStorage.setItem('token', response.data.token);
      
      // Make sure userId is saved from the response
      if (response.data.userId) {
        localStorage.setItem('userId', response.data.userId);
      } else {
        // Try to extract userId from token if not provided directly
        try {
          const tokenData = JSON.parse(atob(response.data.token.split('.')[1]));
          if (tokenData.userId) {
            localStorage.setItem('userId', tokenData.userId);
          }
        } catch (e) {
          console.error('Failed to extract userId from token:', e);
        }
      }
      
      navigate('/home');  // Redirect to home after login
    } catch (err) {
        console.error('Login error:', err);
        setError('Invalid email or password');
    }
  };

  return (
    <Box className={styles['login-container']} sx={{ padding: '20px', maxWidth: '400px', margin: 'auto' }}>
      <Typography variant="h4" align="center" gutterBottom>Login</Typography>
      <form className={styles['login-form']} onSubmit={handleSubmit}>
        <TextField
          label="Email"
          type="email"
          variant="outlined"
          fullWidth
          margin="normal"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <TextField
          label="Password"
          type="password"
          variant="outlined"
          fullWidth
          margin="normal"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <Typography color="error" align="center">{error}</Typography>}
        <Button variant="contained" color="primary" type="submit" fullWidth sx={{ marginTop: '16px' }}>
          Login
        </Button>
      </form>
      <Typography variant="body2" align="center" sx={{ marginTop: '10px' }}>
        Don't have an account? 
        <Link href="/signup" sx={{ marginLeft: '5px' }}>
          Sign up here
        </Link>
      </Typography>
    </Box>
  );
};

export default Login;
