import React, { createContext, useContext, useState, useEffect } from 'react';
import { Snackbar, Alert } from '@mui/material';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [transactionNotifications, setTransactionNotifications] = useState([]);

  // Load saved transaction notifications on mount
  useEffect(() => {
    const savedNotifications = localStorage.getItem('transactionNotifications');
    if (savedNotifications) {
      try {
        setTransactionNotifications(JSON.parse(savedNotifications));
      } catch (error) {
        console.error('Failed to parse saved notifications', error);
      }
    }
    
    // Set up event listener for new transactions
    const handleTransactionCreated = (event) => {
      const transaction = event.detail.transaction;
      if (transaction) {
        addTransactionNotification(
          `New ${transaction.type || 'transaction'} request: ${transaction.credits} credits at $${transaction.price} each`,
          'info',
          transaction
        );
      }
    };
    
    window.addEventListener('transaction-created', handleTransactionCreated);
    
    return () => {
      window.removeEventListener('transaction-created', handleTransactionCreated);
    };
  }, []);

  // Save transaction notifications when they change
  useEffect(() => {
    localStorage.setItem('transactionNotifications', JSON.stringify(transactionNotifications));
  }, [transactionNotifications]);

  const addNotification = (message, type = 'info') => {
    // Use a more unique ID by combining timestamp with a random number
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setNotifications(prev => [...prev, { id, message, type }]);
    
    // Auto-remove notification after 6 seconds
    setTimeout(() => {
      removeNotification(id);
    }, 6000);
  };
  
  const addTransactionNotification = (message, type = 'info', transaction = null) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newNotification = { 
      id, 
      message, 
      type, 
      timestamp: new Date().toISOString(),
      transaction,
      read: false
    };
    
    setTransactionNotifications(prev => [newNotification, ...prev].slice(0, 50)); // Keep last 50 notifications
    
    // Also show as a temporary notification
    addNotification(message, type);
  };
  
  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(note => note.id !== id));
  };
  
  const markTransactionNotificationRead = (id) => {
    setTransactionNotifications(prev => 
      prev.map(note => note.id === id ? {...note, read: true} : note)
    );
  };
  
  const clearTransactionNotifications = () => {
    setTransactionNotifications([]);
  };

  return (
    <NotificationContext.Provider value={{ 
      addNotification, 
      removeNotification,
      addTransactionNotification,
      transactionNotifications,
      markTransactionNotificationRead,
      clearTransactionNotifications
    }}>
      {children}
      {notifications.map(note => (
        <Snackbar
          key={note.id}
          open={true}
          autoHideDuration={6000}
          onClose={() => removeNotification(note.id)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          sx={{ mb: notifications.indexOf(note) * 8 }} // Stack notifications vertically
        >
          <Alert severity={note.type} onClose={() => removeNotification(note.id)}>
            {note.message}
          </Alert>
        </Snackbar>
      ))}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};