import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  List,
  ListItem,
  ListItemText,
  Badge,
  IconButton,
  Drawer,
  Divider,
  Button,
  Chip
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DeleteIcon from '@mui/icons-material/Delete';
import { useNotification } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';

const TransactionNotifications = () => {
  const [open, setOpen] = useState(false);
  const { 
    transactionNotifications, 
    markTransactionNotificationRead, 
    clearTransactionNotifications 
  } = useNotification();
  const navigate = useNavigate();
  
  const unreadCount = transactionNotifications.filter(note => !note.read).length;
  
  const handleOpen = () => {
    setOpen(true);
    // Mark all as read when opened
    transactionNotifications.forEach(note => {
      if (!note.read) markTransactionNotificationRead(note.id);
    });
  };
  
  const handleClose = () => {
    setOpen(false);
  };
  
  // In TransactionNotifications.js, modify the handleViewTransaction function
  const handleViewTransaction = (transaction) => {
    if (transaction && transaction._id) {
      // Store transaction data in sessionStorage
      sessionStorage.setItem('currentTransaction', JSON.stringify(transaction));
      
      // Dispatch event with full transaction data
      const viewEvent = new CustomEvent('transaction-viewed', { 
        detail: { 
          transactionId: transaction._id,
          transaction: transaction
        }
      });
      window.dispatchEvent(viewEvent);
      
      // Navigate to dashboard with transaction ID
      navigate(`/dashboard?transactionId=${transaction._id}`);
    } else {
      console.error('Invalid transaction object:', transaction);
    }
    setOpen(false);
  };
  
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };
  
  return (
    <>
      <IconButton color="inherit" onClick={handleOpen}>
        <Badge badgeContent={unreadCount} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>
      
      <Drawer
        anchor="right"
        open={open}
        onClose={handleClose}
      >
        <Box sx={{ width: 320, p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">Notifications</Typography>
            <Button 
              startIcon={<DeleteIcon />} 
              size="small" 
              onClick={clearTransactionNotifications}
              disabled={transactionNotifications.length === 0}
            >
              Clear All
            </Button>
          </Box>
          
          <Divider sx={{ mb: 2 }} />
          
          {transactionNotifications.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 4 }}>
              No notifications
            </Typography>
          ) : (
            <List>
              {transactionNotifications.map((note) => (
                <React.Fragment key={note.id}>
                  <ListItem 
                    alignItems="flex-start"
                    secondaryAction={
                      note.transaction && (
                        <Button 
                          size="small" 
                          variant="outlined" 
                          onClick={() => handleViewTransaction(note.transaction)}
                        >
                          View
                        </Button>
                      )
                    }
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body1">{note.message}</Typography>
                          {!note.read && (
                            <Chip label="New" size="small" color="primary" />
                          )}
                        </Box>
                      }
                      secondary={formatTimestamp(note.timestamp)}
                    />
                  </ListItem>
                  <Divider component="li" />
                </React.Fragment>
              ))}
            </List>
          )}
        </Box>
      </Drawer>
    </>
  );
};

export default TransactionNotifications;